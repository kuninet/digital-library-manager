import express from 'express';
import { bookController } from '../controllers/bookController.js';
import { validateBook, validateId } from '../middleware/validation.js';

const router = express.Router();

// 書籍CRUD操作
router.get('/', bookController.getAllBooks);
router.post('/', validateBook, bookController.createBook);
router.delete('/all', bookController.deleteAllBooks); // 全削除ルート
router.get('/stats', bookController.getBookStats);
router.get('/:id', validateId, bookController.getBookById);
router.get('/:id/download', validateId, bookController.downloadFile);
router.put('/:id', validateId, validateBook, bookController.updateBook);
router.delete('/:id', validateId, bookController.deleteBook);

export default router;