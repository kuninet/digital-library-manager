import fs from 'fs/promises';
import path from 'path';
import { metadataService } from './metadataService.js';
import { bookService } from './bookService.js';

/**
 * ローカルファイルスキャンサービス
 * フォルダを再帰的にスキャンし、電子書籍ファイルを検出・処理
 */
export class FileScanService {
  
  constructor() {
    this.supportedExtensions = ['.pdf', '.epub'];
    this.scanResults = {
      totalFiles: 0,
      processedFiles: 0,
      skippedFiles: 0,
      errorFiles: 0,
      newBooks: 0,
      updatedBooks: 0,
      errors: []
    };
  }

  /**
   * フォルダを再帰的にスキャン
   * @param {string} folderPath - スキャン対象フォルダパス
   * @param {Object} options - スキャンオプション
   * @returns {Promise<Object>} スキャン結果
   */
  async scanFolder(folderPath, options = {}) {
    const {
      recursive = true,
      updateExisting = false,
      maxDepth = 10,
      onProgress = null
    } = options;

    // スキャン結果をリセット
    this.resetScanResults();

    try {
      // フォルダ存在チェック
      const folderStats = await fs.stat(folderPath);
      if (!folderStats.isDirectory()) {
        throw new Error('指定されたパスはフォルダではありません');
      }

      console.log(`📁 フォルダスキャン開始: ${folderPath}`);
      
      // ファイル一覧を取得
      const files = await this.getFilesRecursively(folderPath, recursive, maxDepth);
      this.scanResults.totalFiles = files.length;

      console.log(`📚 ${files.length}個のファイルを発見しました`);

      // 各ファイルを処理
      for (let i = 0; i < files.length; i++) {
        const filePath = files[i];
        
        try {
          await this.processFile(filePath, updateExisting);
          
          // 進捗コールバック
          if (onProgress) {
            onProgress({
              current: i + 1,
              total: files.length,
              currentFile: path.basename(filePath),
              ...this.scanResults
            });
          }
        } catch (error) {
          this.scanResults.errorFiles++;
          this.scanResults.errors.push({
            file: filePath,
            error: error.message
          });
          console.error(`❌ ファイル処理エラー (${filePath}):`, error.message);
        }
      }

      console.log('✅ フォルダスキャン完了');
      return this.scanResults;
    } catch (error) {
      console.error('❌ フォルダスキャンエラー:', error);
      throw new Error(`フォルダスキャンに失敗しました: ${error.message}`);
    }
  }

  /**
   * フォルダから再帰的にファイル一覧を取得
   * @param {string} dirPath - ディレクトリパス
   * @param {boolean} recursive - 再帰的スキャン
   * @param {number} maxDepth - 最大深度
   * @param {number} currentDepth - 現在の深度
   * @returns {Promise<Array>} ファイルパス配列
   */
  async getFilesRecursively(dirPath, recursive = true, maxDepth = 10, currentDepth = 0) {
    const files = [];
    
    if (currentDepth >= maxDepth) {
      console.warn(`⚠️ 最大深度に達しました: ${dirPath}`);
      return files;
    }

    try {
      const entries = await fs.readdir(dirPath, { withFileTypes: true });
      
      for (const entry of entries) {
        const fullPath = path.join(dirPath, entry.name);
        
        if (entry.isDirectory()) {
          // ディレクトリの場合、再帰的にスキャン
          if (recursive) {
            const subFiles = await this.getFilesRecursively(
              fullPath, 
              recursive, 
              maxDepth, 
              currentDepth + 1
            );
            files.push(...subFiles);
          }
        } else if (entry.isFile()) {
          // ファイルの場合、サポートされている拡張子かチェック
          if (this.isSupportedFile(fullPath)) {
            files.push(fullPath);
          }
        }
      }
    } catch (error) {
      console.warn(`⚠️ ディレクトリ読み取りエラー (${dirPath}):`, error.message);
    }

    return files;
  }

  /**
   * 個別ファイルを処理
   * @param {string} filePath - ファイルパス
   * @param {boolean} updateExisting - 既存ファイル更新フラグ
   */
  async processFile(filePath, updateExisting = false) {
    try {
      // ファイル存在チェック
      const fileStats = await fs.stat(filePath);
      
      // 既存書籍チェック
      const existingBook = await this.findExistingBook(filePath);
      
      if (existingBook) {
        // 既存書籍が見つかった場合
        if (updateExisting && this.shouldUpdateBook(existingBook, fileStats)) {
          await this.updateExistingBook(existingBook, filePath);
          this.scanResults.updatedBooks++;
          console.log(`🔄 更新: ${path.basename(filePath)}`);
        } else {
          this.scanResults.skippedFiles++;
          console.log(`⏭️ スキップ: ${path.basename(filePath)} (既存)`);
        }
      } else {
        // 新規書籍として追加
        await this.addNewBook(filePath);
        this.scanResults.newBooks++;
        console.log(`➕ 追加: ${path.basename(filePath)}`);
      }
      
      this.scanResults.processedFiles++;
    } catch (error) {
      throw new Error(`ファイル処理エラー: ${error.message}`);
    }
  }

  /**
   * 既存書籍を検索
   * @param {string} filePath - ファイルパス
   * @returns {Promise<Object|null>} 既存書籍データ
   */
  async findExistingBook(filePath) {
    try {
      // ファイルパスで検索
      const books = await bookService.getAllBooks();
      return books.find(book => book.file_path === filePath) || null;
    } catch (error) {
      console.warn('既存書籍検索エラー:', error.message);
      return null;
    }
  }

  /**
   * 書籍を更新すべきかチェック
   * @param {Object} existingBook - 既存書籍データ
   * @param {Object} fileStats - ファイル統計情報
   * @returns {boolean} 更新要否
   */
  shouldUpdateBook(existingBook, fileStats) {
    // ファイルの更新日時が書籍の更新日時より新しい場合に更新
    const bookUpdatedAt = new Date(existingBook.updated_at);
    const fileModifiedAt = fileStats.mtime;
    
    return fileModifiedAt > bookUpdatedAt;
  }

  /**
   * 新規書籍を追加
   * @param {string} filePath - ファイルパス
   */
  async addNewBook(filePath) {
    try {
      // メタデータを抽出
      const metadata = await metadataService.extractMetadata(filePath);
      
      // 書籍データを構築
      const bookData = {
        title: metadata.title || path.basename(filePath, path.extname(filePath)),
        authors: metadata.authors || '不明',
        platform: 'local',
        file_path: filePath,
        description: metadata.description || metadata.subject || null,
        published_date: metadata.publishedDate || metadata.creationDate || null,
        metadata: JSON.stringify({
          fileSize: metadata.fileSize,
          lastModified: metadata.lastModified,
          extractedAt: metadata.extractedAt,
          type: metadata.type,
          pageCount: metadata.pageCount,
          isbn: metadata.isbn,
          language: metadata.language,
          subjects: metadata.subjects
        })
      };

      // 書籍を作成
      const book = await bookService.createBook(bookData);
      
      // 書影がある場合は保存
      if (metadata.coverImage) {
        const coverUrls = await metadataService.saveCoverImage(metadata.coverImage, book.id);
        if (coverUrls) {
          await bookService.updateBook(book.id, {
            cover_small: coverUrls.small || null,
            cover_medium: coverUrls.medium || null,
            cover_large: coverUrls.large || null,
            cover_url: coverUrls.original || coverUrls.large || null
          });
        }
      }
      
    } catch (error) {
      throw new Error(`新規書籍追加エラー: ${error.message}`);
    }
  }

  /**
   * 既存書籍を更新
   * @param {Object} existingBook - 既存書籍データ
   * @param {string} filePath - ファイルパス
   */
  async updateExistingBook(existingBook, filePath) {
    try {
      // メタデータを再抽出
      const metadata = await metadataService.extractMetadata(filePath);
      
      // 更新データを構築
      const updateData = {
        title: metadata.title || existingBook.title,
        authors: metadata.authors || existingBook.authors,
        description: metadata.description || metadata.subject || existingBook.description,
        published_date: metadata.publishedDate || metadata.creationDate || existingBook.published_date,
        metadata: JSON.stringify({
          ...JSON.parse(existingBook.metadata || '{}'),
          fileSize: metadata.fileSize,
          lastModified: metadata.lastModified,
          extractedAt: metadata.extractedAt,
          type: metadata.type,
          pageCount: metadata.pageCount,
          isbn: metadata.isbn,
          language: metadata.language,
          subjects: metadata.subjects
        })
      };

      // 書籍を更新
      await bookService.updateBook(existingBook.id, updateData);
      
      // 書影がある場合は更新
      if (metadata.coverImage) {
        const coverUrls = await metadataService.saveCoverImage(metadata.coverImage, existingBook.id);
        if (coverUrls) {
          await bookService.updateBook(existingBook.id, {
            cover_small: coverUrls.small || null,
            cover_medium: coverUrls.medium || null,
            cover_large: coverUrls.large || null,
            cover_url: coverUrls.original || coverUrls.large || null
          });
        }
      }
      
    } catch (error) {
      throw new Error(`既存書籍更新エラー: ${error.message}`);
    }
  }

  /**
   * サポートされているファイルかチェック
   * @param {string} filePath - ファイルパス
   * @returns {boolean} サポート状況
   */
  isSupportedFile(filePath) {
    const extension = path.extname(filePath).toLowerCase();
    return this.supportedExtensions.includes(extension);
  }

  /**
   * スキャン結果をリセット
   */
  resetScanResults() {
    this.scanResults = {
      totalFiles: 0,
      processedFiles: 0,
      skippedFiles: 0,
      errorFiles: 0,
      newBooks: 0,
      updatedBooks: 0,
      errors: []
    };
  }

  /**
   * スキャン結果のサマリーを取得
   * @returns {Object} スキャン結果サマリー
   */
  getScanSummary() {
    return {
      ...this.scanResults,
      successRate: this.scanResults.totalFiles > 0 
        ? ((this.scanResults.processedFiles / this.scanResults.totalFiles) * 100).toFixed(1)
        : 0
    };
  }
}

// シングルトンインスタンスをエクスポート
export const fileScanService = new FileScanService();