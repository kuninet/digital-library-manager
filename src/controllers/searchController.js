import { bookService } from '../services/bookService.js';
import { collectionService } from '../services/collectionService.js';

export const searchController = {
  async searchBooks(req, res, next) {
    try {
      const { q: query, platform, limit = 50, offset = 0 } = req.query;

      if (!query || query.trim().length === 0) {
        return res.status(400).json({
          error: '検索クエリが必要です',
          message: 'qパラメータに検索キーワードを指定してください'
        });
      }

      const options = {
        platform,
        limit: parseInt(limit),
        offset: parseInt(offset)
      };

      const books = await bookService.searchBooks(query.trim(), options);
      
      res.json({
        query: query.trim(),
        results: books.map(book => book.toJSON()),
        count: books.length,
        hasMore: books.length === parseInt(limit)
      });
    } catch (error) {
      next(error);
    }
  }
};