import { getDatabase } from '../database/connection.js';

/**
 * 書籍モデルクラス
 * データベース操作とバリデーションを提供
 */
export class Book {
  constructor(data = {}) {
    this.id = data.id || null;
    this.title = data.title || '';
    this.authors = data.authors || '';
    this.platform = data.platform || '';
    this.platform_id = data.platform_id || null;
    this.url = data.url || null;
    this.file_path = data.file_path || null;
    this.cover_url = data.cover_url || null;
    this.cover_small = data.cover_small || null;
    this.cover_medium = data.cover_medium || null;
    this.cover_large = data.cover_large || null;
    this.description = data.description || null;
    this.published_date = data.published_date || null;
    this.purchase_date = data.purchase_date || null;
    this.reading_progress = data.reading_progress || 0;
    this.metadata = data.metadata || null;
    this.created_at = data.created_at || null;
    this.updated_at = data.updated_at || null;
  }

  /**
   * バリデーション実行
   */
  validate() {
    const errors = [];

    if (!this.title || this.title.trim().length === 0) {
      errors.push('タイトルは必須です');
    }

    if (!this.authors || this.authors.trim().length === 0) {
      errors.push('著者は必須です');
    }

    if (!this.platform || this.platform.trim().length === 0) {
      errors.push('プラットフォームは必須です');
    }

    // プラットフォーム値の検証
    const validPlatforms = ['kindle', 'apple-books', 'book-walker', 'local'];
    if (this.platform && !validPlatforms.includes(this.platform)) {
      errors.push(`プラットフォームは次のいずれかである必要があります: ${validPlatforms.join(', ')}`);
    }

    // 読書進捗の検証
    if (this.reading_progress < 0 || this.reading_progress > 100) {
      errors.push('読書進捗は0-100の範囲で入力してください');
    }

    // URLの検証（設定されている場合）
    if (this.url && !this.isValidUrl(this.url)) {
      errors.push('URLの形式が正しくありません');
    }

    return {
      isValid: errors.length === 0,
      errors
    };
  }

  /**
   * URL形式の検証
   */
  isValidUrl(string) {
    try {
      new URL(string);
      return true;
    } catch (_) {
      return false;
    }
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
        UPDATE books SET
          title = ?, authors = ?, platform = ?, platform_id = ?, url = ?,
          file_path = ?, cover_url = ?, cover_small = ?, cover_medium = ?, cover_large = ?,
          description = ?, published_date = ?, purchase_date = ?, reading_progress = ?,
          metadata = ?, updated_at = CURRENT_TIMESTAMP
        WHERE id = ?
      `, [
        this.title, this.authors, this.platform, this.platform_id, this.url,
        this.file_path, this.cover_url, this.cover_small, this.cover_medium, this.cover_large,
        this.description, this.published_date, this.purchase_date, this.reading_progress,
        this.metadata ? JSON.stringify(this.metadata) : null, this.id
      ]);
    } else {
      // 新規作成
      const result = await db.runAsync(`
        INSERT INTO books (
          title, authors, platform, platform_id, url, file_path,
          cover_url, cover_small, cover_medium, cover_large, description,
          published_date, purchase_date, reading_progress, metadata, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP)
      `, [
        this.title, this.authors, this.platform, this.platform_id, this.url,
        this.file_path, this.cover_url, this.cover_small, this.cover_medium, this.cover_large,
        this.description, this.published_date, this.purchase_date, this.reading_progress,
        this.metadata ? JSON.stringify(this.metadata) : null
      ]);
      
      this.id = result.lastID;
    }

    // 更新されたデータを取得
    const updated = await Book.findById(this.id);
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
    const result = await db.runAsync('DELETE FROM books WHERE id = ?', [this.id]);
    
    return result.changes > 0;
  }

  /**
   * JSONオブジェクトに変換
   */
  toJSON() {
    const obj = { ...this };
    
    // metadataがJSON文字列の場合はパース
    if (typeof obj.metadata === 'string') {
      try {
        obj.metadata = JSON.parse(obj.metadata);
      } catch (e) {
        obj.metadata = null;
      }
    }
    
    return obj;
  }

  // === 静的メソッド ===

  /**
   * 全書籍取得
   */
  static async findAll(options = {}) {
    const db = getDatabase();
    const { limit, offset, orderBy = 'created_at DESC' } = options;
    
    let sql = 'SELECT * FROM books';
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
    return rows.map(row => new Book(row));
  }

  /**
   * IDで書籍取得
   */
  static async findById(id) {
    const db = getDatabase();
    const row = await db.getAsync('SELECT * FROM books WHERE id = ?', [id]);
    
    return row ? new Book(row) : null;
  }

  /**
   * プラットフォームIDで書籍検索
   */
  static async findByPlatformId(platform, platformId) {
    const db = getDatabase();
    const row = await db.getAsync(
      'SELECT * FROM books WHERE platform = ? AND platform_id = ?',
      [platform, platformId]
    );
    
    return row ? new Book(row) : null;
  }

  /**
   * プラットフォームで書籍検索
   */
  static async findByPlatform(platform) {
    const db = getDatabase();
    const rows = await db.allAsync(
      'SELECT * FROM books WHERE platform = ? ORDER BY created_at DESC',
      [platform]
    );
    
    return rows.map(row => new Book(row));
  }

  /**
   * 検索（タイトル・著者での部分一致）
   */
  static async search(query, options = {}) {
    const db = getDatabase();
    const { platform, limit = 50 } = options;
    
    let sql = `
      SELECT * FROM books 
      WHERE (title LIKE ? OR authors LIKE ?)
    `;
    const params = [`%${query}%`, `%${query}%`];
    
    if (platform) {
      sql += ' AND platform = ?';
      params.push(platform);
    }
    
    sql += ' ORDER BY created_at DESC LIMIT ?';
    params.push(limit);

    const rows = await db.allAsync(sql, params);
    return rows.map(row => new Book(row));
  }

  /**
   * 全文検索（FTSを使用）
   */
  static async fullTextSearch(query, options = {}) {
    const db = getDatabase();
    const { limit = 50 } = options;
    
    const sql = `
      SELECT b.* FROM books b
      INNER JOIN books_fts fts ON b.id = fts.rowid
      WHERE books_fts MATCH ?
      ORDER BY rank LIMIT ?
    `;

    const rows = await db.allAsync(sql, [query, limit]);
    return rows.map(row => new Book(row));
  }

  /**
   * 統計情報取得
   */
  static async getStats() {
    const db = getDatabase();
    
    const totalBooks = await db.getAsync('SELECT COUNT(*) as count FROM books');
    const platformStats = await db.allAsync(`
      SELECT platform, COUNT(*) as count 
      FROM books 
      GROUP BY platform 
      ORDER BY count DESC
    `);
    
    return {
      total: totalBooks.count,
      byPlatform: platformStats
    };
  }

  /**
   * 全書籍削除
   */
  static async deleteAll() {
    const db = getDatabase();
    const result = await db.runAsync('DELETE FROM books');
    
    return result.changes;
  }
}