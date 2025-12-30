import { amazonCoverService } from './amazonCoverService.js';
import { googleBooksService } from './googleBooksService.js';
import { metadataService } from './metadataService.js';
import sharp from 'sharp';
import fs from 'fs/promises';
import path from 'path';

/**
 * 書影管理サービス
 * 複数ソースからの書影取得、サイズ管理、デフォルト画像の提供
 */
export class CoverManagementService {
  
  constructor() {
    // 書影取得の優先順位
    this.coverSources = [
      {
        name: 'amazon',
        service: amazonCoverService,
        priority: 1,
        supportedIdentifiers: ['asin']
      },
      {
        name: 'google-books',
        service: googleBooksService,
        priority: 2,
        supportedIdentifiers: ['isbn', 'title-author']
      }
    ];
    
    // 書影サイズ設定
    this.imageSizes = {
      small: { width: 150, height: 200, quality: 80 },
      medium: { width: 300, height: 400, quality: 85 },
      large: { width: 600, height: 800, quality: 90 }
    };
    
    // デフォルト書影設定
    this.defaultCovers = {
      directory: 'uploads/covers/defaults',
      templates: {
        book: 'default-book.svg',
        ebook: 'default-ebook.svg',
        audiobook: 'default-audiobook.svg'
      }
    };
    
    // 書影保存設定
    this.storage = {
      directory: 'uploads/covers',
      maxFileSize: 5 * 1024 * 1024, // 5MB
      allowedFormats: ['jpeg', 'jpg', 'png', 'webp']
    };
    
    this.statistics = {
      totalRequests: 0,
      successfulRetrievals: 0,
      fallbackToDefault: 0,
      cacheHits: 0,
      sourceStats: {}
    };
  }

  /**
   * 書籍の書影を自動取得（階層的フォールバック）
   * @param {Object} bookData - 書籍データ
   * @param {Object} options - 取得オプション
   * @returns {Promise<Object|null>} 書影データ
   */
  async getCoverForBook(bookData, options = {}) {
    const {
      sizes = ['small', 'medium', 'large'],
      useCache = true,
      fallbackToDefault = true,
      forceRefresh = false
    } = options;

    try {
      this.statistics.totalRequests++;
      console.log(`🎨 書影自動取得開始: ${bookData.title}`);

      // 既存の書影チェック（強制更新でない場合）
      if (!forceRefresh) {
        const existingCover = await this.getExistingCover(bookData, sizes);
        if (existingCover) {
          console.log(`📁 既存書影を使用: ${bookData.title}`);
          return existingCover;
        }
      }

      // 階層的フォールバック戦略
      const coverData = await this.tryMultipleSources(bookData, sizes, useCache);
      
      if (coverData) {
        // 書影を保存
        const savedCover = await this.saveCoverForBook(bookData.id, coverData);
        this.statistics.successfulRetrievals++;
        console.log(`✅ 書影取得成功: ${bookData.title}`);
        return savedCover;
      }

      // デフォルト書影にフォールバック
      if (fallbackToDefault) {
        const defaultCover = await this.getDefaultCover(bookData, sizes);
        this.statistics.fallbackToDefault++;
        console.log(`🎭 デフォルト書影を使用: ${bookData.title}`);
        return defaultCover;
      }

      console.warn(`⚠️ 書影取得失敗: ${bookData.title}`);
      return null;
      
    } catch (error) {
      console.error(`❌ 書影取得エラー (${bookData.title}):`, error.message);
      
      // エラー時もデフォルト書影にフォールバック
      if (fallbackToDefault) {
        try {
          const defaultCover = await this.getDefaultCover(bookData, sizes);
          this.statistics.fallbackToDefault++;
          return defaultCover;
        } catch (defaultError) {
          console.error('デフォルト書影取得エラー:', defaultError.message);
        }
      }
      
      return null;
    }
  }

  /**
   * 複数ソースから書影を試行取得
   * @param {Object} bookData - 書籍データ
   * @param {Array} sizes - 取得サイズ
   * @param {boolean} useCache - キャッシュ使用フラグ
   * @returns {Promise<Object|null>} 書影データ
   */
  async tryMultipleSources(bookData, sizes, useCache) {
    // 利用可能な識別子を抽出
    const identifiers = this.extractIdentifiers(bookData);
    
    // 優先順位順にソースを試行
    for (const source of this.coverSources) {
      try {
        console.log(`🔍 ${source.name}で書影検索中...`);
        
        let coverData = null;
        
        // Amazon (ASIN)
        if (source.name === 'amazon' && identifiers.asin) {
          coverData = await source.service.getCoverByAsin(identifiers.asin, { sizes, useCache });
        }
        
        // Google Books (ISBN優先、次にタイトル・著者)
        else if (source.name === 'google-books') {
          if (identifiers.isbn) {
            coverData = await source.service.getCoverByIsbn(identifiers.isbn, { sizes, useCache });
          }
          
          if (!coverData && identifiers.title) {
            coverData = await source.service.getCoverByTitleAuthor(
              identifiers.title, 
              identifiers.authors, 
              { sizes, useCache }
            );
          }
        }
        
        if (coverData) {
          this.updateSourceStats(source.name, true);
          console.log(`✅ ${source.name}で書影取得成功`);
          return coverData;
        }
        
        this.updateSourceStats(source.name, false);
        
      } catch (error) {
        console.warn(`⚠️ ${source.name}での書影取得エラー:`, error.message);
        this.updateSourceStats(source.name, false);
        // 次のソースを試行
        continue;
      }
    }
    
    return null;
  }

  /**
   * 書籍データから識別子を抽出
   * @param {Object} bookData - 書籍データ
   * @returns {Object} 識別子オブジェクト
   */
  extractIdentifiers(bookData) {
    const identifiers = {
      title: bookData.title,
      authors: bookData.authors
    };

    // プラットフォーム別識別子
    if (bookData.platform === 'kindle' && bookData.platform_id) {
      identifiers.asin = bookData.platform_id;
    }

    // メタデータからISBNを抽出
    if (bookData.metadata) {
      try {
        const metadata = typeof bookData.metadata === 'string' 
          ? JSON.parse(bookData.metadata) 
          : bookData.metadata;
        
        if (metadata.isbn) {
          identifiers.isbn = metadata.isbn;
        }
      } catch (error) {
        console.warn('メタデータ解析エラー:', error.message);
      }
    }

    return identifiers;
  }

  /**
   * 既存の書影を取得
   * @param {Object} bookData - 書籍データ
   * @param {Array} sizes - 取得サイズ
   * @returns {Promise<Object|null>} 既存書影データ
   */
  async getExistingCover(bookData, sizes) {
    try {
      const coverDir = path.join(this.storage.directory, bookData.id.toString());
      
      // ディレクトリ存在チェック
      try {
        await fs.access(coverDir);
      } catch {
        return null;
      }

      const coverData = {
        bookId: bookData.id,
        sizes: {},
        urls: {},
        source: 'existing'
      };

      // 各サイズの画像ファイルをチェック
      for (const sizeName of sizes) {
        const imageFile = path.join(coverDir, `${sizeName}.jpg`);
        
        try {
          const imageBuffer = await fs.readFile(imageFile);
          const imageInfo = await sharp(imageBuffer).metadata();
          
          const publicUrl = `/uploads/covers/${bookData.id}/${sizeName}.jpg`;
          
          coverData.sizes[sizeName] = {
            buffer: imageBuffer,
            width: imageInfo.width,
            height: imageInfo.height,
            format: imageInfo.format,
            fileSize: imageBuffer.length,
            filePath: imageFile,
            url: publicUrl
          };
          
          coverData.urls[sizeName] = publicUrl;
        } catch {
          // このサイズの画像がない場合はスキップ
          continue;
        }
      }

      return Object.keys(coverData.sizes).length > 0 ? coverData : null;
      
    } catch (error) {
      console.warn('既存書影取得エラー:', error.message);
      return null;
    }
  }

  /**
   * デフォルト書影を取得
   * @param {Object} bookData - 書籍データ
   * @param {Array} sizes - 取得サイズ
   * @returns {Promise<Object>} デフォルト書影データ
   */
  async getDefaultCover(bookData, sizes) {
    try {
      // 書籍タイプに応じたデフォルト書影を選択
      const coverType = this.determineDefaultCoverType(bookData);
      const defaultCover = await this.generateDefaultCover(coverType, bookData, sizes);
      
      return defaultCover;
      
    } catch (error) {
      throw new Error(`デフォルト書影生成エラー: ${error.message}`);
    }
  }

  /**
   * デフォルト書影タイプを決定
   * @param {Object} bookData - 書籍データ
   * @returns {string} 書影タイプ
   */
  determineDefaultCoverType(bookData) {
    if (bookData.platform === 'kindle' || bookData.platform === 'apple-books') {
      return 'ebook';
    }
    
    if (bookData.file_path && bookData.file_path.includes('audio')) {
      return 'audiobook';
    }
    
    return 'book';
  }

  /**
   * デフォルト書影を生成
   * @param {string} coverType - 書影タイプ
   * @param {Object} bookData - 書籍データ
   * @param {Array} sizes - 生成サイズ
   * @returns {Promise<Object>} 生成された書影データ
   */
  async generateDefaultCover(coverType, bookData, sizes) {
    const coverData = {
      bookId: bookData.id,
      sizes: {},
      source: 'default',
      type: coverType
    };

    // 各サイズのデフォルト書影を生成
    for (const sizeName of sizes) {
      const targetSize = this.imageSizes[sizeName];
      
      // シンプルなデフォルト書影を生成
      const coverBuffer = await this.createDefaultCoverImage(
        bookData.title,
        bookData.authors,
        targetSize,
        coverType
      );

      coverData.sizes[sizeName] = {
        buffer: coverBuffer,
        width: targetSize.width,
        height: targetSize.height,
        format: 'jpeg',
        fileSize: coverBuffer.length
      };
    }

    return coverData;
  }

  /**
   * デフォルト書影画像を作成
   * @param {string} title - 書籍タイトル
   * @param {string} authors - 著者名
   * @param {Object} size - 画像サイズ
   * @param {string} type - 書影タイプ
   * @returns {Promise<Buffer>} 画像バッファ
   */
  async createDefaultCoverImage(title, authors, size, type) {
    try {
      // 背景色をタイプに応じて設定
      const colors = {
        book: '#4A90E2',
        ebook: '#7B68EE',
        audiobook: '#FF6B6B'
      };
      
      const backgroundColor = colors[type] || colors.book;
      
      // SVGテンプレートを生成
      const svg = `
        <svg width="${size.width}" height="${size.height}" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <linearGradient id="grad" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" style="stop-color:${backgroundColor};stop-opacity:1" />
              <stop offset="100%" style="stop-color:${this.darkenColor(backgroundColor, 20)};stop-opacity:1" />
            </linearGradient>
          </defs>
          <rect width="100%" height="100%" fill="url(#grad)" />
          <rect x="10" y="10" width="${size.width - 20}" height="${size.height - 20}" 
                fill="none" stroke="white" stroke-width="2" opacity="0.3" />
          
          <!-- タイトル -->
          <text x="${size.width / 2}" y="${size.height * 0.3}" 
                text-anchor="middle" fill="white" font-family="Arial, sans-serif" 
                font-size="${Math.max(12, size.width / 15)}" font-weight="bold">
            ${this.truncateText(title, 20)}
          </text>
          
          <!-- 著者 -->
          <text x="${size.width / 2}" y="${size.height * 0.4}" 
                text-anchor="middle" fill="white" font-family="Arial, sans-serif" 
                font-size="${Math.max(10, size.width / 20)}" opacity="0.8">
            ${this.truncateText(authors, 25)}
          </text>
          
          <!-- アイコン -->
          <circle cx="${size.width / 2}" cy="${size.height * 0.65}" r="${size.width / 8}" 
                  fill="white" opacity="0.2" />
          <text x="${size.width / 2}" y="${size.height * 0.7}" 
                text-anchor="middle" fill="white" font-family="Arial, sans-serif" 
                font-size="${size.width / 6}" opacity="0.6">
            📚
          </text>
        </svg>
      `;

      // SVGをJPEGに変換
      const buffer = await sharp(Buffer.from(svg))
        .jpeg({ quality: size.quality || 85 })
        .toBuffer();

      return buffer;
      
    } catch (error) {
      throw new Error(`デフォルト書影作成エラー: ${error.message}`);
    }
  }

  /**
   * 書影を書籍用に保存
   * @param {number} bookId - 書籍ID
   * @param {Object} coverData - 書影データ
   * @returns {Promise<Object>} 保存された書影情報
   */
  async saveCoverForBook(bookId, coverData) {
    try {
      const coverDir = path.join(this.storage.directory, bookId.toString());
      await fs.mkdir(coverDir, { recursive: true });

      const savedCover = {
        bookId,
        urls: {},
        sizes: {},
        source: coverData.source || 'unknown',
        savedAt: new Date()
      };

      // 各サイズの画像を保存
      for (const [sizeName, sizeData] of Object.entries(coverData.sizes)) {
        const fileName = `${sizeName}.jpg`;
        const filePath = path.join(coverDir, fileName);
        
        await fs.writeFile(filePath, sizeData.buffer);
        
        const publicUrl = `/uploads/covers/${bookId}/${fileName}`;
        
        savedCover.urls[sizeName] = publicUrl;
        savedCover.sizes[sizeName] = {
          width: sizeData.width,
          height: sizeData.height,
          format: sizeData.format,
          fileSize: sizeData.fileSize,
          filePath,
          url: publicUrl
        };
      }

      console.log(`💾 書影保存完了: ${bookId}`);
      return savedCover;
      
    } catch (error) {
      throw new Error(`書影保存エラー: ${error.message}`);
    }
  }

  /**
   * テキストを切り詰め
   * @param {string} text - テキスト
   * @param {number} maxLength - 最大長
   * @returns {string} 切り詰められたテキスト
   */
  truncateText(text, maxLength) {
    if (!text) return '';
    if (text.length <= maxLength) return text;
    return text.substring(0, maxLength - 3) + '...';
  }

  /**
   * 色を暗くする
   * @param {string} color - 16進数カラーコード
   * @param {number} percent - 暗くする割合
   * @returns {string} 暗くされた色
   */
  darkenColor(color, percent) {
    const num = parseInt(color.replace('#', ''), 16);
    const amt = Math.round(2.55 * percent);
    const R = (num >> 16) - amt;
    const G = (num >> 8 & 0x00FF) - amt;
    const B = (num & 0x0000FF) - amt;
    return '#' + (0x1000000 + (R < 255 ? R < 1 ? 0 : R : 255) * 0x10000 +
      (G < 255 ? G < 1 ? 0 : G : 255) * 0x100 +
      (B < 255 ? B < 1 ? 0 : B : 255)).toString(16).slice(1);
  }

  /**
   * ソース統計を更新
   * @param {string} sourceName - ソース名
   * @param {boolean} success - 成功フラグ
   */
  updateSourceStats(sourceName, success) {
    if (!this.statistics.sourceStats[sourceName]) {
      this.statistics.sourceStats[sourceName] = {
        attempts: 0,
        successes: 0,
        failures: 0
      };
    }

    this.statistics.sourceStats[sourceName].attempts++;
    if (success) {
      this.statistics.sourceStats[sourceName].successes++;
    } else {
      this.statistics.sourceStats[sourceName].failures++;
    }
  }

  /**
   * 統計情報を取得
   * @returns {Object} 統計情報
   */
  getStatistics() {
    const stats = { ...this.statistics };
    
    // 各ソースの成功率を計算
    Object.keys(stats.sourceStats).forEach(sourceName => {
      const sourceStats = stats.sourceStats[sourceName];
      sourceStats.successRate = sourceStats.attempts > 0 
        ? ((sourceStats.successes / sourceStats.attempts) * 100).toFixed(1)
        : 0;
    });

    // 全体の成功率
    stats.overallSuccessRate = stats.totalRequests > 0 
      ? ((stats.successfulRetrievals / stats.totalRequests) * 100).toFixed(1)
      : 0;

    return stats;
  }

  /**
   * 書影キャッシュをクリア
   */
  async clearAllCaches() {
    try {
      await amazonCoverService.clearCache();
      await googleBooksService.clearCache();
      console.log('📁 全ての書影キャッシュをクリアしました');
    } catch (error) {
      console.warn('キャッシュクリアエラー:', error.message);
    }
  }
}

// シングルトンインスタンスをエクスポート
export const coverManagementService = new CoverManagementService();