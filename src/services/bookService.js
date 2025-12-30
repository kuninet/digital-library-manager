import { Book } from '../models/Book.js';

export const bookService = {
  // 全書籍取得
  async getAllBooks(options = {}) {
    return await Book.findAll(options);
  },

  // 書籍作成
  async createBook(bookData) {
    const book = new Book(bookData);
    return await book.save();
  },

  // 書籍詳細取得
  async getBookById(id) {
    return await Book.findById(id);
  },

  // 書籍更新
  async updateBook(id, bookData) {
    const book = await Book.findById(id);
    if (!book) {
      return null;
    }

    // データを更新
    Object.assign(book, bookData);
    return await book.save();
  },

  // 書籍削除
  async deleteBook(id) {
    const book = await Book.findById(id);
    if (!book) {
      return false;
    }

    return await book.delete();
  },

  // 全書籍削除
  async deleteAllBooks() {
    return await Book.deleteAll();
  },

  // プラットフォームIDによる書籍検索（重複チェック用）
  async findByPlatformId(platform, platformId) {
    return await Book.findByPlatformId(platform, platformId);
  },

  // プラットフォームによる書籍検索
  async findByPlatform(platform) {
    return await Book.findByPlatform(platform);
  },

  // 検索機能
  async searchBooks(query, options = {}) {
    if (!query || query.trim().length === 0) {
      return await Book.findAll(options);
    }

    // 通常検索を使用（FTSは後で実装）
    return await Book.search(query, options);
  },

  // 統計情報取得
  async getStats() {
    return await Book.getStats();
  }
};