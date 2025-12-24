import { bookService } from '../services/bookService.js';

export const bookController = {
  // 全書籍取得
  async getAllBooks(req, res, next) {
    try {
      const books = await bookService.getAllBooks();
      res.json(books);
    } catch (error) {
      next(error);
    }
  },

  // 書籍作成
  async createBook(req, res, next) {
    try {
      const book = await bookService.createBook(req.body);
      res.status(201).json(book);
    } catch (error) {
      next(error);
    }
  },

  // 書籍詳細取得
  async getBookById(req, res, next) {
    try {
      const book = await bookService.getBookById(req.params.id);
      if (!book) {
        return res.status(404).json({ error: '書籍が見つかりません' });
      }
      res.json(book);
    } catch (error) {
      next(error);
    }
  },

  // 書籍更新
  async updateBook(req, res, next) {
    try {
      const book = await bookService.updateBook(req.params.id, req.body);
      if (!book) {
        return res.status(404).json({ error: '書籍が見つかりません' });
      }
      res.json(book);
    } catch (error) {
      next(error);
    }
  },

  // 書籍削除
  async deleteBook(req, res, next) {
    try {
      const success = await bookService.deleteBook(req.params.id);
      if (!success) {
        return res.status(404).json({ error: '書籍が見つかりません' });
      }
      res.status(204).send();
    } catch (error) {
      next(error);
    }
  }
};