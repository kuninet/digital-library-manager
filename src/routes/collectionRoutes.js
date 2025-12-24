import express from 'express';
import { collectionController } from '../controllers/collectionController.js';
import { validateCollection, validateId } from '../middleware/validation.js';

const router = express.Router();

// コレクションCRUD操作
router.get('/', collectionController.getAllCollections);
router.post('/', validateCollection, collectionController.createCollection);
router.get('/stats', collectionController.getCollectionStats);
router.get('/:id', validateId, collectionController.getCollectionById);
router.put('/:id', validateId, validateCollection, collectionController.updateCollection);
router.delete('/:id', validateId, collectionController.deleteCollection);

// 書籍-コレクション関連操作
router.post('/:id/books', validateId, collectionController.addBookToCollection);
router.delete('/:id/books/:bookId', validateId, collectionController.removeBookFromCollection);
router.get('/:id/books', validateId, collectionController.getCollectionBooks);

export default router;