import express from 'express';
import { collectionController } from '../controllers/collectionController.js';

const router = express.Router();

// コレクションCRUD操作
router.get('/', collectionController.getAllCollections);
router.post('/', collectionController.createCollection);
router.get('/:id', collectionController.getCollectionById);
router.put('/:id', collectionController.updateCollection);
router.delete('/:id', collectionController.deleteCollection);

// 書籍-コレクション関連操作
router.post('/:id/books', collectionController.addBookToCollection);
router.delete('/:id/books/:bookId', collectionController.removeBookFromCollection);
router.get('/:id/books', collectionController.getCollectionBooks);

export default router;