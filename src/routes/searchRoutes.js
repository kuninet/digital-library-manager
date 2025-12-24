import express from 'express';
import { searchController } from '../controllers/searchController.js';

const router = express.Router();

// 検索機能
router.get('/', searchController.searchBooks);

export default router;