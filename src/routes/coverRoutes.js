import express from 'express';
import { coverController } from '../controllers/coverController.js';

const router = express.Router();

// 書影関連操作
router.get('/:id', coverController.getCover);
router.post('/fetch', coverController.fetchCover);

export default router;