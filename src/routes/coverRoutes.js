import express from 'express';
import { coverController } from '../controllers/coverController.js';

const router = express.Router();

// 書籍の書影自動取得
router.get('/book/:id', coverController.getCoverForBook);

// Amazon書影取得
router.get('/amazon/:asin', coverController.getCoverByAsin);

// Google Books書影取得
router.get('/isbn/:isbn', coverController.getCoverByIsbn);
router.get('/search', coverController.getCoverByTitleAuthor);

// 一括書影取得
router.post('/batch', coverController.getBatchCovers);

// 統計情報
router.get('/statistics', coverController.getCoverStatistics);

// キャッシュ管理
router.delete('/cache', coverController.clearCoverCache);

export default router;