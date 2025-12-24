import express from 'express';
import { searchController } from '../controllers/searchController.js';
import { validateSearchQuery } from '../middleware/validation.js';

const router = express.Router();

// 検索機能
router.get('/', validateSearchQuery, searchController.searchBooks);

export default router;