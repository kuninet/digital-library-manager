import { getDatabase } from '../database/connection.js';

export const collectionService = {
  // 全コレクション取得
  async getAllCollections() {
    const db = getDatabase();
    return await db.allAsync('SELECT * FROM collections ORDER BY name');
  },

  // コレクション作成
  async createCollection(collectionData) {
    const db = getDatabase();
    const { name, description, color } = collectionData;

    const result = await db.runAsync(`
      INSERT INTO collections (name, description, color, updated_at)
      VALUES (?, ?, ?, CURRENT_TIMESTAMP)
    `, [name, description, color || '#3B82F6']);

    return await this.getCollectionById(result.lastID);
  },

  // コレクション詳細取得
  async getCollectionById(id) {
    const db = getDatabase();
    return await db.getAsync('SELECT * FROM collections WHERE id = ?', [id]);
  },

  // コレクション更新
  async updateCollection(id, collectionData) {
    const db = getDatabase();
    const { name, description, color } = collectionData;

    const result = await db.runAsync(`
      UPDATE collections SET
        name = ?, description = ?, color = ?, updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `, [name, description, color, id]);

    if (result.changes === 0) {
      return null;
    }

    return await this.getCollectionById(id);
  },

  // コレクション削除
  async deleteCollection(id) {
    const db = getDatabase();
    const result = await db.runAsync('DELETE FROM collections WHERE id = ?', [id]);
    return result.changes > 0;
  },

  // 書籍をコレクションに追加
  async addBookToCollection(collectionId, bookId) {
    const db = getDatabase();
    
    try {
      await db.runAsync(`
        INSERT INTO book_collections (collection_id, book_id)
        VALUES (?, ?)
      `, [collectionId, bookId]);
      return true;
    } catch (error) {
      // 重複エラーまたは外部キー制約エラーの場合
      if (error.code === 'SQLITE_CONSTRAINT') {
        return false;
      }
      throw error;
    }
  },

  // 書籍をコレクションから削除
  async removeBookFromCollection(collectionId, bookId) {
    const db = getDatabase();
    const result = await db.runAsync(`
      DELETE FROM book_collections 
      WHERE collection_id = ? AND book_id = ?
    `, [collectionId, bookId]);
    
    return result.changes > 0;
  },

  // コレクション内の書籍取得
  async getCollectionBooks(collectionId) {
    const db = getDatabase();
    return await db.allAsync(`
      SELECT b.*, bc.added_at
      FROM books b
      INNER JOIN book_collections bc ON b.id = bc.book_id
      WHERE bc.collection_id = ?
      ORDER BY bc.added_at DESC
    `, [collectionId]);
  }
};