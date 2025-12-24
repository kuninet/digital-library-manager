import { collectionService } from '../services/collectionService.js';

export const collectionController = {
  // 全コレクション取得
  async getAllCollections(req, res, next) {
    try {
      const { withBookCount = 'false', limit, offset, orderBy } = req.query;
      
      const options = {
        withBookCount: withBookCount === 'true',
        limit: limit ? parseInt(limit) : undefined,
        offset: offset ? parseInt(offset) : undefined,
        orderBy: orderBy || 'name ASC'
      };

      const collections = await collectionService.getAllCollections(options);
      const stats = await collectionService.getStats();

      res.json({
        collections: collections.map(collection => collection.toJSON()),
        pagination: {
          limit: options.limit,
          offset: options.offset,
          hasMore: collections.length === (options.limit || 50)
        },
        stats
      });
    } catch (error) {
      next(error);
    }
  },

  // コレクション作成
  async createCollection(req, res, next) {
    try {
      // 名前の重複チェック
      const existing = await collectionService.getCollectionByName(req.body.name);
      if (existing) {
        return res.status(409).json({
          error: '重複エラー',
          message: '同じ名前のコレクションが既に存在します',
          existingCollection: existing.toJSON()
        });
      }

      const collection = await collectionService.createCollection(req.body);
      
      res.status(201).json({
        message: 'コレクションを作成しました',
        collection: collection.toJSON()
      });
    } catch (error) {
      next(error);
    }
  },

  // コレクション詳細取得
  async getCollectionById(req, res, next) {
    try {
      const collection = await collectionService.getCollectionById(req.params.id);
      
      if (!collection) {
        return res.status(404).json({ 
          error: 'コレクションが見つかりません',
          message: `ID ${req.params.id} のコレクションは存在しません`
        });
      }
      
      // 書籍数も含める
      const bookCount = await collection.getBookCount();
      const collectionData = collection.toJSON();
      collectionData.book_count = bookCount;
      
      res.json({
        collection: collectionData
      });
    } catch (error) {
      next(error);
    }
  },

  // コレクション更新
  async updateCollection(req, res, next) {
    try {
      // 名前の重複チェック（自分以外）
      if (req.body.name) {
        const existing = await collectionService.getCollectionByName(req.body.name);
        if (existing && existing.id !== parseInt(req.params.id)) {
          return res.status(409).json({
            error: '重複エラー',
            message: '同じ名前のコレクションが既に存在します',
            existingCollection: existing.toJSON()
          });
        }
      }

      const collection = await collectionService.updateCollection(req.params.id, req.body);
      
      if (!collection) {
        return res.status(404).json({ 
          error: 'コレクションが見つかりません',
          message: `ID ${req.params.id} のコレクションは存在しません`
        });
      }
      
      res.json({
        message: 'コレクションを更新しました',
        collection: collection.toJSON()
      });
    } catch (error) {
      next(error);
    }
  },

  // コレクション削除
  async deleteCollection(req, res, next) {
    try {
      const success = await collectionService.deleteCollection(req.params.id);
      
      if (!success) {
        return res.status(404).json({ 
          error: 'コレクションが見つかりません',
          message: `ID ${req.params.id} のコレクションは存在しません`
        });
      }
      
      res.json({
        message: 'コレクションを削除しました'
      });
    } catch (error) {
      next(error);
    }
  },

  // 書籍をコレクションに追加
  async addBookToCollection(req, res, next) {
    try {
      const { bookId } = req.body;
      
      if (!bookId || isNaN(parseInt(bookId))) {
        return res.status(400).json({
          error: 'パラメータエラー',
          message: 'bookIdは必須で、正の整数である必要があります'
        });
      }

      const success = await collectionService.addBookToCollection(
        req.params.id, 
        parseInt(bookId)
      );
      
      if (!success) {
        return res.status(404).json({ 
          error: 'コレクションまたは書籍が見つかりません',
          message: 'コレクションまたは書籍が存在しないか、既に追加済みです'
        });
      }
      
      res.status(201).json({ 
        message: '書籍をコレクションに追加しました',
        collectionId: parseInt(req.params.id),
        bookId: parseInt(bookId)
      });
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
        return res.status(404).json({ 
          error: '関連付けが見つかりません',
          message: '指定された書籍とコレクションの関連付けは存在しません'
        });
      }
      
      res.json({
        message: '書籍をコレクションから削除しました',
        collectionId: parseInt(req.params.id),
        bookId: parseInt(req.params.bookId)
      });
    } catch (error) {
      next(error);
    }
  },

  // コレクション内の書籍取得
  async getCollectionBooks(req, res, next) {
    try {
      const { limit, offset, orderBy } = req.query;
      
      const options = {
        limit: limit ? parseInt(limit) : undefined,
        offset: offset ? parseInt(offset) : undefined,
        orderBy: orderBy || 'bc.added_at DESC'
      };

      const books = await collectionService.getCollectionBooks(req.params.id, options);
      
      res.json({
        books: books.map(book => book.toJSON()),
        collectionId: parseInt(req.params.id),
        pagination: {
          limit: options.limit,
          offset: options.offset,
          hasMore: books.length === (options.limit || 50)
        }
      });
    } catch (error) {
      next(error);
    }
  },

  // コレクションの統計情報取得
  async getCollectionStats(req, res, next) {
    try {
      const stats = await collectionService.getStats();
      res.json(stats);
    } catch (error) {
      next(error);
    }
  }
};