import { bookService } from '../services/bookService.js';
import { collectionService } from '../services/collectionService.js';

export const searchController = {
  async searchBooks(req, res, next) {
    try {
      const { q: query, platform, limit = 50, offset = 0 } = req.query;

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