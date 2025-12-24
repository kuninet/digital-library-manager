import express from 'express';
import multer from 'multer';
import { importController } from '../controllers/importController.js';

const router = express.Router();

// ファイルアップロード設定
const upload = multer({
  dest: 'uploads/temp/',
  limits: {
    fileSize: 10 * 1024 * 1024 // 10MB
  }
});

// インポート機能
router.post('/kindle', importController.importKindle);
router.post('/apple-books', importController.importAppleBooks);
router.post('/csv', upload.single('csvFile'), importController.importCSV);
router.post('/scan-folder', importController.scanFolder);

export default router;