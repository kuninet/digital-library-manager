import fs from 'fs/promises';
import { execSync } from 'child_process';
import { bookService } from './bookService.js';
import { generateOutput } from 'kindle-title-exporter';
import { createRequire } from 'module';

const require = createRequire(import.meta.url);

/**
 * Kindleライブラリインポートサービス
 * Kindle Cloud Reader APIとの統合、書籍データの抽出・インポート
 */
export class KindleImportService {
  
  constructor() {
    this.baseUrl = 'https://read.amazon.com';
    this.apiEndpoints = {
      library: '/kindle-library',
      bookInfo: '/service/web/reader/startReading',
      progress: '/service/web/reader/getBookProgress'
    };
    
    // macOS上のKindleアプリデータベースの一般的なパス
    // Zenn記事に基づいてBookData.sqliteを優先
    this.defaultDbPaths = [
      '~/Library/Containers/com.amazon.Lassen/Data/Library/Protected/BookData.sqlite',
      '~/Library/Containers/com.amazon.Lassen/Data/Library/LocalCollection.sqlite',
      '~/Library/Containers/com.amazon.Lassen/Data/Library/KSDK/ksdk.content.db'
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
   * Kindleライブラリからデータをプレビュー（実際には追加しない）
   * @param {Object} options - インポートオプション
   * @returns {Promise<Object>} プレビュー結果
   */
  async previewKindleImport(options = {}) {
    const {
      useLocalData = true,
      kindleMethod = 'library' // 'library', 'fallback', 'legacy'
    } = options;

    try {
      console.log('🔍 Kindleライブラリプレビュー開始');
      console.log(`📋 選択された方式: ${kindleMethod}`);

      let kindleData = [];

      // ローカルデータベースからの読み取りを試行
      if (useLocalData && this.getSystemInfo().isMacOS) {
        try {
          console.log('📱 MacのKindleアプリからローカルデータを取得中...');
          console.log('🔧 システム情報:', this.getSystemInfo());
          kindleData = await this.importFromLocalKindleApp(kindleMethod);
          console.log(`📚 ローカルから${kindleData.length}冊の書籍を発見`);
        } catch (error) {
          console.warn('⚠️ ローカルデータ取得に失敗、モックデータを使用:', error.message);
          console.error('🐛 詳細エラー:', error);
          kindleData = [];
        }
      } else {
        console.log('ℹ️ ローカルデータアクセスをスキップ');
        console.log(`  - useLocalData: ${useLocalData}`);
        console.log(`  - isMacOS: ${this.getSystemInfo().isMacOS}`);
      }

      // ローカルデータが取得できない場合はモックデータを使用
      if (kindleData.length === 0) {
        console.log('🎭 デモ用モックデータを生成中...');
        kindleData = this.generateMockKindleData();
      }

      // 既存書籍との重複チェック
      const previewResults = [];
      for (const kindleBook of kindleData) {
        try {
          const existingBook = await this.findExistingKindleBook(kindleBook.asin);
          previewResults.push({
            ...kindleBook,
            isExisting: !!existingBook,
            existingBookId: existingBook?.id || null,
            status: existingBook ? 'existing' : 'new'
          });
        } catch (error) {
          console.warn(`既存書籍チェックエラー (${kindleBook.title}):`, error.message);
          previewResults.push({
            ...kindleBook,
            isExisting: false,
            existingBookId: null,
            status: 'new'
          });
        }
      }

      console.log('✅ Kindleライブラリプレビュー完了');
      return {
        totalBooks: previewResults.length,
        newBooks: previewResults.filter(book => book.status === 'new').length,
        existingBooks: previewResults.filter(book => book.status === 'existing').length,
        books: previewResults,
        systemInfo: this.getSystemInfo()
      };
    } catch (error) {
      console.error('❌ Kindleプレビューエラー:', error);
      throw new Error(`Kindleプレビューに失敗しました: ${error.message}`);
    }
  }

  /**
   * Kindleライブラリからデータをインポート
   * 注意: 実際のKindle APIは認証が必要で、公式APIは限定的
   * この実装はローカルデータベースアクセスとモックデータの両方をサポート
   * @param {Object} options - インポートオプション
   * @returns {Promise<Object>} インポート結果
   */
  async importFromKindle(options = {}) {
    const {
      updateExisting = false,
      includeProgress = true,
      useLocalData = true,
      kindleMethod = 'library', // 'library', 'fallback', 'legacy'
      onProgress = null
    } = options;

    this.resetImportResults();

    try {
      console.log('🔄 Kindleライブラリインポート開始');
      console.log(`📋 選択された方式: ${kindleMethod}`);

      let kindleData = [];

      // ローカルデータベースからの読み取りを試行
      if (useLocalData && this.getSystemInfo().isMacOS) {
        try {
          console.log('📱 MacのKindleアプリからローカルデータを取得中...');
          console.log('🔧 システム情報:', this.getSystemInfo());
          kindleData = await this.importFromLocalKindleApp(kindleMethod);
          console.log(`📚 ローカルから${kindleData.length}冊の書籍を発見`);
        } catch (error) {
          console.warn('⚠️ ローカルデータ取得に失敗、モックデータを使用:', error.message);
          console.error('🐛 詳細エラー:', error);
          kindleData = [];
        }
      } else {
        console.log('ℹ️ ローカルデータアクセスをスキップ');
        console.log(`  - useLocalData: ${useLocalData}`);
        console.log(`  - isMacOS: ${this.getSystemInfo().isMacOS}`);
      }

      // ローカルデータが取得できない場合はモックデータを使用
      if (kindleData.length === 0) {
        console.log('🎭 デモ用モックデータを生成中...');
        kindleData = this.generateMockKindleData();
      }
      
      this.importResults.totalBooks = kindleData.length;

      for (let i = 0; i < kindleData.length; i++) {
        const kindleBook = kindleData[i];
        
        try {
          await this.processKindleBook(kindleBook, updateExisting, includeProgress);
          
          if (onProgress) {
            onProgress({
              current: i + 1,
              total: kindleData.length,
              currentBook: kindleBook.title,
              ...this.importResults
            });
          }
        } catch (error) {
          this.importResults.errorBooks++;
          this.importResults.errors.push({
            book: kindleBook.title,
            error: error.message
          });
          console.error(`❌ Kindle書籍処理エラー (${kindleBook.title}):`, error.message);
        }
      }

      console.log('✅ Kindleライブラリインポート完了');
      return this.getImportSummary();
    } catch (error) {
      console.error('❌ Kindleインポートエラー:', error);
      throw new Error(`Kindleインポートに失敗しました: ${error.message}`);
    }
  }

  /**
   * MacのKindleアプリからローカルデータを取得
   * @param {string} kindleMethod - 使用する方式 ('library', 'fallback', 'legacy')
   * @returns {Promise<Array>} Kindle書籍データ配列
   */
  async importFromLocalKindleApp(kindleMethod = 'library') {
    const systemInfo = this.getSystemInfo();
    
    if (!systemInfo.isMacOS) {
      throw new Error('ローカルKindleデータアクセスはmacOSでのみサポートされています');
    }

    // Kindleデータベースを検索
    const dbPath = await this.findKindleDatabase();
    
    if (!dbPath) {
      throw new Error('Kindleデータベースが見つかりません');
    }

    console.log(`📂 Kindleデータベース: ${dbPath}`);
    console.log(`🔧 使用方式: ${kindleMethod}`);

    try {
      let books;
      
      // 選択された方式に応じて処理を分岐
      switch (kindleMethod) {
        case 'library':
          console.log('📚 ライブラリ方式でデータを取得中...');
          books = await this.queryKindleDatabase(dbPath);
          break;
        case 'fallback':
          console.log('🔄 フォールバック方式でデータを取得中...');
          books = await this.queryKindleDatabaseFallback(dbPath);
          break;
        case 'legacy':
          console.log('🔄 レガシー方式でデータを取得中...');
          books = await this.queryKindleDatabaseLegacy(dbPath);
          break;
        default:
          throw new Error(`不明なKindle方式: ${kindleMethod}`);
      }
      
      console.log(`📖 ${books.length}冊の書籍を発見`);
      
      return books;
    } catch (error) {
      console.error('Kindleデータベース読み取りエラー:', error);
      throw new Error(`Kindleデータベースの読み取りに失敗: ${error.message}`);
    }
  }

  /**
   * Kindleデータベースを検索
   * @returns {Promise<string|null>} データベースパス
   */
  async findKindleDatabase() {
    console.log('🔍 Kindleデータベースを検索中...');
    console.log(`🏠 ホームディレクトリ: ${process.env.HOME}`);
    console.log(`💻 プラットフォーム: ${process.platform}`);
    
    for (let i = 0; i < this.defaultDbPaths.length; i++) {
      const dbPath = this.defaultDbPaths[i];
      const expandedPath = dbPath.replace('~', process.env.HOME || '');
      
      console.log(`📂 [${i + 1}/${this.defaultDbPaths.length}] チェック中: ${expandedPath}`);
      
      try {
        await fs.access(expandedPath);
        console.log(`✅ Kindleデータベース発見: ${expandedPath}`);
        
        // ファイルサイズも確認
        const stats = await fs.stat(expandedPath);
        console.log(`📊 ファイルサイズ: ${(stats.size / 1024).toFixed(2)} KB`);
        console.log(`📅 最終更新: ${stats.mtime}`);
        
        return expandedPath;
      } catch (error) {
        console.log(`❌ アクセス失敗: ${error.code} - ${error.message}`);
        continue;
      }
    }
    
    console.warn('⚠️ すべてのパスでKindleデータベースが見つかりませんでした');
    
    // Kindleアプリのディレクトリ構造を確認
    try {
      const kindleContainerPath = `${process.env.HOME}/Library/Containers/com.amazon.Lassen`;
      console.log(`🔍 Kindleコンテナディレクトリの確認: ${kindleContainerPath}`);
      await fs.access(kindleContainerPath);
      console.log('✅ Kindleコンテナディレクトリが存在します');
      
      // サブディレクトリを確認
      const dataPath = `${kindleContainerPath}/Data`;
      const libraryPath = `${dataPath}/Library`;
      const protectedPath = `${libraryPath}/Protected`;
      
      console.log(`📂 Data ディレクトリ: ${await this.checkDirectory(dataPath)}`);
      console.log(`📂 Library ディレクトリ: ${await this.checkDirectory(libraryPath)}`);
      console.log(`📂 Protected ディレクトリ: ${await this.checkDirectory(protectedPath)}`);
      
      // Protectedディレクトリの中身を確認
      if (await this.checkDirectory(protectedPath)) {
        try {
          const files = await fs.readdir(protectedPath);
          console.log(`📋 Protected ディレクトリの内容:`, files);
        } catch (error) {
          console.log(`❌ Protected ディレクトリの読み取りエラー: ${error.message}`);
        }
      }
      
    } catch (error) {
      console.log(`❌ Kindleコンテナディレクトリが見つかりません: ${error.message}`);
      console.log('💡 Kindleアプリがインストールされていない可能性があります');
    }
    
    return null;
  }

  /**
   * クォートを除去
   * @param {string} text - 処理するテキスト
   * @returns {string} クォートが除去されたテキスト
   */
  removeQuotes(text) {
    if (!text) return '';
    return text.replace(/^["']|["']$/g, '');
  }

  /**
   * 文字化けしたテキストを修正
   * @param {string} text - 修正するテキスト
   * @returns {string} 修正されたテキスト
   */
  fixGarbledText(text) {
    if (!text || text === '著者不明') return text;
    
    try {
      // 文字化けパターンをチェック
      const hasGarbledChars = /[\x00-\x08\x0B\x0C\x0E-\x1F\x7F\uFFFD]/.test(text) || // 制御文字や置換文字
                             /[^\x20-\x7E\u00A0-\uFFFF]/.test(text) || // 印刷不可能文字
                             /\^[A-Z]/.test(text) || // ^A, ^B などの制御文字表現
                             text.includes('�') || // 文字化け記号
                             text.length > 100; // 異常に長い文字列
      
      if (hasGarbledChars) {
        console.log(`🔧 文字化け検出: "${text}" -> "著者不明"`);
        return '著者不明';
      }
      
      // 基本的なクリーンアップ
      let cleaned = text
        .replace(/â€™/g, "'")  // 右シングルクォート
        .replace(/â€œ/g, '"')  // 左ダブルクォート
        .replace(/â€/g, '"')   // 右ダブルクォート
        .replace(/â€"/g, '—')  // emダッシュ
        .trim();
      
      // 空文字列チェック
      if (!cleaned) {
        return '著者不明';
      }
      
      return cleaned;
    } catch (error) {
      console.warn('文字化け修正エラー:', error.message);
      return '著者不明';
    }
  }

  /**
   * 文字化けしたテキストをクリーンアップ
   * @param {string} text - クリーンアップするテキスト
   * @returns {string} クリーンアップされたテキスト
   */
  cleanText(text) {
    if (!text) return '';
    
    try {
      // 制御文字や不正な文字を除去
      let cleaned = text
        .replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g, '') // 制御文字を除去
        .replace(/[^\x20-\x7E\u00A0-\uFFFF]/g, '') // 印刷可能文字以外を除去
        .trim();
      
      // 空文字列の場合はデフォルト値を返す
      if (!cleaned) {
        return text.includes('AUTHOR') ? '著者不明' : 'タイトル不明';
      }
      
      return cleaned;
    } catch (error) {
      console.warn('テキストクリーンアップエラー:', error.message);
      return text.includes('AUTHOR') ? '著者不明' : 'タイトル不明';
    }
  }

  /**
   * ディレクトリの存在確認ヘルパー
   * @param {string} dirPath - ディレクトリパス
   * @returns {Promise<boolean>} 存在するかどうか
   */
  async checkDirectory(dirPath) {
    try {
      await fs.access(dirPath);
      return true;
    } catch (error) {
      return false;
    }
  }

  /**
   * Kindleデータベースからデータを取得
   * kindle-title-exporterライブラリを使用して文字化け問題を解決
   * @param {string} dbPath - データベースパス
   * @returns {Promise<Array>} 書籍データ配列
   */
  async queryKindleDatabase(dbPath) {
    try {
      console.log('📚 kindle-title-exporterライブラリを使用してKindleデータを取得中...');
      console.log(`📂 データベースパス: ${dbPath}`);

      // kindle-title-exporterライブラリを使用してタイトルと著者を取得
      console.log('🔧 generateOutput関数を呼び出し中...');
      const kindleOutput = generateOutput([
        '-d', dbPath,
        '-f', 'json'
      ]);
      
      console.log('🔍 kindle-title-exporterの生出力:');
      console.log(kindleOutput);
      
      // JSONデータをパース
      const kindleData = JSON.parse(kindleOutput);
      
      console.log(`📊 kindle-title-exporterから取得したデータ数: ${kindleData.length}`);
      
      // 最初の3件のデータ構造を確認
      if (kindleData.length > 0) {
        console.log('🔍 最初の3件のデータ構造:');
        for (let i = 0; i < Math.min(3, kindleData.length); i++) {
          console.log(`[${i}]:`, JSON.stringify(kindleData[i], null, 2));
        }
      }
      
      if (kindleData.length === 0) {
        console.log('📚 Kindleデータベースに書籍が見つかりませんでした');
        return [];
      }

      const books = [];

      for (let i = 0; i < kindleData.length; i++) {
        const kindleBook = kindleData[i];
        
        try {
          console.log(`📖 処理中 ${i + 1}/${kindleData.length}: タイトル="${kindleBook.title}", 著者="${kindleBook.author}"`);
          
          if (kindleBook.title && kindleBook.title.trim()) {
            // kindle-title-exporterライブラリが既に文字化けを解決しているため、
            // 追加のクリーンアップは最小限に留める
            const cleanTitle = kindleBook.title.trim();
            const cleanAuthor = kindleBook.author && kindleBook.author.trim() ? 
              kindleBook.author.trim() : '著者不明';
            
            console.log(`✨ 処理後: タイトル="${cleanTitle}", 著者="${cleanAuthor}"`);
            
            const book = {
              bookId: kindleBook.bookId || null,
              asin: kindleBook.asin || `local-${Date.now()}-${Math.random().toString(36).substring(2, 9)}`,
              title: cleanTitle,
              authors: cleanAuthor !== '著者不明' ? [cleanAuthor] : ['著者不明'],
              description: null,
              publishDate: kindleBook.publicationDate || null,
              purchaseDate: kindleBook.purchaseDate || new Date().toISOString().split('T')[0],
              readingProgress: 0,
              price: null,
              format: 'Kindle版',
              fileSize: null,
              language: kindleBook.language || '日本語',
              publisher: kindleBook.publisher || null,
              categories: ['電子書籍'],
              source: 'local-kindle-app'
            };

            books.push(book);
          }
        } catch (error) {
          console.warn(`書籍データ解析エラー (${i + 1}):`, error.message);
          continue;
        }
      }

      console.log(`📖 kindle-title-exporterから${books.length}冊の書籍を取得完了`);
      return books;
    } catch (error) {
      console.error('kindle-title-exporterライブラリエラー:', error);
      
      // フォールバック: 従来のSQLiteクエリ方式を試行
      console.log('🔄 フォールバック: 従来のSQLiteクエリ方式を試行...');
      return await this.queryKindleDatabaseFallback(dbPath);
    }
  }

  /**
   * フォールバック用のKindleデータベースクエリ（従来の方式）
   * kindle-title-exporterライブラリのロジックを参考に改良
   * @param {string} dbPath - データベースパス
   * @returns {Promise<Array>} 書籍データ配列
   */
  async queryKindleDatabaseFallback(dbPath) {
    try {
      console.log('📚 フォールバック: better-sqlite3を使用してKindleデータを取得中...');
      
      // better-sqlite3を使用（kindle-title-exporterと同じ方法）
      const Database = require('better-sqlite3');
      const db = new Database(dbPath, { readonly: true });
      
      try {
        // kindle-title-exporterと同じクエリを使用
        const selectStmt = db.prepare(`
          SELECT
            ZBOOK.*,
            ZGROUP.ZDISPLAYNAME as series_name,
            ZGROUPITEM.ZPOSITION as series_position,
            ZGROUPITEM.ZPOSITIONLABEL as series_position_label
          FROM "ZBOOK" AS ZBOOK
          LEFT JOIN ZGROUPITEM ON ZBOOK.Z_PK = ZGROUPITEM.ZBOOK
          LEFT JOIN ZGROUP ON ZGROUPITEM.ZPARENTCONTAINER = ZGROUP.Z_PK
          ORDER BY ZBOOK.ZSORTTITLE ASC
        `);
        
        const rows = selectStmt.all();
        console.log(`📊 better-sqlite3で${rows.length}行を取得`);
        
        const books = [];
        
        for (let i = 0; i < rows.length; i++) {
          const row = rows[i];
          
          try {
            // タイトルの取得
            const title = row.ZDISPLAYTITLE;
            if (!title || !title.trim()) {
              continue;
            }
            
            // 著者名の取得（ZSYNCMETADATAATTRIBUTES BLOBから）
            let author = '著者不明';
            if (row.ZSYNCMETADATAATTRIBUTES) {
              try {
                author = await this.extractAuthorFromPlist(row.ZSYNCMETADATAATTRIBUTES);
              } catch (error) {
                console.warn(`著者情報の抽出に失敗 (${title}):`, error.message);
              }
            }
            
            // ASINの取得
            let asin = null;
            if (row.ZSYNCMETADATAATTRIBUTES) {
              try {
                asin = await this.extractAsinFromPlist(row.ZSYNCMETADATAATTRIBUTES);
              } catch (error) {
                console.warn(`ASIN情報の抽出に失敗 (${title}):`, error.message);
              }
            }
            
            console.log(`📖 処理中 ${i + 1}/${rows.length}: タイトル="${title}", 著者="${author}"`);
            
            const book = {
              bookId: row.ZBOOKID || null,
              asin: asin || row.ZBOOKID || `local-${Date.now()}-${Math.random().toString(36).substring(2, 9)}`,
              title: title.trim(),
              authors: author !== '著者不明' ? [author] : ['著者不明'],
              description: null,
              publishDate: row.ZRAWPUBLICATIONDATE ? new Date(row.ZRAWPUBLICATIONDATE * 1000).toISOString().split('T')[0] : null,
              purchaseDate: new Date().toISOString().split('T')[0],
              readingProgress: 0,
              price: null,
              format: 'Kindle版',
              fileSize: null,
              language: row.ZLANGUAGE || '日本語',
              publisher: row.ZRAWPUBLISHER || null,
              categories: ['電子書籍'],
              source: 'local-kindle-app'
            };

            books.push(book);
          } catch (error) {
            console.warn(`書籍データ解析エラー (行 ${i + 1}):`, error.message);
            continue;
          }
        }

        console.log(`📖 フォールバック方式で${books.length}冊の書籍を取得`);
        return books;
      } finally {
        db.close();
      }
    } catch (error) {
      console.error('フォールバックKindleデータベースクエリエラー:', error);
      
      // 最終フォールバック: 従来のsqlite3コマンド方式
      console.log('🔄 最終フォールバック: sqlite3コマンド方式を試行...');
      return await this.queryKindleDatabaseLegacy(dbPath);
    }
  }

  /**
   * ZSYNCMETADATAATTRIBUTES BLOBから著者情報を抽出
   * @param {Buffer} plistBuffer - plistバイナリデータ
   * @returns {Promise<string>} 著者名
   */
  async extractAuthorFromPlist(plistBuffer) {
    try {
      if (!plistBuffer || !Buffer.isBuffer(plistBuffer)) {
        return '著者不明';
      }

      // bplist-parserを使用してplistをデコード
      const bplistParser = require('bplist-parser');
      const parsed = bplistParser.parseBuffer(plistBuffer);
      
      if (!parsed || !parsed[0]) {
        return '著者不明';
      }

      // NSKeyedArchiverの構造を解析
      const firstObj = parsed[0];
      const objects = firstObj.$objects;
      const top = firstObj.$top;
      const root = top?.root;

      if (!root || typeof root.UID !== 'number' || !objects) {
        return '著者不明';
      }

      // ルートオブジェクトから著者情報を取得
      const rootObj = objects[root.UID];
      if (rootObj && rootObj.attributes) {
        const attrsUID = rootObj.attributes;
        const attrs = this.decodeNSKeyedArchiveObject(objects[attrsUID.UID], objects);
        
        if (attrs && attrs.authors && attrs.authors.author) {
          return attrs.authors.author;
        }
      }

      return '著者不明';
    } catch (error) {
      console.warn('plist著者情報抽出エラー:', error.message);
      return '著者不明';
    }
  }

  /**
   * ZSYNCMETADATAATTRIBUTES BLOBからASIN情報を抽出
   * @param {Buffer} plistBuffer - plistバイナリデータ
   * @returns {Promise<string|null>} ASIN
   */
  async extractAsinFromPlist(plistBuffer) {
    try {
      if (!plistBuffer || !Buffer.isBuffer(plistBuffer)) {
        return null;
      }

      // bplist-parserを使用してplistをデコード
      const bplistParser = require('bplist-parser');
      const parsed = bplistParser.parseBuffer(plistBuffer);
      
      if (!parsed || !parsed[0]) {
        return null;
      }

      // NSKeyedArchiverの構造を解析
      const firstObj = parsed[0];
      const objects = firstObj.$objects;
      const top = firstObj.$top;
      const root = top?.root;

      if (!root || typeof root.UID !== 'number' || !objects) {
        return null;
      }

      // ルートオブジェクトからASIN情報を取得
      const rootObj = objects[root.UID];
      if (rootObj && rootObj.attributes) {
        const attrsUID = rootObj.attributes;
        const attrs = this.decodeNSKeyedArchiveObject(objects[attrsUID.UID], objects);
        
        if (attrs && attrs.ASIN) {
          return attrs.ASIN;
        }
      }

      return null;
    } catch (error) {
      console.warn('plist ASIN情報抽出エラー:', error.message);
      return null;
    }
  }

  /**
   * NSKeyedArchiverオブジェクトをデコード
   * @param {Object} obj - デコードするオブジェクト
   * @param {Array} objects - オブジェクト配列
   * @param {Set} visited - 循環参照防止用
   * @returns {Object} デコードされたオブジェクト
   */
  decodeNSKeyedArchiveObject(obj, objects, visited = new Set()) {
    if (!obj || typeof obj !== 'object') {
      return obj;
    }

    // UID参照の解決
    if ('UID' in obj) {
      const uid = obj.UID;
      if (visited.has(uid)) {
        return null;
      }
      visited.add(uid);
      const resolved = objects[uid];
      return this.decodeNSKeyedArchiveObject(resolved, objects, visited);
    }

    // 配列の場合
    if ('NS.objects' in obj && !('NS.keys' in obj)) {
      const items = obj['NS.objects'];
      return items.map(item => this.decodeNSKeyedArchiveObject(item, objects, new Set()));
    }

    // 辞書の場合
    if ('NS.keys' in obj && 'NS.objects' in obj) {
      const result = {};
      const keys = obj['NS.keys'];
      const values = obj['NS.objects'];
      for (let i = 0; i < keys.length; i++) {
        const key = this.decodeNSKeyedArchiveObject(keys[i], objects, new Set());
        const value = this.decodeNSKeyedArchiveObject(values[i], objects, new Set());
        if (typeof key === 'string') {
          result[key] = value;
        }
      }
      return result;
    }

    return obj;
  }

  /**
   * 最終フォールバック用のKindleデータベースクエリ（従来のsqlite3コマンド方式）
   * @param {string} dbPath - データベースパス
   * @returns {Promise<Array>} 書籍データ配列
   */
  async queryKindleDatabaseLegacy(dbPath) {
    try {
      // まず、ZBOOKテーブルの構造を確認
      console.log('📋 ZBOOKテーブルの構造を確認中...');
      const schemaQuery = `PRAGMA table_info(ZBOOK);`;
      const schemaCommand = `sqlite3 "${dbPath}" "${schemaQuery}"`;
      
      try {
        const schemaResult = execSync(schemaCommand, { encoding: 'utf8' });
        console.log('📊 ZBOOKテーブルの構造:');
        console.log(schemaResult);
      } catch (schemaError) {
        console.warn('⚠️ テーブル構造の取得に失敗:', schemaError.message);
      }

      // 利用可能なテーブル一覧を確認
      console.log('📋 データベース内のテーブル一覧を確認中...');
      const tablesQuery = `.tables`;
      const tablesCommand = `sqlite3 "${dbPath}" "${tablesQuery}"`;
      
      try {
        const tablesResult = execSync(tablesCommand, { encoding: 'utf8' });
        console.log('📊 利用可能なテーブル:');
        console.log(tablesResult);
      } catch (tablesError) {
        console.warn('⚠️ テーブル一覧の取得に失敗:', tablesError.message);
      }

      // シンプルなクエリでZBOOKテーブルの基本データを取得
      console.log('📚 ZBOOKテーブルから全書籍データを取得中...');
      
      // まず、生データを確認
      const testQuery = `SELECT ZBOOKID, ZDISPLAYTITLE, ZDISPLAYAUTHOR FROM ZBOOK LIMIT 3;`;
      const testCommand = `sqlite3 "${dbPath}" "${testQuery}"`;
      
      try {
        const testResult = execSync(testCommand, { encoding: 'utf8' });
        console.log('🔍 生データサンプル:');
        console.log(testResult);
      } catch (error) {
        console.warn('生データ確認エラー:', error.message);
      }

      const query = `
        SELECT 
          ZBOOKID,
          ZDISPLAYTITLE,
          ZDISPLAYAUTHOR,
          ZPARENTASIN
        FROM ZBOOK 
        WHERE ZDISPLAYTITLE IS NOT NULL 
        AND ZDISPLAYTITLE != ''
        ORDER BY ZDISPLAYTITLE;
      `;

      // 複数のエンコーディング方法を試行
      let result;
      const commands = [
        `sqlite3 -separator '|' "${dbPath}" "${query}"`,
        `sqlite3 "${dbPath}" "${query}"`,
        `sqlite3 -csv "${dbPath}" "${query}"`
      ];

      for (let i = 0; i < commands.length; i++) {
        try {
          console.log(`🔄 コマンド ${i + 1} を試行: ${commands[i]}`);
          result = execSync(commands[i], { 
            encoding: 'utf8',
            env: { ...process.env, LANG: 'ja_JP.UTF-8', LC_ALL: 'ja_JP.UTF-8' }
          });
          console.log(`✅ コマンド ${i + 1} 成功`);
          break;
        } catch (error) {
          console.warn(`❌ コマンド ${i + 1} 失敗:`, error.message);
          if (i === commands.length - 1) {
            throw error;
          }
        }
      }
      
      if (!result.trim()) {
        console.log('📚 Kindleデータベースに書籍が見つかりませんでした');
        return [];
      }

      const lines = result.trim().split('\n');
      const books = [];

      console.log(`📊 取得した行数: ${lines.length}`);
      
      for (let i = 0; i < lines.length; i++) {
        const line = lines[i];
        try {
          // CSVとパイプ区切りの両方に対応
          const parts = line.includes(',') ? line.split(',') : line.split('|');
          
          if (parts.length >= 2) {
            const [bookId, displayTitle, displayAuthor, parentAsin] = parts;
            
            console.log(`📖 処理中 ${i + 1}: タイトル="${displayTitle}", 著者="${displayAuthor}"`);
            
            if (displayTitle && displayTitle.trim()) {
              // クォートを除去
              const cleanTitle = this.removeQuotes(displayTitle.trim());
              const cleanAuthor = displayAuthor && displayAuthor.trim() ? 
                this.removeQuotes(displayAuthor.trim()) : '著者不明';
              
              // 文字化けパターンをチェック
              const finalAuthor = this.fixGarbledText(cleanAuthor);
              
              console.log(`✨ 処理後: タイトル="${cleanTitle}", 著者="${finalAuthor}"`);
              
              const book = {
                bookId: bookId || null,
                asin: parentAsin || bookId || `local-${Date.now()}-${Math.random().toString(36).substring(2, 9)}`,
                title: cleanTitle,
                authors: finalAuthor !== '著者不明' ? [finalAuthor] : ['著者不明'],
                description: null,
                publishDate: null,
                purchaseDate: new Date().toISOString().split('T')[0],
                readingProgress: 0,
                price: null,
                format: 'Kindle版',
                fileSize: null,
                language: '日本語',
                publisher: null,
                categories: ['電子書籍'],
                source: 'local-kindle-app'
              };

              books.push(book);
            }
          }
        } catch (error) {
          console.warn(`書籍データ解析エラー (行 ${i + 1}):`, error.message);
          continue;
        }
      }

      console.log(`📖 フォールバック方式で${books.length}冊の書籍を取得`);
      return books;
    } catch (error) {
      console.error('フォールバックKindleデータベースクエリエラー:', error);
      throw new Error(`データベースクエリに失敗: ${error.message}`);
    }
  }

  /**
   * 最終フォールバック用のKindleデータベースクエリ（従来のsqlite3コマンド方式）
   * @param {string} dbPath - データベースパス
   * @returns {Promise<Array>} 書籍データ配列
   */
  async queryKindleDatabaseLegacy(dbPath) {
    try {
      console.log('📚 最終フォールバック: sqlite3コマンドでKindleデータを取得中...');
      
      const query = `
        SELECT 
          ZBOOKID,
          ZDISPLAYTITLE,
          ZDISPLAYAUTHOR,
          ZPARENTASIN
        FROM ZBOOK 
        WHERE ZDISPLAYTITLE IS NOT NULL 
        AND ZDISPLAYTITLE != ''
        ORDER BY ZDISPLAYTITLE;
      `;

      // 複数のエンコーディング方法を試行
      let result;
      const commands = [
        `sqlite3 -separator '|' "${dbPath}" "${query}"`,
        `sqlite3 "${dbPath}" "${query}"`,
        `sqlite3 -csv "${dbPath}" "${query}"`
      ];

      for (let i = 0; i < commands.length; i++) {
        try {
          console.log(`🔄 コマンド ${i + 1} を試行: ${commands[i]}`);
          result = execSync(commands[i], { 
            encoding: 'utf8',
            env: { ...process.env, LANG: 'ja_JP.UTF-8', LC_ALL: 'ja_JP.UTF-8' }
          });
          console.log(`✅ コマンド ${i + 1} 成功`);
          break;
        } catch (error) {
          console.warn(`❌ コマンド ${i + 1} 失敗:`, error.message);
          if (i === commands.length - 1) {
            throw error;
          }
        }
      }
      
      if (!result.trim()) {
        console.log('📚 Kindleデータベースに書籍が見つかりませんでした');
        return [];
      }

      const lines = result.trim().split('\n');
      const books = [];

      console.log(`📊 取得した行数: ${lines.length}`);
      
      for (let i = 0; i < lines.length; i++) {
        const line = lines[i];
        try {
          // CSVとパイプ区切りの両方に対応
          const parts = line.includes(',') ? line.split(',') : line.split('|');
          
          if (parts.length >= 2) {
            const [bookId, displayTitle, displayAuthor, parentAsin] = parts;
            
            console.log(`📖 処理中 ${i + 1}: タイトル="${displayTitle}", 著者="${displayAuthor}"`);
            
            if (displayTitle && displayTitle.trim()) {
              // クォートを除去
              const cleanTitle = this.removeQuotes(displayTitle.trim());
              const cleanAuthor = displayAuthor && displayAuthor.trim() ? 
                this.removeQuotes(displayAuthor.trim()) : '著者不明';
              
              // 文字化けパターンをチェック
              const finalAuthor = this.fixGarbledText(cleanAuthor);
              
              console.log(`✨ 処理後: タイトル="${cleanTitle}", 著者="${finalAuthor}"`);
              
              const book = {
                bookId: bookId || null,
                asin: parentAsin || bookId || `local-${Date.now()}-${Math.random().toString(36).substring(2, 9)}`,
                title: cleanTitle,
                authors: finalAuthor !== '著者不明' ? [finalAuthor] : ['著者不明'],
                description: null,
                publishDate: null,
                purchaseDate: new Date().toISOString().split('T')[0],
                readingProgress: 0,
                price: null,
                format: 'Kindle版',
                fileSize: null,
                language: '日本語',
                publisher: null,
                categories: ['電子書籍'],
                source: 'local-kindle-app'
              };

              books.push(book);
            }
          }
        } catch (error) {
          console.warn(`書籍データ解析エラー (行 ${i + 1}):`, error.message);
          continue;
        }
      }

      console.log(`📖 最終フォールバック方式で${books.length}冊の書籍を取得`);
      return books;
    } catch (error) {
      console.error('最終フォールバックKindleデータベースクエリエラー:', error);
      throw new Error(`データベースクエリに失敗: ${error.message}`);
    }
  }

  /**
   * ZEXTENDEDMETADATA BLOBフィールドから情報を抽出
   * 注意: BLOBデータは複雑な構造のため、基本的な情報のみ抽出
   * @param {string} extendedMetadata - 拡張メタデータ
   * @returns {Object} 解析されたメタデータ
   */
  parseExtendedMetadata(extendedMetadata) {
    const metadata = {};
    
    try {
      // BLOBデータから読み取り可能な文字列を抽出
      // 実際のBLOBデータはバイナリ形式のため、完全な解析は困難
      // 基本的なパターンマッチングで情報を抽出
      
      if (typeof extendedMetadata === 'string') {
        // 出版社情報の抽出
        const publisherMatch = extendedMetadata.match(/publisher["\s]*[:=]["\s]*([^"'\n\r]+)/i);
        if (publisherMatch) {
          metadata.publisher = publisherMatch[1].trim();
        }
        
        // 言語情報の抽出
        const languageMatch = extendedMetadata.match(/language["\s]*[:=]["\s]*([^"'\n\r]+)/i);
        if (languageMatch) {
          metadata.language = languageMatch[1].trim();
        }
        
        // 価格情報の抽出
        const priceMatch = extendedMetadata.match(/price["\s]*[:=]["\s]*([0-9.]+)/i);
        if (priceMatch) {
          metadata.price = `¥${Math.floor(parseFloat(priceMatch[1]))}`;
        }
      }
    } catch (error) {
      console.warn('メタデータ解析エラー:', error.message);
    }
    
    return metadata;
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
   * Kindleデータベースアクセス権限をチェック
   * @returns {Promise<boolean>} アクセス可能性
   */
  async checkDatabaseAccess() {
    try {
      const systemInfo = this.getSystemInfo();
      
      if (!systemInfo.isMacOS) {
        console.warn('⚠️ KindleローカルデータアクセスはmacOSでのみサポートされています');
        return false;
      }

      const dbPath = await this.findKindleDatabase();
      return dbPath !== null;
    } catch (error) {
      console.error('Kindleデータベースアクセスチェックエラー:', error.message);
      return false;
    }
  }

  /**
   * 個別のKindle書籍を処理
   * @param {Object} kindleBook - Kindle書籍データ
   * @param {boolean} updateExisting - 既存書籍更新フラグ
   * @param {boolean} includeProgress - 読書進捗含有フラグ
   */
  async processKindleBook(kindleBook, updateExisting, includeProgress) {
    try {
      console.log(`🔍 処理中: ${kindleBook.title} (ASIN: ${kindleBook.asin})`);
      
      // 既存書籍チェック（ASINで検索）
      const existingBook = await this.findExistingKindleBook(kindleBook.asin);
      
      if (existingBook) {
        console.log(`📚 既存書籍発見: ${existingBook.title} (ID: ${existingBook.id})`);
        if (updateExisting) {
          await this.updateKindleBook(existingBook, kindleBook, includeProgress);
          this.importResults.importedBooks++;
          console.log(`🔄 更新: ${kindleBook.title}`);
        } else {
          this.importResults.skippedBooks++;
          console.log(`⏭️ スキップ: ${kindleBook.title} (既存)`);
        }
      } else {
        console.log(`➕ 新規書籍として追加: ${kindleBook.title}`);
        await this.createKindleBook(kindleBook, includeProgress);
        this.importResults.importedBooks++;
        console.log(`✅ 追加完了: ${kindleBook.title}`);
      }
    } catch (error) {
      console.error(`❌ 書籍処理エラー (${kindleBook.title}):`, error);
      throw new Error(`Kindle書籍処理エラー: ${error.message}`);
    }
  }

  /**
   * 既存のKindle書籍を検索
   * @param {string} asin - Amazon ASIN
   * @returns {Promise<Object|null>} 既存書籍データ
   */
  async findExistingKindleBook(asin) {
    try {
      return await bookService.findByPlatformId('kindle', asin);
    } catch (error) {
      console.warn('既存Kindle書籍検索エラー:', error.message);
      return null;
    }
  }

  /**
   * 新規Kindle書籍を作成
   * @param {Object} kindleBook - Kindle書籍データ
   * @param {boolean} includeProgress - 読書進捗含有フラグ
   */
  async createKindleBook(kindleBook, includeProgress) {
    try {
      // Amazon書影の直接URLを生成
      const coverUrls = this.generateAmazonCoverUrls(kindleBook.asin);

      const bookData = {
        title: kindleBook.title,
        authors: kindleBook.authors.join(', '),
        platform: 'kindle',
        platform_id: kindleBook.asin,
        url: `https://read.amazon.com/kp/embed?asin=${kindleBook.asin}`,
        cover_url: coverUrls.large,
        cover_small: coverUrls.small,
        cover_medium: coverUrls.medium,
        cover_large: coverUrls.large,
        description: kindleBook.description || null,
        published_date: kindleBook.publishDate || null,
        purchase_date: kindleBook.purchaseDate || null,
        reading_progress: includeProgress ? kindleBook.readingProgress : 0,
        metadata: JSON.stringify({
          asin: kindleBook.asin,
          kindlePrice: kindleBook.price,
          kindleFormat: kindleBook.format,
          kindleFileSize: kindleBook.fileSize,
          kindleLanguage: kindleBook.language,
          kindlePublisher: kindleBook.publisher,
          kindleCategories: kindleBook.categories,
          importedAt: new Date(),
          lastSyncedAt: new Date()
        })
      };

      await bookService.createBook(bookData);
      console.log(`📸 書影URL設定: ${kindleBook.title} - ${coverUrls.medium}`);
    } catch (error) {
      throw new Error(`新規Kindle書籍作成エラー: ${error.message}`);
    }
  }

  /**
   * 既存Kindle書籍を更新
   * @param {Object} existingBook - 既存書籍データ
   * @param {Object} kindleBook - Kindle書籍データ
   * @param {boolean} includeProgress - 読書進捗含有フラグ
   */
  async updateKindleBook(existingBook, kindleBook, includeProgress) {
    try {
      const existingMetadata = JSON.parse(existingBook.metadata || '{}');
      
      // 書影がない場合はAmazon書影URLを生成
      let coverUrls = {
        small: existingBook.cover_small,
        medium: existingBook.cover_medium,
        large: existingBook.cover_large
      };

      if (!existingBook.cover_url && !existingBook.cover_large) {
        coverUrls = this.generateAmazonCoverUrls(kindleBook.asin);
        console.log(`📸 書影URL設定 (更新): ${kindleBook.title} - ${coverUrls.medium}`);
      }
      
      const updateData = {
        title: kindleBook.title,
        authors: kindleBook.authors.join(', '),
        cover_url: coverUrls.large || existingBook.cover_url,
        cover_small: coverUrls.small || existingBook.cover_small,
        cover_medium: coverUrls.medium || existingBook.cover_medium,
        cover_large: coverUrls.large || existingBook.cover_large,
        description: kindleBook.description || existingBook.description,
        published_date: kindleBook.publishDate || existingBook.published_date,
        purchase_date: kindleBook.purchaseDate || existingBook.purchase_date,
        reading_progress: includeProgress ? kindleBook.readingProgress : existingBook.reading_progress,
        metadata: JSON.stringify({
          ...existingMetadata,
          asin: kindleBook.asin,
          kindlePrice: kindleBook.price,
          kindleFormat: kindleBook.format,
          kindleFileSize: kindleBook.fileSize,
          kindleLanguage: kindleBook.language,
          kindlePublisher: kindleBook.publisher,
          kindleCategories: kindleBook.categories,
          lastSyncedAt: new Date()
        })
      };

      await bookService.updateBook(existingBook.id, updateData);
    } catch (error) {
      throw new Error(`既存Kindle書籍更新エラー: ${error.message}`);
    }
  }

  /**
   * モックKindleデータを生成（デモンストレーション用）
   * 実際の実装では、Kindle APIまたはエクスポートファイルから取得
   * @returns {Array} モックKindleデータ
   */
  generateMockKindleData() {
    console.log('📚 新しいKindleモックデータを生成中...');
    
    // 毎回異なる書籍を生成するためのデータプール
    const bookTemplates = [
      {
        titleBase: 'JavaScript完全ガイド',
        authors: ['田中太郎', '山田花子'],
        description: 'JavaScriptの基礎から応用まで完全解説。',
        publisher: 'プログラミング出版',
        categories: ['コンピュータ・IT', 'JavaScript'],
        priceRange: [1500, 3000]
      },
      {
        titleBase: 'Python機械学習入門',
        authors: ['佐藤一郎'],
        description: 'Pythonを使った機械学習の実践的な入門書。',
        publisher: 'AI出版社',
        categories: ['コンピュータ・IT', '機械学習'],
        priceRange: [2000, 4000]
      },
      {
        titleBase: 'React開発実践',
        authors: ['鈴木次郎', '高橋三郎'],
        description: 'Reactを使ったモダンなフロントエンド開発。',
        publisher: 'フロントエンド出版',
        categories: ['コンピュータ・IT', 'React'],
        priceRange: [1800, 3500]
      },
      {
        titleBase: 'Node.js サーバーサイド開発',
        authors: ['伊藤四郎'],
        description: 'Node.jsによるサーバーサイド開発の実践。',
        publisher: 'バックエンド技術社',
        categories: ['コンピュータ・IT', 'Node.js'],
        priceRange: [2200, 3800]
      },
      {
        titleBase: 'データベース設計の基礎',
        authors: ['渡辺五郎', '中村六子'],
        description: '効率的なデータベース設計の理論と実践。',
        publisher: 'データベース出版',
        categories: ['コンピュータ・IT', 'データベース'],
        priceRange: [2500, 4500]
      },
      {
        titleBase: 'クラウドアーキテクチャ入門',
        authors: ['加藤七郎'],
        description: 'AWSとAzureを使ったクラウド設計の基礎。',
        publisher: 'クラウド技術社',
        categories: ['コンピュータ・IT', 'クラウド'],
        priceRange: [3000, 5000]
      },
      {
        titleBase: 'セキュリティ対策実践',
        authors: ['松本八郎', '木村九子'],
        description: 'Webアプリケーションのセキュリティ対策。',
        publisher: 'セキュリティ出版',
        categories: ['コンピュータ・IT', 'セキュリティ'],
        priceRange: [2800, 4200]
      },
      {
        titleBase: 'DevOps実践ガイド',
        authors: ['小林十郎'],
        description: 'CI/CDとインフラ自動化の実践的手法。',
        publisher: 'DevOps出版社',
        categories: ['コンピュータ・IT', 'DevOps'],
        priceRange: [2600, 4000]
      }
    ];

    // ランダムに2-4冊の書籍を生成
    const numBooks = Math.floor(Math.random() * 3) + 2; // 2-4冊
    const selectedTemplates = this.shuffleArray([...bookTemplates]).slice(0, numBooks);
    
    const generatedBooks = selectedTemplates.map((template, index) => {
      const timestamp = Date.now();
      const randomId = Math.floor(Math.random() * 10000);
      const asin = `B${(timestamp + randomId + index).toString(16).toUpperCase().slice(-8)}`;
      
      const price = Math.floor(Math.random() * (template.priceRange[1] - template.priceRange[0])) + template.priceRange[0];
      const fileSize = (Math.random() * 8 + 1).toFixed(1); // 1.0-9.0 MB
      const readingProgress = Math.floor(Math.random() * 100);
      
      // 版数やエディションを追加してタイトルを多様化
      const editions = ['', '第2版', '改訂版', '最新版', '実践編'];
      const edition = editions[Math.floor(Math.random() * editions.length)];
      const title = edition ? `${template.titleBase} ${edition}` : template.titleBase;
      
      // 購入日と出版日を生成
      const publishDate = this.generateRandomDate('2022-01-01', '2024-12-31');
      const purchaseDate = this.generateRandomDate(publishDate, '2024-12-31');
      
      return {
        asin,
        title,
        authors: template.authors,
        description: template.description,
        publishDate,
        purchaseDate,
        readingProgress,
        price: `¥${price.toLocaleString()}`,
        format: 'Kindle版',
        fileSize: `${fileSize} MB`,
        language: '日本語',
        publisher: template.publisher,
        categories: template.categories
      };
    });
    
    console.log(`📖 生成された書籍数: ${generatedBooks.length}`);
    generatedBooks.forEach(book => {
      console.log(`  - ${book.title} (ASIN: ${book.asin})`);
    });
    
    return generatedBooks;
  }

  /**
   * 配列をシャッフル
   * @param {Array} array - シャッフルする配列
   * @returns {Array} シャッフルされた配列
   */
  shuffleArray(array) {
    const shuffled = [...array];
    for (let i = shuffled.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }
    return shuffled;
  }

  /**
   * ランダムな日付を生成
   * @param {string} startDate - 開始日（YYYY-MM-DD）
   * @param {string} endDate - 終了日（YYYY-MM-DD）
   * @returns {string} ランダムな日付（YYYY-MM-DD）
   */
  generateRandomDate(startDate, endDate) {
    const start = new Date(startDate);
    const end = new Date(endDate);
    const randomTime = start.getTime() + Math.random() * (end.getTime() - start.getTime());
    return new Date(randomTime).toISOString().split('T')[0];
  }

  /**
   * Kindle Cloud Readerから読書進捗を取得（プレースホルダー）
   * @param {string} asin - Amazon ASIN
   * @returns {Promise<number>} 読書進捗（0-100）
   */
  async getReadingProgress() {
    try {
      // 実際の実装では、Kindle APIを使用して読書進捗を取得
      // この実装はプレースホルダーです
      console.warn('Kindle読書進捗取得は未実装です');
      return Math.floor(Math.random() * 100); // ランダムな進捗を返す（デモ用）
    } catch (error) {
      console.warn('Kindle読書進捗取得エラー:', error.message);
      return 0;
    }
  }

  /**
   * KindleライブラリURLを生成
   * @param {string} asin - Amazon ASIN
   * @returns {string} KindleライブラリURL
   */
  generateKindleUrl(asin) {
    return `https://read.amazon.com/kp/embed?asin=${asin}`;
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
   * Kindle認証状態をチェック（プレースホルダー）
   * @param {Object} credentials - 認証情報
   * @returns {Promise<boolean>} 認証状態
   */
  async validateCredentials() {
    try {
      // 実際の実装では、Amazonの認証APIを使用
      console.warn('Kindle認証チェックは未実装です');
      return true; // デモ用に常にtrueを返す
    } catch (error) {
      console.error('Kindle認証エラー:', error.message);
      return false;
    }
  }
  /**
   * Amazon書影URLを生成
   * @param {string} asin - Amazon ASIN
   * @returns {Object} 書影URL（small, medium, large）
   */
  generateAmazonCoverUrls(asin) {
    if (!asin) return { small: null, medium: null, large: null };
    
    // 標準的なAmazon ASINの形式をチェック（B + 9文字の英数字）
    const isValidAsin = /^B[A-Z0-9]{9}$/.test(asin);
    
    if (!isValidAsin) {
      console.log(`⚠️ 無効なASIN形式: ${asin} - 書影URLをスキップします`);
      return { small: null, medium: null, large: null };
    }
    
    // 動作確認済みのAmazon書影URL形式を使用
    const baseUrl = 'https://images-na.ssl-images-amazon.com/images/P';
    
    return {
      small: `${baseUrl}/${asin}.01._SX160_.jpg`,
      medium: `${baseUrl}/${asin}.01._SX300_.jpg`, 
      large: `${baseUrl}/${asin}.01._SX500_.jpg`
    };
  }
}

// シングルトンインスタンスをエクスポート
export const kindleImportService = new KindleImportService();