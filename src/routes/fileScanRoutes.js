import express from 'express';
import { fileScanController } from '../controllers/fileScanController.js';

const router = express.Router();

// フォルダスキャン機能
router.post('/scan-folder', fileScanController.scanFolder);

// 単一ファイルメタデータ抽出
router.post('/extract-metadata', fileScanController.extractFileMetadata);

// サポートされているファイル形式一覧
router.get('/supported-formats', fileScanController.getSupportedFormats);

// スキャン結果取得
router.get('/scan-results', fileScanController.getScanResults);

export default router;