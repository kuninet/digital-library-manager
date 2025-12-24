-- 追加の制約とインデックスの作成

-- プラットフォーム値の制約（CHECK制約）
-- SQLiteではCHECK制約をALTER TABLEで追加できないため、
-- アプリケーションレベルでバリデーションを行う

-- 複合インデックスの追加（検索性能向上）
CREATE INDEX idx_books_platform_platform_id ON books(platform, platform_id);
CREATE INDEX idx_books_title_authors ON books(title, authors);
CREATE INDEX idx_books_created_at ON books(created_at DESC);
CREATE INDEX idx_collections_name ON collections(name);

-- 全文検索用のインデックス（SQLite FTS5を使用）
-- 後のタスクで検索機能実装時に使用
CREATE VIRTUAL TABLE books_fts USING fts5(
    title, 
    authors, 
    description,
    content='books',
    content_rowid='id'
);

-- FTSテーブルの初期データ投入用トリガー
CREATE TRIGGER books_fts_insert AFTER INSERT ON books BEGIN
    INSERT INTO books_fts(rowid, title, authors, description) 
    VALUES (new.id, new.title, new.authors, new.description);
END;

CREATE TRIGGER books_fts_delete AFTER DELETE ON books BEGIN
    INSERT INTO books_fts(books_fts, rowid, title, authors, description) 
    VALUES('delete', old.id, old.title, old.authors, old.description);
END;

CREATE TRIGGER books_fts_update AFTER UPDATE ON books BEGIN
    INSERT INTO books_fts(books_fts, rowid, title, authors, description) 
    VALUES('delete', old.id, old.title, old.authors, old.description);
    INSERT INTO books_fts(rowid, title, authors, description) 
    VALUES (new.id, new.title, new.authors, new.description);
END;