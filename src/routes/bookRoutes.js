import express from 'express';
import { bookController } from '../controllers/bookController.js';

const router = express.Router();

// 書籍CRUD操作
router.get('/', bookController.getAllBooks);
router.post('/', bookController.createBook);
router.get('/:id', bookController.getBookById);
router.put('/:id', bookController.updateBook);
router.delete('/:id', bookController.deleteBook);

export default router;