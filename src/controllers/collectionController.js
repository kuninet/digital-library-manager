import { collectionService } from '../services/collectionService.js';

export const collectionController = {
  // 全コレクション取得
  async getAllCollections(req, res, next) {
    try {
      const collections = await collectionService.getAllCollections();
      res.json(collections);
    } catch (error) {
      next(error);
    }
  },

  // コレクション作成
  async createCollection(req, res, next) {
    try {
      const collection = await collectionService.createCollection(req.body);
      res.status(201).json(collection);
    } catch (error) {
      next(error);
    }
  },

  // コレクション詳細取得
  async getCollectionById(req, res, next) {
    try {
      const collection = await collectionService.getCollectionById(req.params.id);
      if (!collection) {
        return res.status(404).json({ error: 'コレクションが見つかりません' });
      }
      res.json(collection);
    } catch (error) {
      next(error);
    }
  },

  // コレクション更新
  async updateCollection(req, res, next) {
    try {
      const collection = await collectionService.updateCollection(req.params.id, req.body);
      if (!collection) {
        return res.status(404).json({ error: 'コレクションが見つかりません' });
      }
      res.json(collection);
    } catch (error) {
      next(error);
    }
  },

  // コレクション削除
  async deleteCollection(req, res, next) {
    try {
      const success = await collectionService.deleteCollection(req.params.id);
      if (!success) {
        return res.status(404).json({ error: 'コレクションが見つかりません' });
      }
      res.status(204).send();
    } catch (error) {
      next(error);
    }
  },

  // 書籍をコレクションに追加
  async addBookToCollection(req, res, next) {
    try {
      const { bookId } = req.body;
      const success = await collectionService.addBookToCollection(req.params.id, bookId);
      if (!success) {
        return res.status(404).json({ error: 'コレクションまたは書籍が見つかりません' });
      }
      res.status(201).json({ message: '書籍をコレクションに追加しました' });
    } catch (error) {
      next(error);
    }
  },

  // 書籍をコレクションから削除
  async removeBookFromCollection(req, res, next) {
    try {
      const success = await collectionService.removeBookFromCollection(
        req.params.id, 
        req.params.bookId
      );
      if (!success) {
        return res.status(404).json({ error: '関連付けが見つかりません' });
      }
      res.status(204).send();
    } catch (error) {
      next(error);
    }
  },

  // コレクション内の書籍取得
  async getCollectionBooks(req, res, next) {
    try {
      const books = await collectionService.getCollectionBooks(req.params.id);
      res.json(books);
    } catch (error) {
      next(error);
    }
  }
};