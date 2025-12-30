import axios from 'axios';
import crypto from 'crypto';
import sharp from 'sharp';
import fs from 'fs/promises';
import path from 'path';
import { retryQueue } from './retryQueueService.js';
import { logger } from './loggerService.js';

/**
 * Amazon Product Advertising API書影取得サービス
 * ASINによる書影の自動取得とキャッシュ機能
 */
export class AmazonCoverService {
  
  constructor() {
    // Amazon Product Advertising API設定
    this.config = {
      accessKey: process.env.AMAZON_ACCESS_KEY || '',
      secretKey: process.env.AMAZON_SECRET_KEY || '',
      associateTag: process.env.AMAZON_ASSOCIATE_TAG || '',
      region: process.env.AMAZON_REGION || 'us-east-1',
      host: process.env.AMAZON_HOST || 'webservices.amazon.com',
      endpoint: '/onca/xml'
    };
    
    // レート制限設定
    this.rateLimiter = {
      requestsPerSecond: 1, // Amazon APIの制限に合わせて調整
      lastRequestTime: 0,
      requestQueue: []
    };
    
    // キャッシュ設定
    this.cache = {
      directory: 'uploads/covers/cache',
      maxAge: 7 * 24 * 60 * 60 * 1000, // 7日間
      enabled: true
    };
    
    // 書影サイズ設定
    this.imageSizes = {
      small: { width: 150, height: 200, suffix: 'SL160' },
      medium: { width: 300, height: 400, suffix: 'SL300' },
      large: { width: 600, height: 800, suffix: 'SL500' }
    };
    
    this.statistics = {
      totalRequests: 0,
      successfulRequests: 0,
      cachedRequests: 0,
      failedRequests: 0,
      rateLimitedRequests: 0
    };
  }

  /**
   * ASINから書影を取得
   * @param {string} asin - Amazon ASIN
   * @param {Object} options - 取得オプション
   * @returns {Promise<Object|null>} 書影データ
   */
  async getCoverByAsin(asin, options = {}) {
    const {
      sizes = ['small', 'medium', 'large'],
      useCache = true,
      timeout = 10000,
      useRetryQueue = true
    } = options;

    try {
      await logger.info(`Amazon書影取得開始: ${asin}`);
      
      // ASIN形式の検証
      if (!this.isValidAsin(asin)) {
        throw new Error('無効なASIN形式です');
      }

      // キャッシュチェック
      if (useCache) {
        const cachedCover = await this.getCachedCover(asin);
        if (cachedCover) {
          this.statistics.cachedRequests++;
          await logger.info(`キャッシュから書影取得: ${asin}`);
          return cachedCover;
        }
      }

      // レート制限チェック
      await this.enforceRateLimit();

      // Amazon APIから書影URL取得
      const coverUrls = await this.fetchCoverUrlsFromAmazon(asin, sizes, timeout);
      
      if (!coverUrls || Object.keys(coverUrls).length === 0) {
        await logger.warn(`Amazon書影が見つかりません: ${asin}`);
        this.statistics.failedRequests++;
        return null;
      }

      // 書影をダウンロードして処理
      const coverData = await this.downloadAndProcessCovers(asin, coverUrls);
      
      // キャッシュに保存
      if (useCache && coverData) {
        await this.cacheCover(asin, coverData);
      }

      this.statistics.successfulRequests++;
      await logger.info(`Amazon書影取得完了: ${asin}`);
      return coverData;
      
    } catch (error) {
      this.statistics.failedRequests++;
      await logger.error(`Amazon書影取得エラー (${asin}):`, {
        error: error.message,
        asin
      });
      
      if (error.message.includes('rate limit') || error.message.includes('429')) {
        this.statistics.rateLimitedRequests++;
        
        // 再試行キューに追加
        if (useRetryQueue) {
          await logger.info(`Amazon書影取得を再試行キューに追加: ${asin}`);
          await retryQueue.retryWithBackoff(
            'amazon',
            () => this.getCoverByAsin(asin, { ...options, useRetryQueue: false }),
            { asin, options },
            error
          );
        }
      }
      
      throw new Error(`Amazon書影取得エラー: ${error.message}`);
    }
  }

  /**
   * Amazon APIから書影URLを取得
   * 注意: 実際のProduct Advertising APIは複雑な認証が必要
   * この実装はデモンストレーション用のプレースホルダーです
   * @param {string} asin - Amazon ASIN
   * @param {Array} sizes - 取得サイズ
   * @param {number} timeout - タイムアウト
   * @returns {Promise<Object>} 書影URL
   */
  async fetchCoverUrlsFromAmazon(asin, sizes, timeout) {
    try {
      this.statistics.totalRequests++;
      
      // 実際のAmazon Product Advertising APIは認証が必要
      // この実装はデモンストレーション用です
      console.warn('⚠️ Amazon Product Advertising API統合は未実装です');
      
      // Amazon商品画像の一般的なURL形式を使用（公開画像のみ）
      const baseImageUrl = `https://images-na.ssl-images-amazon.com/images/P/${asin}.01`;
      const coverUrls = {};
      
      for (const size of sizes) {
        if (this.imageSizes[size]) {
          const suffix = this.imageSizes[size].suffix;
          coverUrls[size] = `${baseImageUrl}.${suffix}.jpg`;
        }
      }
      
      // 実際の実装では、Product Advertising APIを使用
      // const response = await this.makeSignedRequest(asin, timeout);
      // return this.parseAmazonResponse(response);
      
      return coverUrls;
    } catch (error) {
      throw new Error(`Amazon API呼び出しエラー: ${error.message}`);
    }
  }

  /**
   * 書影をダウンロードして処理
   * @param {string} asin - Amazon ASIN
   * @param {Object} coverUrls - 書影URL
   * @returns {Promise<Object>} 処理済み書影データ
   */
  async downloadAndProcessCovers(asin, coverUrls) {
    const coverData = {
      asin,
      sizes: {},
      downloadedAt: new Date()
    };

    for (const [sizeName, url] of Object.entries(coverUrls)) {
      try {
        console.log(`📥 書影ダウンロード中 (${sizeName}): ${url}`);
        
        const response = await axios.get(url, {
          responseType: 'arraybuffer',
          timeout: 10000,
          headers: {
            'User-Agent': 'Mozilla/5.0 (compatible; DigitalLibrary/1.0)'
          }
        });

        if (response.status === 200 && response.data.length > 0) {
          const imageBuffer = Buffer.from(response.data);
          
          // 画像形式の検証
          const imageInfo = await sharp(imageBuffer).metadata();
          if (!imageInfo.width || !imageInfo.height) {
            throw new Error('無効な画像データです');
          }

          // 指定サイズにリサイズ
          const targetSize = this.imageSizes[sizeName];
          const processedBuffer = await sharp(imageBuffer)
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
            originalUrl: url,
            fileSize: processedBuffer.length
          };

          console.log(`✅ 書影処理完了 (${sizeName}): ${imageInfo.width}x${imageInfo.height} -> ${targetSize.width}x${targetSize.height}`);
        }
      } catch (error) {
        console.warn(`⚠️ 書影ダウンロードエラー (${sizeName}):`, error.message);
        // 一部のサイズが失敗しても継続
      }
    }

    return Object.keys(coverData.sizes).length > 0 ? coverData : null;
  }

  /**
   * Amazon Product Advertising API用の署名付きリクエストを作成
   * @param {string} asin - Amazon ASIN
   * @param {number} timeout - タイムアウト
   * @returns {Promise<Object>} APIレスポンス
   */
  async makeSignedRequest(asin, timeout) {
    try {
      // 実際のProduct Advertising APIの実装例
      const timestamp = new Date().toISOString();
      const params = {
        'Service': 'AWSECommerceService',
        'Operation': 'ItemLookup',
        'AWSAccessKeyId': this.config.accessKey,
        'AssociateTag': this.config.associateTag,
        'ItemId': asin,
        'ResponseGroup': 'Images',
        'Timestamp': timestamp,
        'Version': '2013-08-01'
      };

      // パラメータをソート
      const sortedParams = Object.keys(params)
        .sort()
        .map(key => `${encodeURIComponent(key)}=${encodeURIComponent(params[key])}`)
        .join('&');

      // 署名文字列を作成
      const stringToSign = `GET\n${this.config.host}\n${this.config.endpoint}\n${sortedParams}`;
      
      // HMAC-SHA256署名を生成
      const signature = crypto
        .createHmac('sha256', this.config.secretKey)
        .update(stringToSign)
        .digest('base64');

      // 最終的なリクエストURL
      const requestUrl = `https://${this.config.host}${this.config.endpoint}?${sortedParams}&Signature=${encodeURIComponent(signature)}`;

      const response = await axios.get(requestUrl, { timeout });
      return response.data;
    } catch (error) {
      throw new Error(`署名付きリクエストエラー: ${error.message}`);
    }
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
      console.log(`⏳ レート制限待機: ${waitTime}ms`);
      await new Promise(resolve => setTimeout(resolve, waitTime));
    }

    this.rateLimiter.lastRequestTime = Date.now();
  }

  /**
   * キャッシュから書影を取得
   * @param {string} asin - Amazon ASIN
   * @returns {Promise<Object|null>} キャッシュされた書影データ
   */
  async getCachedCover(asin) {
    if (!this.cache.enabled) return null;

    try {
      const cacheDir = this.cache.directory;
      const cacheFile = path.join(cacheDir, `${asin}.json`);
      
      const stats = await fs.stat(cacheFile);
      const age = Date.now() - stats.mtime.getTime();
      
      if (age > this.cache.maxAge) {
        // キャッシュが古い場合は削除
        await fs.unlink(cacheFile);
        return null;
      }

      const cacheData = JSON.parse(await fs.readFile(cacheFile, 'utf8'));
      
      // 画像ファイルの存在確認
      for (const [sizeName, sizeData] of Object.entries(cacheData.sizes)) {
        const imageFile = path.join(cacheDir, `${asin}-${sizeName}.jpg`);
        try {
          const imageBuffer = await fs.readFile(imageFile);
          cacheData.sizes[sizeName].buffer = imageBuffer;
        } catch {
          // 画像ファイルが見つからない場合はキャッシュ無効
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
   * @param {string} asin - Amazon ASIN
   * @param {Object} coverData - 書影データ
   */
  async cacheCover(asin, coverData) {
    if (!this.cache.enabled) return;

    try {
      const cacheDir = this.cache.directory;
      await fs.mkdir(cacheDir, { recursive: true });

      // 画像ファイルを保存
      const cacheInfo = {
        asin: coverData.asin,
        sizes: {},
        downloadedAt: coverData.downloadedAt,
        cachedAt: new Date()
      };

      for (const [sizeName, sizeData] of Object.entries(coverData.sizes)) {
        const imageFile = path.join(cacheDir, `${asin}-${sizeName}.jpg`);
        await fs.writeFile(imageFile, sizeData.buffer);
        
        cacheInfo.sizes[sizeName] = {
          ...sizeData,
          buffer: undefined, // バッファはファイルに保存
          cacheFile: imageFile
        };
      }

      // メタデータを保存
      const cacheFile = path.join(cacheDir, `${asin}.json`);
      await fs.writeFile(cacheFile, JSON.stringify(cacheInfo, null, 2));
      
      console.log(`💾 書影キャッシュ保存: ${asin}`);
    } catch (error) {
      console.warn('書影キャッシュ保存エラー:', error.message);
    }
  }

  /**
   * ASIN形式の検証
   * @param {string} asin - Amazon ASIN
   * @returns {boolean} 有効性
   */
  isValidAsin(asin) {
    return /^[A-Z0-9]{10}$/.test(asin);
  }

  /**
   * Amazon書影URLを生成（フォールバック用）
   * @param {string} asin - Amazon ASIN
   * @param {string} size - 画像サイズ
   * @returns {string} 書影URL
   */
  generateAmazonImageUrl(asin, size = 'medium') {
    const suffix = this.imageSizes[size]?.suffix || 'SL300';
    return `https://images-na.ssl-images-amazon.com/images/P/${asin}.01.${suffix}.jpg`;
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
      
      console.log('📁 Amazon書影キャッシュをクリアしました');
    } catch (error) {
      console.warn('キャッシュクリアエラー:', error.message);
    }
  }
}

// シングルトンインスタンスをエクスポート
export const amazonCoverService = new AmazonCoverService();