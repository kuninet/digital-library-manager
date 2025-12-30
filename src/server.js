import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { initializeDatabase } from './database/connection.js';
import { errorHandler } from './middleware/errorHandler.js';
import bookRoutes from './routes/bookRoutes.js';
import collectionRoutes from './routes/collectionRoutes.js';
import importRoutes from './routes/importRoutes.js';
import coverRoutes from './routes/coverRoutes.js';
import searchRoutes from './routes/searchRoutes.js';
import fileScanRoutes from './routes/fileScanRoutes.js';

// 環境変数の読み込み
dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;

// ミドルウェア設定
app.use(cors());
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));

// 静的ファイル配信（書影画像用）
app.use('/uploads', express.static('uploads'));

// APIルート設定
app.use('/api/books', bookRoutes);
app.use('/api/collections', collectionRoutes);
app.use('/api/import', importRoutes);
app.use('/api/covers', coverRoutes);
app.use('/api/search', searchRoutes);
app.use('/api/file-scan', fileScanRoutes);

// ヘルスチェック
app.get('/api/health', (req, res) => {
  res.json({ status: 'OK', timestamp: new Date().toISOString() });
});

// エラーハンドリングミドルウェア
app.use(errorHandler);

// データベース初期化とサーバー起動
async function startServer() {
  try {
    await initializeDatabase();
    console.log('✅ データベース接続が確立されました');
    
    app.listen(PORT, () => {
      console.log(`🚀 サーバーがポート ${PORT} で起動しました`);
      console.log(`📚 デジタルライブラリAPI: http://localhost:${PORT}/api`);
    });
  } catch (error) {
    console.error('❌ サーバー起動エラー:', error);
    process.exit(1);
  }
}

startServer();