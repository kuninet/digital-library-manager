import sqlite3 from 'sqlite3';
import { promisify } from 'util';
import fs from 'fs/promises';
import path from 'path';

const DATABASE_PATH = process.env.DATABASE_PATH || './data/digital-library.db';

let db = null;

/**
 * SQLiteデータベース接続を初期化
 */
export async function initializeDatabase() {
  try {
    // データディレクトリの作成
    const dataDir = path.dirname(DATABASE_PATH);
    await fs.mkdir(dataDir, { recursive: true });

    // データベース接続
    db = new sqlite3.Database(DATABASE_PATH);
    
    // Promiseベースのメソッドを追加
    db.runAsync = function(sql, params = []) {
      return new Promise((resolve, reject) => {
        db.run(sql, params, function(err) {
          if (err) {
            reject(err);
          } else {
            resolve({ lastID: this.lastID, changes: this.changes });
          }
        });
      });
    };
    
    db.getAsync = promisify(db.get.bind(db));
    db.allAsync = promisify(db.all.bind(db));

    // 外部キー制約を有効化
    await db.runAsync('PRAGMA foreign_keys = ON');
    
    // マイグレーション実行
    await runMigrations();
    
    console.log('✅ データベース初期化完了');
    return db;
  } catch (error) {
    console.error('❌ データベース初期化エラー:', error);
    throw error;
  }
}

/**
 * データベース接続を取得
 */
export function getDatabase() {
  if (!db) {
    throw new Error('データベースが初期化されていません');
  }
  return db;
}

/**
 * マイグレーション実行
 */
async function runMigrations() {
  try {
    // マイグレーションテーブルの作成
    await db.runAsync(`
      CREATE TABLE IF NOT EXISTS migrations (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        filename TEXT NOT NULL UNIQUE,
        executed_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // マイグレーションファイルの読み込みと実行
    const migrationsDir = path.join(process.cwd(), 'src/database/migrations');
    
    try {
      const files = await fs.readdir(migrationsDir);
      const migrationFiles = files
        .filter(file => file.endsWith('.sql'))
        .sort();

      for (const file of migrationFiles) {
        // 実行済みチェック
        const executed = await db.getAsync(
          'SELECT id FROM migrations WHERE filename = ?',
          [file]
        );

        if (!executed) {
          console.log(`📄 マイグレーション実行中: ${file}`);
          
          const migrationPath = path.join(migrationsDir, file);
          const sql = await fs.readFile(migrationPath, 'utf8');
          
          // トランザクション内でマイグレーション実行
          await db.runAsync('BEGIN TRANSACTION');
          try {
            await db.runAsync(sql);
            await db.runAsync(
              'INSERT INTO migrations (filename) VALUES (?)',
              [file]
            );
            await db.runAsync('COMMIT');
            console.log(`✅ マイグレーション完了: ${file}`);
          } catch (error) {
            await db.runAsync('ROLLBACK');
            throw error;
          }
        }
      }
    } catch (error) {
      if (error.code === 'ENOENT') {
        console.log('📁 マイグレーションディレクトリを作成します');
        await fs.mkdir(migrationsDir, { recursive: true });
      } else {
        throw error;
      }
    }
  } catch (error) {
    console.error('❌ マイグレーション実行エラー:', error);
    throw error;
  }
}

/**
 * データベース接続を閉じる
 */
export function closeDatabase() {
  if (db) {
    db.close((err) => {
      if (err) {
        console.error('❌ データベース接続終了エラー:', err);
      } else {
        console.log('✅ データベース接続を終了しました');
      }
    });
    db = null;
  }
}

// プロセス終了時のクリーンアップ
process.on('SIGINT', closeDatabase);
process.on('SIGTERM', closeDatabase);