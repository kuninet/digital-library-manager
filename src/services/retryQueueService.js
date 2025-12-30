import { logger } from './loggerService.js';

/**
 * 再試行キューサービス
 * API制限時の再試行メカニズムと指数バックオフの実装
 */
export class RetryQueueService {
  
  constructor() {
    this.queues = new Map(); // サービス別のキュー
    this.config = {
      maxRetries: 5,
      baseDelay: 1000, // 1秒
      maxDelay: 300000, // 5分
      backoffMultiplier: 2,
      jitterRange: 0.1 // ±10%のジッター
    };
    
    this.statistics = {
      totalJobs: 0,
      successfulJobs: 0,
      failedJobs: 0,
      retriedJobs: 0,
      queuedJobs: 0
    };
    
    // 定期的なキュー処理を開始
    this.startQueueProcessor();
  }

  /**
   * ジョブをキューに追加
   * @param {string} service - サービス名
   * @param {Function} jobFunction - 実行する関数
   * @param {Object} jobData - ジョブデータ
   * @param {Object} options - オプション
   * @returns {string} ジョブID
   */
  async addJob(service, jobFunction, jobData, options = {}) {
    const jobId = this.generateJobId();
    const job = {
      id: jobId,
      service,
      function: jobFunction,
      data: jobData,
      options: {
        maxRetries: options.maxRetries || this.config.maxRetries,
        priority: options.priority || 0,
        delay: options.delay || 0
      },
      attempts: 0,
      createdAt: new Date(),
      scheduledAt: new Date(Date.now() + (options.delay || 0)),
      lastError: null
    };

    // サービス別キューを取得または作成
    if (!this.queues.has(service)) {
      this.queues.set(service, []);
    }

    const queue = this.queues.get(service);
    queue.push(job);
    
    // 優先度でソート
    queue.sort((a, b) => b.options.priority - a.options.priority);

    this.statistics.totalJobs++;
    this.statistics.queuedJobs++;

    await logger.info(`ジョブをキューに追加しました`, {
      jobId,
      service,
      queueSize: queue.length,
      scheduledAt: job.scheduledAt
    });

    return jobId;
  }

  /**
   * 指数バックオフでジョブを再試行
   * @param {string} service - サービス名
   * @param {Function} jobFunction - 実行する関数
   * @param {Object} jobData - ジョブデータ
   * @param {Error} lastError - 前回のエラー
   * @param {number} attempt - 試行回数
   * @returns {string} ジョブID
   */
  async retryWithBackoff(service, jobFunction, jobData, lastError, attempt = 1) {
    const delay = this.calculateBackoffDelay(attempt);
    
    await logger.warn(`ジョブを再試行キューに追加`, {
      service,
      attempt,
      delay: `${delay}ms`,
      lastError: lastError.message
    });

    return await this.addJob(service, jobFunction, jobData, {
      delay,
      maxRetries: this.config.maxRetries - attempt,
      priority: -attempt // 再試行ジョブは優先度を下げる
    });
  }

  /**
   * 指数バックオフ遅延を計算
   * @param {number} attempt - 試行回数
   * @returns {number} 遅延時間（ミリ秒）
   */
  calculateBackoffDelay(attempt) {
    // 指数バックオフ: baseDelay * (backoffMultiplier ^ attempt)
    let delay = this.config.baseDelay * Math.pow(this.config.backoffMultiplier, attempt - 1);
    
    // 最大遅延時間を制限
    delay = Math.min(delay, this.config.maxDelay);
    
    // ジッターを追加（同時実行による競合を避ける）
    const jitter = delay * this.config.jitterRange * (Math.random() * 2 - 1);
    delay += jitter;
    
    return Math.max(delay, 0);
  }

  /**
   * キュー処理を開始
   */
  startQueueProcessor() {
    setInterval(async () => {
      await this.processQueues();
    }, 1000); // 1秒間隔でチェック

    logger.info('再試行キュープロセッサを開始しました');
  }

  /**
   * 全キューを処理
   */
  async processQueues() {
    for (const [service, queue] of this.queues.entries()) {
      await this.processServiceQueue(service, queue);
    }
  }

  /**
   * サービス別キューを処理
   * @param {string} service - サービス名
   * @param {Array} queue - キュー
   */
  async processServiceQueue(service, queue) {
    const now = new Date();
    const readyJobs = queue.filter(job => job.scheduledAt <= now);
    
    if (readyJobs.length === 0) {
      return;
    }

    // 同時実行数を制限（サービス別）
    const concurrentLimit = this.getConcurrentLimit(service);
    const jobsToProcess = readyJobs.slice(0, concurrentLimit);

    for (const job of jobsToProcess) {
      await this.processJob(service, job, queue);
    }
  }

  /**
   * 個別ジョブを処理
   * @param {string} service - サービス名
   * @param {Object} job - ジョブ
   * @param {Array} queue - キュー
   */
  async processJob(service, job, queue) {
    try {
      job.attempts++;
      this.statistics.queuedJobs--;

      await logger.debug(`ジョブ実行開始`, {
        jobId: job.id,
        service,
        attempt: job.attempts,
        maxRetries: job.options.maxRetries
      });

      // ジョブを実行
      const result = await job.function(job.data);

      // 成功時の処理
      this.removeJobFromQueue(queue, job.id);
      this.statistics.successfulJobs++;

      await logger.info(`ジョブ実行成功`, {
        jobId: job.id,
        service,
        attempt: job.attempts,
        result
      });

    } catch (error) {
      job.lastError = error;

      await logger.warn(`ジョブ実行失敗`, {
        jobId: job.id,
        service,
        attempt: job.attempts,
        maxRetries: job.options.maxRetries,
        error: error.message
      });

      // 再試行可能かチェック
      if (job.attempts < job.options.maxRetries && this.isRetryableError(error)) {
        // 再試行をスケジュール
        const delay = this.calculateBackoffDelay(job.attempts + 1);
        job.scheduledAt = new Date(Date.now() + delay);
        this.statistics.retriedJobs++;

        await logger.info(`ジョブを再スケジュール`, {
          jobId: job.id,
          service,
          nextAttempt: job.attempts + 1,
          delay: `${delay}ms`,
          scheduledAt: job.scheduledAt
        });

      } else {
        // 最大試行回数に達したか、再試行不可能なエラー
        this.removeJobFromQueue(queue, job.id);
        this.statistics.failedJobs++;

        await logger.error(`ジョブ実行最終失敗`, {
          jobId: job.id,
          service,
          totalAttempts: job.attempts,
          finalError: error.message,
          isRetryable: this.isRetryableError(error)
        });
      }
    }
  }

  /**
   * エラーが再試行可能かチェック
   * @param {Error} error - エラー
   * @returns {boolean} 再試行可能性
   */
  isRetryableError(error) {
    // 再試行可能なエラーコード
    const retryableCodes = [
      'ECONNREFUSED',
      'ENOTFOUND',
      'ETIMEDOUT',
      'ECONNRESET',
      'EPIPE'
    ];

    // 再試行可能なHTTPステータス
    const retryableStatuses = [429, 500, 502, 503, 504];

    // エラーコードチェック
    if (error.code && retryableCodes.includes(error.code)) {
      return true;
    }

    // HTTPステータスチェック
    if (error.response && retryableStatuses.includes(error.response.status)) {
      return true;
    }

    // レート制限エラー
    if (error.message && error.message.toLowerCase().includes('rate limit')) {
      return true;
    }

    // デフォルトは再試行不可
    return false;
  }

  /**
   * サービス別同時実行数制限を取得
   * @param {string} service - サービス名
   * @returns {number} 同時実行数
   */
  getConcurrentLimit(service) {
    const limits = {
      'amazon': 1,      // Amazon APIは厳しい制限
      'google-books': 3, // Google Books APIは比較的緩い
      'file-scan': 2,   // ファイルスキャンは中程度
      'default': 2
    };

    return limits[service] || limits.default;
  }

  /**
   * キューからジョブを削除
   * @param {Array} queue - キュー
   * @param {string} jobId - ジョブID
   */
  removeJobFromQueue(queue, jobId) {
    const index = queue.findIndex(job => job.id === jobId);
    if (index !== -1) {
      queue.splice(index, 1);
    }
  }

  /**
   * ジョブIDを生成
   * @returns {string} ジョブID
   */
  generateJobId() {
    return `job_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;
  }

  /**
   * キューの状態を取得
   * @param {string} service - サービス名（オプション）
   * @returns {Object} キュー状態
   */
  getQueueStatus(service = null) {
    if (service) {
      const queue = this.queues.get(service) || [];
      return {
        service,
        queueSize: queue.length,
        jobs: queue.map(job => ({
          id: job.id,
          attempts: job.attempts,
          maxRetries: job.options.maxRetries,
          scheduledAt: job.scheduledAt,
          lastError: job.lastError?.message
        }))
      };
    }

    const status = {
      services: {},
      totalQueued: 0,
      statistics: this.statistics
    };

    for (const [serviceName, queue] of this.queues.entries()) {
      status.services[serviceName] = {
        queueSize: queue.length,
        oldestJob: queue.length > 0 ? queue[0].createdAt : null,
        newestJob: queue.length > 0 ? queue[queue.length - 1].createdAt : null
      };
      status.totalQueued += queue.length;
    }

    return status;
  }

  /**
   * 特定のジョブをキャンセル
   * @param {string} jobId - ジョブID
   * @returns {boolean} キャンセル成功
   */
  cancelJob(jobId) {
    for (const [service, queue] of this.queues.entries()) {
      const index = queue.findIndex(job => job.id === jobId);
      if (index !== -1) {
        queue.splice(index, 1);
        this.statistics.queuedJobs--;
        
        logger.info(`ジョブをキャンセルしました`, {
          jobId,
          service
        });
        
        return true;
      }
    }
    return false;
  }

  /**
   * サービスのキューをクリア
   * @param {string} service - サービス名
   * @returns {number} クリアされたジョブ数
   */
  clearServiceQueue(service) {
    const queue = this.queues.get(service);
    if (!queue) {
      return 0;
    }

    const clearedCount = queue.length;
    this.queues.set(service, []);
    this.statistics.queuedJobs -= clearedCount;

    logger.info(`サービスキューをクリアしました`, {
      service,
      clearedJobs: clearedCount
    });

    return clearedCount;
  }

  /**
   * 全キューをクリア
   * @returns {number} クリアされたジョブ数
   */
  clearAllQueues() {
    let totalCleared = 0;
    
    for (const [service, queue] of this.queues.entries()) {
      totalCleared += queue.length;
      this.queues.set(service, []);
    }
    
    this.statistics.queuedJobs = 0;

    logger.info(`全キューをクリアしました`, {
      clearedJobs: totalCleared
    });

    return totalCleared;
  }

  /**
   * 統計情報をリセット
   */
  resetStatistics() {
    this.statistics = {
      totalJobs: 0,
      successfulJobs: 0,
      failedJobs: 0,
      retriedJobs: 0,
      queuedJobs: this.statistics.queuedJobs // キューされたジョブ数は保持
    };

    logger.info('再試行キュー統計情報をリセットしました');
  }
}

// シングルトンインスタンスをエクスポート
export const retryQueue = new RetryQueueService();