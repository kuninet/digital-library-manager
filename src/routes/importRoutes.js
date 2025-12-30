import express from 'express';
import { importController, upload } from '../controllers/importController.js';

const router = express.Router();

// インポート機能
router.post('/kindle/preview', importController.previewKindleImport);
router.post('/kindle', importController.importFromKindle);
router.post('/apple-books', importController.importFromAppleBooks);
router.post('/csv', upload.single('csvFile'), importController.importFromCsv);
router.post('/scan-folder', importController.scanFolder);

// CSVテンプレートダウンロード
router.get('/csv/template', importController.downloadCsvTemplate);

// インポート機能状態確認
router.get('/status', importController.getImportStatus);

export default router;