import { getDatabase } from '../database/connection.js';

/**
 * コレクションモデルクラス
 * データベース操作とバリデーションを提供
 */
export class Collection {
  constructor(data = {}) {
    this.id = data.id || null;
    this.name = data.name || '';
    this.description = data.description || null;
    this.color = data.color || '#3B82F6';
    this.created_at = data.created_at || null;
    this.updated_at = data.updated_at || null;
  }

  /**
   * バリデーション実行
   */
  validate() {
    const errors = [];

    if (!this.name || this.name.trim().length === 0) {
      errors.push('コレクション名は必須です');
    }

    if (this.name && this.name.length > 100) {
      errors.push('コレクション名は100文字以内で入力してください');
    }

    if (this.description && this.description.length > 500) {
      errors.push('説明は500文字以内で入力してください');
    }

    // カラーコードの検証
    if (this.color && !this.isValidColor(this.color)) {
      errors.push('カラーコードの形式が正しくありません（例: #3B82F6）');
    }

    return {
      isValid: errors.length === 0,
      errors
    };
  }

  /**
   * カラーコード形式の検証
   */
  isValidColor(color) {
    return /^#[0-9A-Fa-f]{6}$/.test(color);
  }

  /**
   * データベースに保存
   */
  async save() {
    const validation = this.validate();
    if (!validation.isValid) {
      throw new Error(`バリデーションエラー: ${validation.errors.join(', ')}`);
    }

    const db = getDatabase();

    if (this.id) {
      // 更新
      await db.runAsync(`
        UPDATE collections SET
          name = ?, description = ?, color = ?, updated_at = CURRENT_TIMESTAMP
        WHERE id = ?
      `, [this.name, this.description, this.color, this.id]);
    } else {
      // 新規作成
      const result = await db.runAsync(`
        INSERT INTO collections (name, description, color, updated_at)
        VALUES (?, ?, ?, CURRENT_TIMESTAMP)
      `, [this.name, this.description, this.color]);
      
      this.id = result.lastID;
    }

    // 更新されたデータを取得
    const updated = await Collection.findById(this.id);
    if (updated) {
      Object.assign(this, updated);
    }
    
    return this;
  }

  /**
   * データベースから削除
   */
  async delete() {
    if (!this.id) {
      throw new Error('IDが設定されていません');
    }

    const db = getDatabase();
    
    // トランザクション内で関連データも削除
    await db.runAsync('BEGIN TRANSACTION');
    
    try {
      // 関連する書籍-コレクション関係を削除
      await db.runAsync('DELETE FROM book_collections WHERE collection_id = ?', [this.id]);
      
      // コレクション自体を削除
      const result = await db.runAsync('DELETE FROM collections WHERE id = ?', [this.id]);
      
      await db.runAsync('COMMIT');
      
      return result.changes > 0;
    } catch (error) {
      await db.runAsync('ROLLBACK');
      throw error;
    }
  }

  /**
   * 書籍をコレクションに追加
   */
  async addBook(bookId) {
    if (!this.id) {
      throw new Error('コレクションIDが設定されていません');
    }

    const db = getDatabase();
    
    try {
      await db.runAsync(`
        INSERT INTO book_collections (collection_id, book_id)
        VALUES (?, ?)
      `, [this.id, bookId]);
      
      return true;
    } catch (error) {
      // 重複エラーまたは外部キー制約エラーの場合
      if (error.code === 'SQLITE_CONSTRAINT') {
        return false;
      }
      throw error;
    }
  }

  /**
   * 書籍をコレクションから削除
   */
  async removeBook(bookId) {
    if (!this.id) {
      throw new Error('コレクションIDが設定されていません');
    }

    const db = getDatabase();
    const result = await db.runAsync(`
      DELETE FROM book_collections 
      WHERE collection_id = ? AND book_id = ?
    `, [this.id, bookId]);
    
    return result.changes > 0;
  }

  /**
   * コレクション内の書籍取得
   */
  async getBooks(options = {}) {
    if (!this.id) {
      throw new Error('コレクションIDが設定されていません');
    }

    const db = getDatabase();
    const { limit, offset, orderBy = 'bc.added_at DESC' } = options;
    
    let sql = `
      SELECT b.*, bc.added_at as collection_added_at
      FROM books b
      INNER JOIN book_collections bc ON b.id = bc.book_id
      WHERE bc.collection_id = ?
    `;
    const params = [this.id];
    
    if (orderBy) {
      sql += ` ORDER BY ${orderBy}`;
    }
    
    if (limit) {
      sql += ' LIMIT ?';
      params.push(limit);
      
      if (offset) {
        sql += ' OFFSET ?';
        params.push(offset);
      }
    }

    const rows = await db.allAsync(sql, params);
    
    // Bookモデルのインスタンスを作成し、collection_added_atを追加
    const { Book } = await import('./Book.js');
    return rows.map(row => {
      const { collection_added_at, ...bookData } = row;
      const book = new Book(bookData);
      book.collection_added_at = collection_added_at;
      return book;
    });
  }

  /**
   * コレクション内の書籍数取得
   */
  async getBookCount() {
    if (!this.id) {
      return 0;
    }

    const db = getDatabase();
    const result = await db.getAsync(`
      SELECT COUNT(*) as count 
      FROM book_collections 
      WHERE collection_id = ?
    `, [this.id]);
    
    return result.count;
  }

  /**
   * 書籍がコレクションに含まれているかチェック
   */
  async hasBook(bookId) {
    if (!this.id) {
      return false;
    }

    const db = getDatabase();
    const result = await db.getAsync(`
      SELECT id FROM book_collections 
      WHERE collection_id = ? AND book_id = ?
    `, [this.id, bookId]);
    
    return !!result;
  }

  /**
   * JSONオブジェクトに変換
   */
  toJSON() {
    return { ...this };
  }

  // === 静的メソッド ===

  /**
   * 全コレクション取得
   */
  static async findAll(options = {}) {
    const db = getDatabase();
    const { limit, offset, orderBy = 'name ASC' } = options;
    
    let sql = 'SELECT * FROM collections';
    const params = [];
    
    if (orderBy) {
      sql += ` ORDER BY ${orderBy}`;
    }
    
    if (limit) {
      sql += ' LIMIT ?';
      params.push(limit);
      
      if (offset) {
        sql += ' OFFSET ?';
        params.push(offset);
      }
    }

    const rows = await db.allAsync(sql, params);
    return rows.map(row => new Collection(row));
  }

  /**
   * IDでコレクション取得
   */
  static async findById(id) {
    const db = getDatabase();
    const row = await db.getAsync('SELECT * FROM collections WHERE id = ?', [id]);
    
    return row ? new Collection(row) : null;
  }

  /**
   * 名前でコレクション検索
   */
  static async findByName(name) {
    const db = getDatabase();
    const row = await db.getAsync('SELECT * FROM collections WHERE name = ?', [name]);
    
    return row ? new Collection(row) : null;
  }

  /**
   * 名前での部分一致検索
   */
  static async search(query, options = {}) {
    const db = getDatabase();
    const { limit = 50 } = options;
    
    const sql = `
      SELECT * FROM collections 
      WHERE name LIKE ? OR description LIKE ?
      ORDER BY name ASC LIMIT ?
    `;

    const rows = await db.allAsync(sql, [`%${query}%`, `%${query}%`, limit]);
    return rows.map(row => new Collection(row));
  }

  /**
   * 書籍数付きでコレクション取得
   */
  static async findAllWithBookCount() {
    const db = getDatabase();
    
    const sql = `
      SELECT c.*, COUNT(bc.book_id) as book_count
      FROM collections c
      LEFT JOIN book_collections bc ON c.id = bc.collection_id
      GROUP BY c.id
      ORDER BY c.name ASC
    `;

    const rows = await db.allAsync(sql);
    return rows.map(row => {
      const { book_count, ...collectionData } = row;
      const collection = new Collection(collectionData);
      collection.book_count = book_count;
      return collection;
    });
  }

  /**
   * 統計情報取得
   */
  static async getStats() {
    const db = getDatabase();
    
    const totalCollections = await db.getAsync('SELECT COUNT(*) as count FROM collections');
    const avgBooksPerCollection = await db.getAsync(`
      SELECT AVG(book_count) as avg_books
      FROM (
        SELECT COUNT(bc.book_id) as book_count
        FROM collections c
        LEFT JOIN book_collections bc ON c.id = bc.collection_id
        GROUP BY c.id
      )
    `);
    
    return {
      total: totalCollections.count,
      averageBooksPerCollection: Math.round(avgBooksPerCollection.avg_books || 0)
    };
  }
}