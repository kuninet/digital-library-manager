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

  // 全書籍削除
  async deleteAllBooks(req, res, next) {
    try {
      const { confirm } = req.body;
      
      // 確認フラグのチェック
      if (confirm !== 'DELETE_ALL_BOOKS') {
        return res.status(400).json({
          error: '確認が必要です',
          message: 'すべての書籍を削除するには、confirmフィールドに"DELETE_ALL_BOOKS"を設定してください'
        });
      }

      const deletedCount = await bookService.deleteAllBooks();
      
      res.json({
        message: `${deletedCount}冊の書籍をすべて削除しました`,
        deletedCount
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
  },

  // ファイルダウンロード
  async downloadFile(req, res, next) {
    try {
      const book = await bookService.getBookById(req.params.id);
      
      if (!book) {
        return res.status(404).json({ 
          error: '書籍が見つかりません',
          message: `ID ${req.params.id} の書籍は存在しません`
        });
      }

      if (!book.file_path) {
        return res.status(404).json({ 
          error: 'ファイルが見つかりません',
          message: 'この書籍にはローカルファイルが関連付けられていません'
        });
      }

      const fs = await import('fs');
      const path = await import('path');
      
      // ファイルパスの安全性チェック
      const filePath = path.resolve(book.file_path);
      if (!fs.existsSync(filePath)) {
        return res.status(404).json({ 
          error: 'ファイルが存在しません',
          message: 'ファイルシステム上にファイルが見つかりません'
        });
      }

      // ファイル名を取得
      const fileName = path.basename(filePath);
      
      // Content-Dispositionヘッダーを設定してダウンロードを促す
      res.setHeader('Content-Disposition', `attachment; filename="${encodeURIComponent(fileName)}"`);
      
      // ファイルの種類に応じてContent-Typeを設定
      const ext = path.extname(fileName).toLowerCase();
      if (ext === '.pdf') {
        res.setHeader('Content-Type', 'application/pdf');
      } else if (ext === '.epub') {
        res.setHeader('Content-Type', 'application/epub+zip');
      } else {
        res.setHeader('Content-Type', 'application/octet-stream');
      }

      // ファイルを送信
      res.sendFile(filePath);
    } catch (error) {
      next(error);
    }
  }
};