import axios from 'axios';
import sharp from 'sharp';
import fs from 'fs/promises';
import path from 'path';
import { retryQueue } from './retryQueueService.js';
import { logger } from './loggerService.js';

/**
 * Google Books API書影取得サービス
 * ISBNとタイトル・著者による書影検索とフォールバック機能
 */
export class GoogleBooksService {
  
  constructor() {
    // Google Books API設定
    this.config = {
      apiKey: process.env.GOOGLE_BOOKS_API_KEY || '',
      baseUrl: 'https://www.googleapis.com/books/v1',
      maxResults: 10,
      timeout: 10000
    };
    
    // レート制限設定（Google Books APIは比較的緩い）
    this.rateLimiter = {
      requestsPerSecond: 10,
      lastRequestTime: 0
    };
    
    // キャッシュ設定
    this.cache = {
      directory: 'uploads/covers/google-cache',
      maxAge: 7 * 24 * 60 * 60 * 1000, // 7日間
      enabled: true
    };
    
    // 書影サイズ設定
    this.imageSizes = {
      small: { width: 150, height: 200 },
      medium: { width: 300, height: 400 },
      large: { width: 600, height: 800 }
    };
    
    this.statistics = {
      totalRequests: 0,
      successfulRequests: 0,
      cachedRequests: 0,
      failedRequests: 0,
      isbnSearches: 0,
      titleAuthorSearches: 0
    };
  }

  /**
   * ISBNから書影を取得
   * @param {string} isbn - ISBN番号
   * @param {Object} options - 取得オプション
   * @returns {Promise<Object|null>} 書影データ
   */
  async getCoverByIsbn(isbn, options = {}) {
    const {
      sizes = ['small', 'medium', 'large'],
      useCache = true
    } = options;

    try {
      console.log(`📚 Google Books ISBN検索開始: ${isbn}`);
      
      // ISBN形式の正規化
      const normalizedIsbn = this.normalizeIsbn(isbn);
      if (!normalizedIsbn) {
        throw new Error('無効なISBN形式です');
      }

      // キャッシュチェック
      if (useCache) {
        const cachedCover = await this.getCachedCover(`isbn:${normalizedIsbn}`);
        if (cachedCover) {
          this.statistics.cachedRequests++;
          console.log(`💾 キャッシュから書影取得: ${normalizedIsbn}`);
          return cachedCover;
        }
      }

      // レート制限チェック
      await this.enforceRateLimit();

      // Google Books APIでISBN検索
      const searchQuery = `isbn:${normalizedIsbn}`;
      const bookData = await this.searchBooks(searchQuery);
      
      this.statistics.isbnSearches++;
      
      if (!bookData) {
        console.warn(`⚠️ Google Books ISBN検索結果なし: ${normalizedIsbn}`);
        this.statistics.failedRequests++;
        return null;
      }

      // 書影を処理
      const coverData = await this.processCoverFromBookData(bookData, sizes);
      
      // キャッシュに保存
      if (useCache && coverData) {
        await this.cacheCover(`isbn:${normalizedIsbn}`, coverData);
      }

      this.statistics.successfulRequests++;
      console.log(`✅ Google Books ISBN検索完了: ${normalizedIsbn}`);
      return coverData;
      
    } catch (error) {
      this.statistics.failedRequests++;
      console.error(`❌ Google Books ISBN検索エラー (${isbn}):`, error.message);
      throw new Error(`Google Books ISBN検索エラー: ${error.message}`);
    }
  }

  /**
   * タイトルと著者から書影を取得
   * @param {string} title - 書籍タイトル
   * @param {string} author - 著者名
   * @param {Object} options - 取得オプション
   * @returns {Promise<Object|null>} 書影データ
   */
  async getCoverByTitleAuthor(title, author, options = {}) {
    const {
      sizes = ['small', 'medium', 'large'],
      useCache = true,
      exactMatch = false
    } = options;

    try {
      console.log(`📚 Google Books タイトル・著者検索開始: "${title}" by ${author}`);
      
      if (!title || title.trim().length === 0) {
        throw new Error('タイトルは必須です');
      }

      const cacheKey = `title-author:${title}:${author}`;
      
      // キャッシュチェック
      if (useCache) {
        const cachedCover = await this.getCachedCover(cacheKey);
        if (cachedCover) {
          this.statistics.cachedRequests++;
          console.log(`💾 キャッシュから書影取得: ${title}`);
          return cachedCover;
        }
      }

      // レート制限チェック
      await this.enforceRateLimit();

      // 検索クエリを構築
      let searchQuery = `intitle:"${title}"`;
      if (author && author.trim().length > 0) {
        searchQuery += ` inauthor:"${author}"`;
      }

      const bookData = await this.searchBooks(searchQuery, exactMatch);
      
      this.statistics.titleAuthorSearches++;
      
      if (!bookData) {
        console.warn(`⚠️ Google Books タイトル・著者検索結果なし: ${title}`);
        this.statistics.failedRequests++;
        return null;
      }

      // 書影を処理
      const coverData = await this.processCoverFromBookData(bookData, sizes);
      
      // キャッシュに保存
      if (useCache && coverData) {
        await this.cacheCover(cacheKey, coverData);
      }

      this.statistics.successfulRequests++;
      console.log(`✅ Google Books タイトル・著者検索完了: ${title}`);
      return coverData;
      
    } catch (error) {
      this.statistics.failedRequests++;
      console.error(`❌ Google Books タイトル・著者検索エラー (${title}):`, error.message);
      throw new Error(`Google Books タイトル・著者検索エラー: ${error.message}`);
    }
  }

  /**
   * Google Books APIで書籍を検索
   * @param {string} query - 検索クエリ
   * @param {boolean} exactMatch - 完全一致検索
   * @returns {Promise<Object|null>} 書籍データ
   */
  async searchBooks(query, exactMatch = false) {
    try {
      this.statistics.totalRequests++;
      
      const params = {
        q: query,
        maxResults: exactMatch ? 1 : this.config.maxResults,
        printType: 'books',
        projection: 'lite'
      };

      if (this.config.apiKey) {
        params.key = this.config.apiKey;
      }

      const startTime = Date.now();
      const response = await axios.get(`${this.config.baseUrl}/volumes`, {
        params,
        timeout: this.config.timeout,
        headers: {
          'User-Agent': 'DigitalLibrary/1.0'
        }
      });

      const duration = Date.now() - startTime;
      await logger.logExternalApiCall('google-books', '/volumes', response.status, duration, {
        query,
        resultCount: response.data.totalItems
      });

      if (response.data.totalItems === 0) {
        return null;
      }

      // 最も関連性の高い結果を選択
      const bestMatch = this.selectBestMatch(response.data.items, query);
      return bestMatch;
      
    } catch (error) {
      const duration = Date.now() - (error.config?.startTime || Date.now());
      
      if (error.response?.status === 429) {
        await logger.warn('Google Books API レート制限に達しました', {
          query,
          retryAfter: error.response.headers['retry-after']
        });
        
        // 再試行キューに追加
        await retryQueue.retryWithBackoff(
          'google-books',
          () => this.searchBooks(query, exactMatch),
          { query, exactMatch },
          error
        );
        
        throw new Error('Google Books API レート制限に達しました');
      }
      
      await logger.logExternalApiCall(
        'google-books', 
        '/volumes', 
        error.response?.status || 0, 
        duration,
        { query, error: error.message }
      );
      
      throw new Error(`Google Books API呼び出しエラー: ${error.message}`);
    }
  }

  /**
   * 最適な検索結果を選択
   * @param {Array} items - 検索結果
   * @param {string} query - 検索クエリ
   * @returns {Object|null} 最適な書籍データ
   */
  selectBestMatch(items, query) {
    if (!items || items.length === 0) return null;

    // 書影がある結果を優先
    const itemsWithImages = items.filter(item => 
      item.volumeInfo?.imageLinks?.thumbnail ||
      item.volumeInfo?.imageLinks?.smallThumbnail
    );

    if (itemsWithImages.length > 0) {
      return itemsWithImages[0];
    }

    // 書影がない場合は最初の結果を返す
    return items[0];
  }

  /**
   * 書籍データから書影を処理
   * @param {Object} bookData - Google Books書籍データ
   * @param {Array} sizes - 取得サイズ
   * @returns {Promise<Object|null>} 処理済み書影データ
   */
  async processCoverFromBookData(bookData, sizes) {
    try {
      const imageLinks = bookData.volumeInfo?.imageLinks;
      if (!imageLinks) {
        return null;
      }

      // 利用可能な画像URLを取得
      const availableImages = {
        thumbnail: imageLinks.thumbnail,
        smallThumbnail: imageLinks.smallThumbnail,
        small: imageLinks.small,
        medium: imageLinks.medium,
        large: imageLinks.large,
        extraLarge: imageLinks.extraLarge
      };

      // HTTPSに変換
      Object.keys(availableImages).forEach(key => {
        if (availableImages[key]) {
          availableImages[key] = availableImages[key].replace('http://', 'https://');
        }
      });

      // 最高品質の画像を選択
      const bestImageUrl = availableImages.extraLarge || 
                          availableImages.large || 
                          availableImages.medium || 
                          availableImages.thumbnail || 
                          availableImages.smallThumbnail;

      if (!bestImageUrl) {
        return null;
      }

      // 画像をダウンロードして処理
      const coverData = await this.downloadAndProcessCover(bestImageUrl, sizes);
      
      if (coverData) {
        coverData.bookInfo = {
          title: bookData.volumeInfo?.title,
          authors: bookData.volumeInfo?.authors,
          publishedDate: bookData.volumeInfo?.publishedDate,
          isbn: this.extractIsbn(bookData.volumeInfo?.industryIdentifiers),
          googleBooksId: bookData.id
        };
      }

      return coverData;
      
    } catch (error) {
      throw new Error(`書影処理エラー: ${error.message}`);
    }
  }

  /**
   * 書影をダウンロードして処理
   * @param {string} imageUrl - 画像URL
   * @param {Array} sizes - 取得サイズ
   * @returns {Promise<Object|null>} 処理済み書影データ
   */
  async downloadAndProcessCover(imageUrl, sizes) {
    try {
      console.log(`📥 Google Books書影ダウンロード中: ${imageUrl}`);
      
      const response = await axios.get(imageUrl, {
        responseType: 'arraybuffer',
        timeout: this.config.timeout,
        headers: {
          'User-Agent': 'DigitalLibrary/1.0'
        }
      });

      if (response.status !== 200 || response.data.length === 0) {
        throw new Error('画像ダウンロードに失敗しました');
      }

      const originalBuffer = Buffer.from(response.data);
      
      // 画像情報を取得
      const imageInfo = await sharp(originalBuffer).metadata();
      if (!imageInfo.width || !imageInfo.height) {
        throw new Error('無効な画像データです');
      }

      const coverData = {
        sizes: {},
        originalUrl: imageUrl,
        downloadedAt: new Date(),
        originalSize: {
          width: imageInfo.width,
          height: imageInfo.height,
          format: imageInfo.format
        }
      };

      // 各サイズを生成
      for (const sizeName of sizes) {
        if (this.imageSizes[sizeName]) {
          const targetSize = this.imageSizes[sizeName];
          
          const processedBuffer = await sharp(originalBuffer)
            .resize(targetSize.width, targetSize.height, {
              fit: 'inside',
              withoutEnlargement: true
            })
            .jpeg({ quality: 85 })
            .toBuffer();

          coverData.sizes[sizeName] = {
            buffer: processedBuffer,
            width: targetSize.width,
            height: targetSize.height,
            format: 'jpeg',
            fileSize: processedBuffer.length
          };
        }
      }

      console.log(`✅ Google Books書影処理完了: ${imageInfo.width}x${imageInfo.height}`);
      return coverData;
      
    } catch (error) {
      throw new Error(`書影ダウンロードエラー: ${error.message}`);
    }
  }

  /**
   * ISBN番号を正規化
   * @param {string} isbn - ISBN番号
   * @returns {string|null} 正規化されたISBN
   */
  normalizeIsbn(isbn) {
    if (!isbn) return null;
    
    // ハイフンとスペースを除去
    const cleaned = isbn.replace(/[-\s]/g, '');
    
    // ISBN-10またはISBN-13の形式チェック
    if (/^\d{10}$/.test(cleaned) || /^\d{13}$/.test(cleaned)) {
      return cleaned;
    }
    
    return null;
  }

  /**
   * 書籍データからISBNを抽出
   * @param {Array} identifiers - 識別子配列
   * @returns {string|null} ISBN
   */
  extractIsbn(identifiers) {
    if (!identifiers || !Array.isArray(identifiers)) return null;
    
    for (const identifier of identifiers) {
      if (identifier.type === 'ISBN_13' || identifier.type === 'ISBN_10') {
        return identifier.identifier;
      }
    }
    
    return null;
  }

  /**
   * レート制限を適用
   */
  async enforceRateLimit() {
    const now = Date.now();
    const timeSinceLastRequest = now - this.rateLimiter.lastRequestTime;
    const minInterval = 1000 / this.rateLimiter.requestsPerSecond;

    if (timeSinceLastRequest < minInterval) {
      const waitTime = minInterval - timeSinceLastRequest;
      await new Promise(resolve => setTimeout(resolve, waitTime));
    }

    this.rateLimiter.lastRequestTime = Date.now();
  }

  /**
   * キャッシュから書影を取得
   * @param {string} cacheKey - キャッシュキー
   * @returns {Promise<Object|null>} キャッシュされた書影データ
   */
  async getCachedCover(cacheKey) {
    if (!this.cache.enabled) return null;

    try {
      const cacheDir = this.cache.directory;
      const safeCacheKey = cacheKey.replace(/[^a-zA-Z0-9-_:]/g, '_');
      const cacheFile = path.join(cacheDir, `${safeCacheKey}.json`);
      
      const stats = await fs.stat(cacheFile);
      const age = Date.now() - stats.mtime.getTime();
      
      if (age > this.cache.maxAge) {
        await fs.unlink(cacheFile);
        return null;
      }

      const cacheData = JSON.parse(await fs.readFile(cacheFile, 'utf8'));
      
      // 画像ファイルの存在確認
      for (const [sizeName, sizeData] of Object.entries(cacheData.sizes)) {
        const imageFile = path.join(cacheDir, `${safeCacheKey}-${sizeName}.jpg`);
        try {
          const imageBuffer = await fs.readFile(imageFile);
          cacheData.sizes[sizeName].buffer = imageBuffer;
        } catch {
          return null;
        }
      }

      return cacheData;
    } catch {
      return null;
    }
  }

  /**
   * 書影をキャッシュに保存
   * @param {string} cacheKey - キャッシュキー
   * @param {Object} coverData - 書影データ
   */
  async cacheCover(cacheKey, coverData) {
    if (!this.cache.enabled) return;

    try {
      const cacheDir = this.cache.directory;
      await fs.mkdir(cacheDir, { recursive: true });

      const safeCacheKey = cacheKey.replace(/[^a-zA-Z0-9-_:]/g, '_');
      
      // 画像ファイルを保存
      const cacheInfo = {
        ...coverData,
        sizes: {},
        cachedAt: new Date()
      };

      for (const [sizeName, sizeData] of Object.entries(coverData.sizes)) {
        const imageFile = path.join(cacheDir, `${safeCacheKey}-${sizeName}.jpg`);
        await fs.writeFile(imageFile, sizeData.buffer);
        
        cacheInfo.sizes[sizeName] = {
          ...sizeData,
          buffer: undefined,
          cacheFile: imageFile
        };
      }

      // メタデータを保存
      const cacheFile = path.join(cacheDir, `${safeCacheKey}.json`);
      await fs.writeFile(cacheFile, JSON.stringify(cacheInfo, null, 2));
      
      console.log(`💾 Google Books書影キャッシュ保存: ${cacheKey}`);
    } catch (error) {
      console.warn('Google Books書影キャッシュ保存エラー:', error.message);
    }
  }

  /**
   * 統計情報を取得
   * @returns {Object} 統計情報
   */
  getStatistics() {
    return {
      ...this.statistics,
      cacheHitRate: this.statistics.totalRequests > 0 
        ? ((this.statistics.cachedRequests / this.statistics.totalRequests) * 100).toFixed(1)
        : 0,
      successRate: this.statistics.totalRequests > 0 
        ? ((this.statistics.successfulRequests / this.statistics.totalRequests) * 100).toFixed(1)
        : 0
    };
  }

  /**
   * キャッシュをクリア
   */
  async clearCache() {
    try {
      const cacheDir = this.cache.directory;
      const files = await fs.readdir(cacheDir);
      
      for (const file of files) {
        await fs.unlink(path.join(cacheDir, file));
      }
      
      console.log('📁 Google Books書影キャッシュをクリアしました');
    } catch (error) {
      console.warn('キャッシュクリアエラー:', error.message);
    }
  }
}

// シングルトンインスタンスをエクスポート
export const googleBooksService = new GoogleBooksService();