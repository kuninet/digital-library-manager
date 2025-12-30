import fs from 'fs/promises';
import csv from 'csv-parser';
import { createReadStream } from 'fs';
import { bookService } from './bookService.js';

/**
 * CSVインポートサービス
 * CSVファイルからの書籍データインポート機能
 */
export class CsvImportService {
  
  constructor() {
    // サポートされているCSVカラム（必須・オプション）
    this.requiredColumns = ['title', 'authors'];
    this.optionalColumns = [
      'platform', 'platform_id', 'url', 'file_path', 'description',
      'published_date', 'purchase_date', 'reading_progress', 'isbn',
      'publisher', 'language', 'genre', 'categories', 'rating', 'price'
    ];
    this.allColumns = [...this.requiredColumns, ...this.optionalColumns];
    
    this.importResults = {
      totalRows: 0,
      importedBooks: 0,
      skippedBooks: 0,
      errorBooks: 0,
      validationErrors: [],
      errors: []
    };
  }

  /**
   * CSVファイルからデータをインポート
   * @param {string} filePath - CSVファイルパス
   * @param {Object} options - インポートオプション
   * @returns {Promise<Object>} インポート結果
   */
  async importFromCsv(filePath, options = {}) {
    const {
      updateExisting = false,
      skipHeader = true,
      delimiter = ',',
      encoding = 'utf8',
      onProgress = null
    } = options;

    this.resetImportResults();

    try {
      console.log(`📄 CSVインポート開始: ${filePath}`);

      // ファイル存在チェック
      await fs.access(filePath);

      // CSVデータを解析
      const csvData = await this.parseCsvFile(filePath, { delimiter, encoding });
      
      // ヘッダー検証
      if (csvData.length === 0) {
        throw new Error('CSVファイルが空です');
      }

      const headers = Object.keys(csvData[0]);
      const validationResult = this.validateCsvHeaders(headers);
      
      if (!validationResult.isValid) {
        throw new Error(`CSVヘッダーエラー: ${validationResult.errors.join(', ')}`);
      }

      this.importResults.totalRows = csvData.length;

      // 各行を処理
      for (let i = 0; i < csvData.length; i++) {
        const row = csvData[i];
        const rowNumber = i + 1;
        
        try {
          await this.processCsvRow(row, rowNumber, updateExisting);
          
          if (onProgress) {
            onProgress({
              current: i + 1,
              total: csvData.length,
              currentRow: rowNumber,
              ...this.importResults
            });
          }
        } catch (error) {
          this.importResults.errorBooks++;
          this.importResults.errors.push({
            row: rowNumber,
            data: row.title || `行${rowNumber}`,
            error: error.message
          });
          console.error(`❌ CSV行処理エラー (行${rowNumber}):`, error.message);
        }
      }

      console.log('✅ CSVインポート完了');
      return this.getImportSummary();
    } catch (error) {
      console.error('❌ CSVインポートエラー:', error);
      throw new Error(`CSVインポートに失敗しました: ${error.message}`);
    }
  }

  /**
   * CSVファイルを解析
   * @param {string} filePath - CSVファイルパス
   * @param {Object} options - 解析オプション
   * @returns {Promise<Array>} 解析されたCSVデータ
   */
  async parseCsvFile(filePath, options = {}) {
    const { delimiter = ',', encoding = 'utf8' } = options;
    
    return new Promise((resolve, reject) => {
      const results = [];
      
      createReadStream(filePath, { encoding })
        .pipe(csv({ separator: delimiter }))
        .on('data', (data) => {
          results.push(data);
        })
        .on('end', () => {
          resolve(results);
        })
        .on('error', (error) => {
          reject(new Error(`CSV解析エラー: ${error.message}`));
        });
    });
  }

  /**
   * CSVヘッダーを検証
   * @param {Array} headers - CSVヘッダー配列
   * @returns {Object} 検証結果
   */
  validateCsvHeaders(headers) {
    const errors = [];
    
    // 必須カラムの存在チェック
    for (const requiredCol of this.requiredColumns) {
      if (!headers.includes(requiredCol)) {
        errors.push(`必須カラム '${requiredCol}' が見つかりません`);
      }
    }

    // 未知のカラムの警告
    const unknownColumns = headers.filter(header => 
      !this.allColumns.includes(header)
    );
    
    if (unknownColumns.length > 0) {
      console.warn(`⚠️ 未知のカラム: ${unknownColumns.join(', ')}`);
    }

    return {
      isValid: errors.length === 0,
      errors,
      warnings: unknownColumns.length > 0 ? [`未知のカラム: ${unknownColumns.join(', ')}`] : []
    };
  }

  /**
   * CSV行を処理
   * @param {Object} row - CSV行データ
   * @param {number} rowNumber - 行番号
   * @param {boolean} updateExisting - 既存書籍更新フラグ
   */
  async processCsvRow(row, rowNumber, updateExisting) {
    try {
      // 行データの検証
      const validationResult = this.validateCsvRow(row, rowNumber);
      
      if (!validationResult.isValid) {
        this.importResults.validationErrors.push({
          row: rowNumber,
          errors: validationResult.errors
        });
        
        if (validationResult.errors.some(error => error.severity === 'error')) {
          throw new Error(`行検証エラー: ${validationResult.errors.map(e => e.message).join(', ')}`);
        }
      }

      // 既存書籍チェック
      const existingBook = await this.findExistingCsvBook(row);
      
      if (existingBook) {
        if (updateExisting) {
          await this.updateCsvBook(existingBook, row);
          this.importResults.importedBooks++;
          console.log(`🔄 更新: ${row.title} (行${rowNumber})`);
        } else {
          this.importResults.skippedBooks++;
          console.log(`⏭️ スキップ: ${row.title} (行${rowNumber}, 既存)`);
        }
      } else {
        await this.createCsvBook(row);
        this.importResults.importedBooks++;
        console.log(`➕ 追加: ${row.title} (行${rowNumber})`);
      }
    } catch (error) {
      throw new Error(`CSV行処理エラー: ${error.message}`);
    }
  }

  /**
   * CSV行データを検証
   * @param {Object} row - CSV行データ
   * @param {number} rowNumber - 行番号
   * @returns {Object} 検証結果
   */
  validateCsvRow(row, rowNumber) {
    const errors = [];

    // 必須フィールドの検証
    if (!row.title || row.title.trim().length === 0) {
      errors.push({
        field: 'title',
        message: 'タイトルは必須です',
        severity: 'error'
      });
    }

    if (!row.authors || row.authors.trim().length === 0) {
      errors.push({
        field: 'authors',
        message: '著者は必須です',
        severity: 'error'
      });
    }

    // プラットフォームの検証
    if (row.platform) {
      const validPlatforms = ['kindle', 'apple-books', 'book-walker', 'local'];
      if (!validPlatforms.includes(row.platform)) {
        errors.push({
          field: 'platform',
          message: `プラットフォームは次のいずれかである必要があります: ${validPlatforms.join(', ')}`,
          severity: 'error'
        });
      }
    }

    // 読書進捗の検証
    if (row.reading_progress) {
      const progress = parseInt(row.reading_progress);
      if (isNaN(progress) || progress < 0 || progress > 100) {
        errors.push({
          field: 'reading_progress',
          message: '読書進捗は0-100の範囲で入力してください',
          severity: 'error'
        });
      }
    }

    // URLの検証
    if (row.url && !this.isValidUrl(row.url)) {
      errors.push({
        field: 'url',
        message: 'URLの形式が正しくありません',
        severity: 'warning'
      });
    }

    // 日付の検証
    if (row.published_date && !this.isValidDate(row.published_date)) {
      errors.push({
        field: 'published_date',
        message: '出版日の形式が正しくありません (YYYY-MM-DD)',
        severity: 'warning'
      });
    }

    if (row.purchase_date && !this.isValidDate(row.purchase_date)) {
      errors.push({
        field: 'purchase_date',
        message: '購入日の形式が正しくありません (YYYY-MM-DD)',
        severity: 'warning'
      });
    }

    return {
      isValid: !errors.some(error => error.severity === 'error'),
      errors
    };
  }

  /**
   * 既存のCSV書籍を検索
   * @param {Object} row - CSV行データ
   * @returns {Promise<Object|null>} 既存書籍データ
   */
  async findExistingCsvBook(row) {
    try {
      // プラットフォームIDがある場合はそれで検索
      if (row.platform && row.platform_id) {
        const existingBook = await bookService.findByPlatformId(row.platform, row.platform_id);
        if (existingBook) return existingBook;
      }

      // タイトルと著者の組み合わせで検索
      const books = await bookService.getAllBooks();
      return books.find(book => 
        book.title.toLowerCase() === row.title.toLowerCase() &&
        book.authors.toLowerCase() === row.authors.toLowerCase()
      ) || null;
    } catch (error) {
      console.warn('既存CSV書籍検索エラー:', error.message);
      return null;
    }
  }

  /**
   * 新規CSV書籍を作成
   * @param {Object} row - CSV行データ
   */
  async createCsvBook(row) {
    try {
      const bookData = {
        title: row.title.trim(),
        authors: row.authors.trim(),
        platform: row.platform || 'local',
        platform_id: row.platform_id || null,
        url: row.url || null,
        file_path: row.file_path || null,
        description: row.description || null,
        published_date: this.parseDate(row.published_date),
        purchase_date: this.parseDate(row.purchase_date),
        reading_progress: row.reading_progress ? parseInt(row.reading_progress) : 0,
        metadata: JSON.stringify({
          isbn: row.isbn || null,
          publisher: row.publisher || null,
          language: row.language || null,
          genre: row.genre || null,
          categories: row.categories ? row.categories.split(',').map(c => c.trim()) : [],
          rating: row.rating ? parseFloat(row.rating) : null,
          price: row.price || null,
          importedAt: new Date(),
          importSource: 'csv'
        })
      };

      await bookService.createBook(bookData);
    } catch (error) {
      throw new Error(`新規CSV書籍作成エラー: ${error.message}`);
    }
  }

  /**
   * 既存CSV書籍を更新
   * @param {Object} existingBook - 既存書籍データ
   * @param {Object} row - CSV行データ
   */
  async updateCsvBook(existingBook, row) {
    try {
      const existingMetadata = JSON.parse(existingBook.metadata || '{}');
      
      const updateData = {
        title: row.title.trim(),
        authors: row.authors.trim(),
        platform: row.platform || existingBook.platform,
        platform_id: row.platform_id || existingBook.platform_id,
        url: row.url || existingBook.url,
        file_path: row.file_path || existingBook.file_path,
        description: row.description || existingBook.description,
        published_date: this.parseDate(row.published_date) || existingBook.published_date,
        purchase_date: this.parseDate(row.purchase_date) || existingBook.purchase_date,
        reading_progress: row.reading_progress ? parseInt(row.reading_progress) : existingBook.reading_progress,
        metadata: JSON.stringify({
          ...existingMetadata,
          isbn: row.isbn || existingMetadata.isbn,
          publisher: row.publisher || existingMetadata.publisher,
          language: row.language || existingMetadata.language,
          genre: row.genre || existingMetadata.genre,
          categories: row.categories ? row.categories.split(',').map(c => c.trim()) : existingMetadata.categories,
          rating: row.rating ? parseFloat(row.rating) : existingMetadata.rating,
          price: row.price || existingMetadata.price,
          lastUpdatedAt: new Date(),
          importSource: 'csv'
        })
      };

      await bookService.updateBook(existingBook.id, updateData);
    } catch (error) {
      throw new Error(`既存CSV書籍更新エラー: ${error.message}`);
    }
  }

  /**
   * CSVテンプレートを生成
   * @returns {string} CSVテンプレート文字列
   */
  generateCsvTemplate() {
    const headers = [
      'title', 'authors', 'platform', 'platform_id', 'url', 'file_path',
      'description', 'published_date', 'purchase_date', 'reading_progress',
      'isbn', 'publisher', 'language', 'genre', 'categories', 'rating', 'price'
    ];

    const sampleData = [
      'サンプル書籍1', '山田太郎,佐藤花子', 'kindle', 'B123456789', 
      'https://example.com/book1', '/path/to/book1.pdf', 
      'これはサンプル書籍の説明です', '2023-01-15', '2023-02-01', '45',
      '978-1234567890', 'サンプル出版社', '日本語', 'コンピュータ', 
      'プログラミング,技術書', '4.5', '¥2,800'
    ];

    return [headers.join(','), sampleData.join(',')].join('\n');
  }

  /**
   * URL形式の検証
   * @param {string} url - URL文字列
   * @returns {boolean} 有効性
   */
  isValidUrl(url) {
    try {
      new URL(url);
      return true;
    } catch {
      return false;
    }
  }

  /**
   * 日付形式の検証
   * @param {string} dateString - 日付文字列
   * @returns {boolean} 有効性
   */
  isValidDate(dateString) {
    if (!dateString) return false;
    const date = new Date(dateString);
    return !isNaN(date.getTime()) && /^\d{4}-\d{2}-\d{2}$/.test(dateString);
  }

  /**
   * 日付文字列を解析
   * @param {string} dateString - 日付文字列
   * @returns {string|null} 解析された日付
   */
  parseDate(dateString) {
    if (!dateString || !this.isValidDate(dateString)) {
      return null;
    }
    return dateString;
  }

  /**
   * インポート結果をリセット
   */
  resetImportResults() {
    this.importResults = {
      totalRows: 0,
      importedBooks: 0,
      skippedBooks: 0,
      errorBooks: 0,
      validationErrors: [],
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
      successRate: this.importResults.totalRows > 0 
        ? ((this.importResults.importedBooks / this.importResults.totalRows) * 100).toFixed(1)
        : 0
    };
  }
}

// シングルトンインスタンスをエクスポート
export const csvImportService = new CsvImportService();