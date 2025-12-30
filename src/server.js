import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { initializeDatabase } from './database/connection.js';
import { 
  errorHandler, 
  requestIdMiddleware, 
  requestLoggerMiddleware,
  setupGlobalErrorHandlers 
} from './middleware/errorHandler.js';
import { logger } from './services/loggerService.js';
import bookRoutes from './routes/bookRoutes.js';
import collectionRoutes from './routes/collectionRoutes.js';
import importRoutes from './routes/importRoutes.js';
import coverRoutes from './routes/coverRoutes.js';
import searchRoutes from './routes/searchRoutes.js';
import fileScanRoutes from './routes/fileScanRoutes.js';
import systemRoutes from './routes/systemRoutes.js';

// 環境変数の読み込み
dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;

// グローバルエラーハンドラーの設定
setupGlobalErrorHandlers();

// ミドルウェア設定
app.use(cors());
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));

// リクエストID付与
app.use(requestIdMiddleware);

// HTTPリクエストログ
app.use(requestLoggerMiddleware);

// 静的ファイル配信（書影画像用）
app.use('/uploads', express.static('uploads'));

// APIルート設定
app.use('/api/books', bookRoutes);
app.use('/api/collections', collectionRoutes);
app.use('/api/import', importRoutes);
app.use('/api/covers', coverRoutes);
app.use('/api/search', searchRoutes);
app.use('/api/file-scan', fileScanRoutes);
app.use('/api/system', systemRoutes);

// ヘルスチェック（シンプル版）
app.get('/api/health', (req, res) => {
  res.json({ 
    status: 'OK', 
    timestamp: new Date().toISOString(),
    requestId: req.requestId
  });
});

// システム情報エンドポイント（後方互換性のため残す）
app.get('/api/system/info', async (req, res) => {
  try {
    const { retryQueue } = await import('./services/retryQueueService.js');
    
    res.json({
      system: {
        nodeVersion: process.version,
        platform: process.platform,
        uptime: process.uptime(),
        memory: process.memoryUsage(),
        pid: process.pid
      },
      logging: logger.getStatistics(),
      retryQueue: retryQueue.getQueueStatus(),
      timestamp: new Date().toISOString(),
      requestId: req.requestId
    });
  } catch (error) {
    res.status(500).json({
      error: 'システム情報取得エラー',
      message: error.message,
      requestId: req.requestId
    });
  }
});

// エラーハンドリングミドルウェア（最後に配置）
app.use(errorHandler);

// データベース初期化とサーバー起動
async function startServer() {
  try {
    await logger.info('アプリケーション起動開始');
    
    await initializeDatabase();
    await logger.info('データベース接続が確立されました');
    
    app.listen(PORT, () => {
      logger.info(`サーバーがポート ${PORT} で起動しました`, {
        port: PORT,
        environment: process.env.NODE_ENV || 'development',
        apiUrl: `http://localhost:${PORT}/api`
      });
    });
  } catch (error) {
    await logger.error('サーバー起動エラー', {
      error: error.message,
      stack: error.stack
    });
    process.exit(1);
  }
}

startServer();