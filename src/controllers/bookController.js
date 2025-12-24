import { bookService } from '../services/bookService.js';

export const bookController = {
  // 全書籍取得
  async getAllBooks(req, res, next) {
    try {
      const { limit, offset, platform, orderBy } = req.query;
      
      const options = {
        limit: limit ? parseInt(limit) : undefined,
        offset: offset ? parseInt(offset) : undefined,
        orderBy: orderBy || 'created_at DESC'
      };

      // プラットフォームフィルタ
      let books;
      if (platform) {
        books = await bookService.findByPlatform(platform);
      } else {
        books = await bookService.getAllBooks(options);
      }

      // 統計情報も含める
      const stats = await bookService.getStats();

      res.json({
        books: books.map(book => book.toJSON()),
        pagination: {
          limit: options.limit,
          offset: options.offset,
          hasMore: books.length === (options.limit || 50)
        },
        stats
      });
    } catch (error) {
      next(error);
    }
  },

  // 書籍作成
  async createBook(req, res, next) {
    try {
      // 重複チェック
      if (req.body.platform_id && req.body.platform) {
        const existing = await bookService.findByPlatformId(
          req.body.platform, 
          req.body.platform_id
        );
        
        if (existing) {
          return res.status(409).json({
            error: '重複エラー',
            message: '同じプラットフォームIDの書籍が既に存在します',
            existingBook: existing.toJSON()
          });
        }
      }

      const book = await bookService.createBook(req.body);
      
      res.status(201).json({
        message: '書籍を作成しました',
        book: book.toJSON()
      });
    } catch (error) {
      next(error);
    }
  },

  // 書籍詳細取得
  async getBookById(req, res, next) {
    try {
      const book = await bookService.getBookById(req.params.id);
      
      if (!book) {
        return res.status(404).json({ 
          error: '書籍が見つかりません',
          message: `ID ${req.params.id} の書籍は存在しません`
        });
      }
      
      res.json({
        book: book.toJSON()
      });
    } catch (error) {
      next(error);
    }
  },

  // 書籍更新
  async updateBook(req, res, next) {
    try {
      // 重複チェック（自分以外）
      if (req.body.platform_id && req.body.platform) {
        const existing = await bookService.findByPlatformId(
          req.body.platform, 
          req.body.platform_id
        );
        
        if (existing && existing.id !== parseInt(req.params.id)) {
          return res.status(409).json({
            error: '重複エラー',
            message: '同じプラットフォームIDの書籍が既に存在します',
            existingBook: existing.toJSON()
          });
        }
      }

      const book = await bookService.updateBook(req.params.id, req.body);
      
      if (!book) {
        return res.status(404).json({ 
          error: '書籍が見つかりません',
          message: `ID ${req.params.id} の書籍は存在しません`
        });
      }
      
      res.json({
        message: '書籍を更新しました',
        book: book.toJSON()
      });
    } catch (error) {
      next(error);
    }
  },

  // 書籍削除
  async deleteBook(req, res, next) {
    try {
      const success = await bookService.deleteBook(req.params.id);
      
      if (!success) {
        return res.status(404).json({ 
          error: '書籍が見つかりません',
          message: `ID ${req.params.id} の書籍は存在しません`
        });
      }
      
      res.json({
        message: '書籍を削除しました'
      });
    } catch (error) {
      next(error);
    }
  },

  // 書籍の統計情報取得
  async getBookStats(req, res, next) {
    try {
      const stats = await bookService.getStats();
      res.json(stats);
    } catch (error) {
      next(error);
    }
  }
};