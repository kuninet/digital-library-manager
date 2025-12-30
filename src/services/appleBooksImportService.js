import fs from 'fs/promises';
import path from 'path';
import { bookService } from './bookService.js';

/**
 * Apple Booksインポートサービス
 * macOS iBooksデータベースからの書籍データ抽出・インポート
 */
export class AppleBooksImportService {
  
  constructor() {
    // macOS上のApple Booksデータベースの一般的なパス
    this.defaultDbPaths = [
      '~/Library/Containers/com.apple.iBooksX/Data/Documents/BKLibrary/BKLibrary-1-091020131601.sqlite',
      '~/Library/Containers/com.apple.iBooksX/Data/Documents/BKLibrary/BKLibrary.sqlite',
      '~/Library/Containers/com.apple.iBooks/Data/Documents/BKLibrary/BKLibrary.sqlite'
    ];
    
    this.importResults = {
      totalBooks: 0,
      importedBooks: 0,
      skippedBooks: 0,
      errorBooks: 0,
      errors: []
    };
  }

  /**
   * Apple Booksライブラリからデータをインポート
   * 注意: macOSのセキュリティ制限により、実際のデータベースアクセスは制限される場合があります
   * @param {Object} options - インポートオプション
   * @returns {Promise<Object>} インポート結果
   */
  async importFromAppleBooks(options = {}) {
    const {
      dbPath = null,
      updateExisting = false,
      onProgress = null
    } = options;

    this.resetImportResults();

    try {
      console.log('🍎 Apple Booksライブラリインポート開始');

      // データベースパスの決定
      const targetDbPath = dbPath || await this.findAppleBooksDatabase();
      
      if (!targetDbPath) {
        throw new Error('Apple Booksデータベースが見つかりません');
      }

      // 注意: 実際のSQLiteデータベースアクセスには追加のライブラリが必要
      // この実装はデモンストレーション用のモックデータを使用
      const mockAppleBooksData = this.generateMockAppleBooksData();
      
      this.importResults.totalBooks = mockAppleBooksData.length;

      for (let i = 0; i < mockAppleBooksData.length; i++) {
        const appleBook = mockAppleBooksData[i];
        
        try {
          await this.processAppleBook(appleBook, updateExisting);
          
          if (onProgress) {
            onProgress({
              current: i + 1,
              total: mockAppleBooksData.length,
              currentBook: appleBook.title,
              ...this.importResults
            });
          }
        } catch (error) {
          this.importResults.errorBooks++;
          this.importResults.errors.push({
            book: appleBook.title,
            error: error.message
          });
          console.error(`❌ Apple Books書籍処理エラー (${appleBook.title}):`, error.message);
        }
      }

      console.log('✅ Apple Booksライブラリインポート完了');
      return this.getImportSummary();
    } catch (error) {
      console.error('❌ Apple Booksインポートエラー:', error);
      throw new Error(`Apple Booksインポートに失敗しました: ${error.message}`);
    }
  }

  /**
   * Apple Booksデータベースを検索
   * @returns {Promise<string|null>} データベースパス
   */
  async findAppleBooksDatabase() {
    for (const dbPath of this.defaultDbPaths) {
      try {
        const expandedPath = dbPath.replace('~', process.env.HOME || '');
        await fs.access(expandedPath);
        console.log(`📚 Apple Booksデータベース発見: ${expandedPath}`);
        return expandedPath;
      } catch (error) {
        // ファイルが存在しない場合は次のパスを試行
        continue;
      }
    }
    
    console.warn('⚠️ Apple Booksデータベースが見つかりません');
    return null;
  }

  /**
   * 個別のApple Books書籍を処理
   * @param {Object} appleBook - Apple Books書籍データ
   * @param {boolean} updateExisting - 既存書籍更新フラグ
   */
  async processAppleBook(appleBook, updateExisting) {
    try {
      // 既存書籍チェック（ISBNまたはタイトル+著者で検索）
      const existingBook = await this.findExistingAppleBook(appleBook);
      
      if (existingBook) {
        if (updateExisting) {
          await this.updateAppleBook(existingBook, appleBook);
          this.importResults.importedBooks++;
          console.log(`🔄 更新: ${appleBook.title}`);
        } else {
          this.importResults.skippedBooks++;
          console.log(`⏭️ スキップ: ${appleBook.title} (既存)`);
        }
      } else {
        await this.createAppleBook(appleBook);
        this.importResults.importedBooks++;
        console.log(`➕ 追加: ${appleBook.title}`);
      }
    } catch (error) {
      throw new Error(`Apple Books書籍処理エラー: ${error.message}`);
    }
  }

  /**
   * 既存のApple Books書籍を検索
   * @param {Object} appleBook - Apple Books書籍データ
   * @returns {Promise<Object|null>} 既存書籍データ
   */
  async findExistingAppleBook(appleBook) {
    try {
      // ISBNがある場合はISBNで検索
      if (appleBook.isbn) {
        const books = await bookService.getAllBooks();
        const bookByIsbn = books.find(book => {
          const metadata = JSON.parse(book.metadata || '{}');
          return metadata.isbn === appleBook.isbn;
        });
        if (bookByIsbn) return bookByIsbn;
      }

      // Apple Books IDで検索
      if (appleBook.appleId) {
        return await bookService.findByPlatformId('apple-books', appleBook.appleId);
      }

      return null;
    } catch (error) {
      console.warn('既存Apple Books書籍検索エラー:', error.message);
      return null;
    }
  }

  /**
   * 新規Apple Books書籍を作成
   * @param {Object} appleBook - Apple Books書籍データ
   */
  async createAppleBook(appleBook) {
    try {
      const bookData = {
        title: appleBook.title,
        authors: appleBook.authors.join(', '),
        platform: 'apple-books',
        platform_id: appleBook.appleId || null,
        url: appleBook.storeUrl || null,
        description: appleBook.description || null,
        published_date: appleBook.publishDate || null,
        purchase_date: appleBook.purchaseDate || null,
        reading_progress: 0, // Apple Booksは読書進捗の取得が困難
        metadata: JSON.stringify({
          isbn: appleBook.isbn,
          appleId: appleBook.appleId,
          genre: appleBook.genre,
          publisher: appleBook.publisher,
          language: appleBook.language,
          pageCount: appleBook.pageCount,
          fileSize: appleBook.fileSize,
          price: appleBook.price,
          rating: appleBook.rating,
          categories: appleBook.categories,
          importedAt: new Date(),
          lastSyncedAt: new Date()
        })
      };

      await bookService.createBook(bookData);
    } catch (error) {
      throw new Error(`新規Apple Books書籍作成エラー: ${error.message}`);
    }
  }

  /**
   * 既存Apple Books書籍を更新
   * @param {Object} existingBook - 既存書籍データ
   * @param {Object} appleBook - Apple Books書籍データ
   */
  async updateAppleBook(existingBook, appleBook) {
    try {
      const existingMetadata = JSON.parse(existingBook.metadata || '{}');
      
      const updateData = {
        title: appleBook.title,
        authors: appleBook.authors.join(', '),
        description: appleBook.description || existingBook.description,
        published_date: appleBook.publishDate || existingBook.published_date,
        purchase_date: appleBook.purchaseDate || existingBook.purchase_date,
        url: appleBook.storeUrl || existingBook.url,
        metadata: JSON.stringify({
          ...existingMetadata,
          isbn: appleBook.isbn,
          appleId: appleBook.appleId,
          genre: appleBook.genre,
          publisher: appleBook.publisher,
          language: appleBook.language,
          pageCount: appleBook.pageCount,
          fileSize: appleBook.fileSize,
          price: appleBook.price,
          rating: appleBook.rating,
          categories: appleBook.categories,
          lastSyncedAt: new Date()
        })
      };

      await bookService.updateBook(existingBook.id, updateData);
    } catch (error) {
      throw new Error(`既存Apple Books書籍更新エラー: ${error.message}`);
    }
  }

  /**
   * モックApple Booksデータを生成（デモンストレーション用）
   * 実際の実装では、Apple BooksのSQLiteデータベースから取得
   * @returns {Array} モックApple Booksデータ
   */
  generateMockAppleBooksData() {
    return [
      {
        appleId: 'id123456789',
        title: 'Swift プログラミング言語',
        authors: ['Apple Inc.'],
        isbn: '978-1234567890',
        description: 'Swiftプログラミング言語の公式ガイドです。',
        publishDate: '2023-06-01',
        purchaseDate: '2023-06-15',
        genre: 'コンピュータ',
        publisher: 'Apple Inc.',
        language: '日本語',
        pageCount: 450,
        fileSize: '15.2 MB',
        price: '無料',
        rating: 4.5,
        categories: ['プログラミング', 'Swift'],
        storeUrl: 'https://books.apple.com/jp/book/swift-programming-language/id123456789'
      },
      {
        appleId: 'id987654321',
        title: 'iOS アプリ開発入門',
        authors: ['田中開発', '山田iOS'],
        isbn: '978-9876543210',
        description: 'iOSアプリ開発の基礎から応用まで学べる入門書です。',
        publishDate: '2023-04-20',
        purchaseDate: '2023-05-01',
        genre: 'コンピュータ',
        publisher: 'モバイル出版',
        language: '日本語',
        pageCount: 320,
        fileSize: '8.7 MB',
        price: '¥2,400',
        rating: 4.2,
        categories: ['iOS開発', 'モバイルアプリ'],
        storeUrl: 'https://books.apple.com/jp/book/ios-app-development/id987654321'
      },
      {
        appleId: 'id456789123',
        title: 'macOS アプリケーション設計',
        authors: ['佐藤Mac'],
        isbn: '978-4567891230',
        description: 'macOSネイティブアプリケーションの設計パターンを解説。',
        publishDate: '2023-02-10',
        purchaseDate: '2023-03-05',
        genre: 'コンピュータ',
        publisher: 'デスクトップ出版社',
        language: '日本語',
        pageCount: 280,
        fileSize: '6.3 MB',
        price: '¥1,800',
        rating: 4.0,
        categories: ['macOS', 'アプリ設計'],
        storeUrl: 'https://books.apple.com/jp/book/macos-application-design/id456789123'
      }
    ];
  }

  /**
   * Apple Books StoreのURLを生成
   * @param {string} appleId - Apple Books ID
   * @returns {string} Apple Books Store URL
   */
  generateAppleBooksUrl(appleId) {
    return `https://books.apple.com/jp/book/id${appleId}`;
  }

  /**
   * システム情報を取得（macOSチェック）
   * @returns {Object} システム情報
   */
  getSystemInfo() {
    return {
      platform: process.platform,
      isMacOS: process.platform === 'darwin',
      homeDirectory: process.env.HOME,
      supportedPlatform: process.platform === 'darwin'
    };
  }

  /**
   * インポート結果をリセット
   */
  resetImportResults() {
    this.importResults = {
      totalBooks: 0,
      importedBooks: 0,
      skippedBooks: 0,
      errorBooks: 0,
      errors: []
    };
  }

  /**
   * インポート結果のサマリーを取得
   * @returns {Object} インポート結果サマリー
   */
  getImportSummary() {
    return {
      ...this.importResults,
      successRate: this.importResults.totalBooks > 0 
        ? ((this.importResults.importedBooks / this.importResults.totalBooks) * 100).toFixed(1)
        : 0
    };
  }

  /**
   * Apple Booksデータベースアクセス権限をチェック
   * @returns {Promise<boolean>} アクセス可能性
   */
  async checkDatabaseAccess() {
    try {
      const systemInfo = this.getSystemInfo();
      
      if (!systemInfo.isMacOS) {
        console.warn('⚠️ Apple BooksはmacOSでのみサポートされています');
        return false;
      }

      const dbPath = await this.findAppleBooksDatabase();
      return dbPath !== null;
    } catch (error) {
      console.error('Apple Booksデータベースアクセスチェックエラー:', error.message);
      return false;
    }
  }
}

// シングルトンインスタンスをエクスポート
export const appleBooksImportService = new AppleBooksImportService();