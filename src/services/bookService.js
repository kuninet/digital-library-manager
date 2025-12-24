import { getDatabase } from '../database/connection.js';

export const bookService = {
  // 全書籍取得
  async getAllBooks() {
    const db = getDatabase();
    return await db.allAsync('SELECT * FROM books ORDER BY created_at DESC');
  },

  // 書籍作成
  async createBook(bookData) {
    const db = getDatabase();
    const {
      title, authors, platform, platform_id, url, file_path,
      cover_url, description, published_date, purchase_date,
      reading_progress, metadata
    } = bookData;

    const result = await db.runAsync(`
      INSERT INTO books (
        title, authors, platform, platform_id, url, file_path,
        cover_url, description, published_date, purchase_date,
        reading_progress, metadata, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP)
    `, [
      title, authors, platform, platform_id, url, file_path,
      cover_url, description, published_date, purchase_date,
      reading_progress || 0, metadata ? JSON.stringify(metadata) : null
    ]);

    return await this.getBookById(result.lastID);
  },

  // 書籍詳細取得
  async getBookById(id) {
    const db = getDatabase();
    const book = await db.getAsync('SELECT * FROM books WHERE id = ?', [id]);
    
    if (book && book.metadata) {
      try {
        book.metadata = JSON.parse(book.metadata);
      } catch (e) {
        book.metadata = null;
      }
    }
    
    return book;
  },

  // 書籍更新
  async updateBook(id, bookData) {
    const db = getDatabase();
    const {
      title, authors, platform, platform_id, url, file_path,
      cover_url, description, published_date, purchase_date,
      reading_progress, metadata
    } = bookData;

    const result = await db.runAsync(`
      UPDATE books SET
        title = ?, authors = ?, platform = ?, platform_id = ?, url = ?,
        file_path = ?, cover_url = ?, description = ?, published_date = ?,
        purchase_date = ?, reading_progress = ?, metadata = ?,
        updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `, [
      title, authors, platform, platform_id, url, file_path,
      cover_url, description, published_date, purchase_date,
      reading_progress || 0, metadata ? JSON.stringify(metadata) : null, id
    ]);

    if (result.changes === 0) {
      return null;
    }

    return await this.getBookById(id);
  },

  // 書籍削除
  async deleteBook(id) {
    const db = getDatabase();
    const result = await db.runAsync('DELETE FROM books WHERE id = ?', [id]);
    return result.changes > 0;
  },

  // プラットフォームIDによる書籍検索（重複チェック用）
  async findByPlatformId(platform, platformId) {
    const db = getDatabase();
    return await db.getAsync(
      'SELECT * FROM books WHERE platform = ? AND platform_id = ?',
      [platform, platformId]
    );
  }
};