import express from 'express';
import { logger } from '../services/loggerService.js';
import { retryQueue } from '../services/retryQueueService.js';

const router = express.Router();

/**
 * システム情報取得
 */
router.get('/info', async (req, res, next) => {
  try {
    res.json({
      system: {
        nodeVersion: process.version,
        platform: process.platform,
        uptime: process.uptime(),
        memory: process.memoryUsage(),
        pid: process.pid,
        environment: process.env.NODE_ENV || 'development'
      },
      logging: logger.getStatistics(),
      retryQueue: retryQueue.getQueueStatus(),
      timestamp: new Date().toISOString(),
      requestId: req.requestId
    });
  } catch (error) {
    next(error);
  }
});

/**
 * ログレベル変更
 */
router.put('/log-level', async (req, res, next) => {
  try {
    const { level } = req.body;
    
    if (!['error', 'warn', 'info', 'debug'].includes(level)) {
      return res.status(400).json({
        error: '無効なログレベル',
        message: 'ログレベルは error, warn, info, debug のいずれかである必要があります',
        requestId: req.requestId
      });
    }

    // ログレベルを更新（実際の実装では環境変数やコンフィグファイルを更新）
    process.env.LOG_LEVEL = level;
    
    await logger.info(`ログレベルを変更しました: ${level}`, {
      previousLevel: logger.config.logLevel,
      newLevel: level,
      changedBy: req.ip
    });

    res.json({
      message: 'ログレベルを変更しました',
      previousLevel: logger.config.logLevel,
      newLevel: level,
      requestId: req.requestId
    });
  } catch (error) {
    next(error);
  }
});

/**
 * 再試行キューの状態取得
 */
router.get('/retry-queue', async (req, res, next) => {
  try {
    const { service } = req.query;
    const queueStatus = retryQueue.getQueueStatus(service);
    
    res.json({
      queueStatus,
      requestId: req.requestId
    });
  } catch (error) {
    next(error);
  }
});

/**
 * 再試行キューのクリア
 */
router.delete('/retry-queue', async (req, res, next) => {
  try {
    const { service } = req.query;
    
    let clearedCount;
    if (service) {
      clearedCount = retryQueue.clearServiceQueue(service);
    } else {
      clearedCount = retryQueue.clearAllQueues();
    }
    
    await logger.info('再試行キューをクリアしました', {
      service: service || 'all',
      clearedJobs: clearedCount,
      clearedBy: req.ip
    });

    res.json({
      message: service ? 
        `${service}サービスのキューをクリアしました` : 
        '全ての再試行キューをクリアしました',
      clearedJobs: clearedCount,
      requestId: req.requestId
    });
  } catch (error) {
    next(error);
  }
});

/**
 * 特定ジョブのキャンセル
 */
router.delete('/retry-queue/jobs/:jobId', async (req, res, next) => {
  try {
    const { jobId } = req.params;
    const success = retryQueue.cancelJob(jobId);
    
    if (success) {
      await logger.info(`ジョブをキャンセルしました: ${jobId}`, {
        cancelledBy: req.ip
      });
      
      res.json({
        message: 'ジョブをキャンセルしました',
        jobId,
        requestId: req.requestId
      });
    } else {
      res.status(404).json({
        error: 'ジョブが見つかりません',
        message: `ジョブID ${jobId} は存在しません`,
        requestId: req.requestId
      });
    }
  } catch (error) {
    next(error);
  }
});

/**
 * 統計情報のリセット
 */
router.post('/retry-queue/reset-stats', async (req, res, next) => {
  try {
    retryQueue.resetStatistics();
    
    await logger.info('再試行キュー統計情報をリセットしました', {
      resetBy: req.ip
    });

    res.json({
      message: '統計情報をリセットしました',
      requestId: req.requestId
    });
  } catch (error) {
    next(error);
  }
});

/**
 * ヘルスチェック（詳細版）
 */
router.get('/health', async (req, res, next) => {
  try {
    const queueStatus = retryQueue.getQueueStatus();
    const memoryUsage = process.memoryUsage();
    
    // メモリ使用量チェック
    const memoryThreshold = 500 * 1024 * 1024; // 500MB
    const isMemoryHealthy = memoryUsage.heapUsed < memoryThreshold;
    
    // キューの健全性チェック
    const isQueueHealthy = queueStatus.totalQueued < 1000; // 1000ジョブ未満
    
    const isHealthy = isMemoryHealthy && isQueueHealthy;
    
    const healthData = {
      status: isHealthy ? 'healthy' : 'degraded',
      checks: {
        memory: {
          status: isMemoryHealthy ? 'healthy' : 'warning',
          heapUsed: `${Math.round(memoryUsage.heapUsed / 1024 / 1024)}MB`,
          threshold: `${Math.round(memoryThreshold / 1024 / 1024)}MB`
        },
        retryQueue: {
          status: isQueueHealthy ? 'healthy' : 'warning',
          totalQueued: queueStatus.totalQueued,
          threshold: 1000
        }
      },
      uptime: process.uptime(),
      timestamp: new Date().toISOString(),
      requestId: req.requestId
    };
    
    const statusCode = isHealthy ? 200 : 503;
    res.status(statusCode).json(healthData);
  } catch (error) {
    next(error);
  }
});

export default router;