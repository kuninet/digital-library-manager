-- 書籍テーブルの作成
CREATE TABLE books (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT NOT NULL,
    authors TEXT NOT NULL,
    platform TEXT NOT NULL,
    platform_id TEXT,           -- ASIN, ISBN等
    url TEXT,                   -- 読書用URL
    file_path TEXT,             -- ローカルファイルパス
    cover_url TEXT,             -- 書影URL
    cover_small TEXT,           -- 小サイズ書影
    cover_medium TEXT,          -- 中サイズ書影
    cover_large TEXT,           -- 大サイズ書影
    description TEXT,
    published_date DATE,
    purchase_date DATE,
    reading_progress INTEGER DEFAULT 0,
    metadata JSON,              -- 追加メタデータ
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- インデックスの作成
CREATE INDEX idx_books_title ON books(title);
CREATE INDEX idx_books_authors ON books(authors);
CREATE INDEX idx_books_platform ON books(platform);
CREATE INDEX idx_books_platform_id ON books(platform_id);