# 設計書: デジタルライブラリ

## 概要

デジタルライブラリは、複数のプラットフォーム（Kindle、Apple Books、BOOK WALKER、ローカルファイル）に散在する電子書籍を統合管理するWebアプリケーションです。Node.js + Express.jsをバックエンド、Vue.js 3をフロントエンドとして、SQLiteデータベースを使用したシンプルな構成で実装します。

## アーキテクチャ

### システム構成

```mermaid
graph TB
    subgraph "フロントエンド"
        A[Vue.js 3 SPA]
        B[Vue Router]
        C[Pinia Store]
    end
    
    subgraph "バックエンド"
        D[Express.js REST API]
        E[ミドルウェア層]
        F[サービス層]
    end
    
    subgraph "データ層"
        G[SQLite Database]
        H[ファイルストレージ]
    end
    
    subgraph "外部API"
        I[Amazon Product API]
        J[Google Books API]
        K[Kindle Cloud Reader]
        L[macOS Kindle App DB]
        M[macOS Apple Books DB]
    end
    
    A --> D
    D --> F
    F --> G
    F --> H
    F --> I
    F --> J
    F --> K
    F --> L
    F --> M
```

### 技術スタック

**フロントエンド:**
- Vue.js 3 (Composition API)
- Vue Router 4 (SPA routing)
- Pinia (状態管理)
- Axios (HTTP client)
- Tailwind CSS (スタイリング)
- Vite (ビルドツール)

**バックエンド:**
- Node.js 18+
- Express.js 4 (Web framework)
- SQLite3 / better-sqlite3 (データベース)
- Multer (ファイルアップロード)
- pdf-parse (PDFメタデータ抽出)
- epub2 (EPUBメタデータ抽出)
- kindle-title-exporter (Kindleデータ抽出)
- bplist-parser (Apple plistデータ解析)
- sharp (画像処理)
- axios (外部API通信)

**開発ツール:**
- ESLint + Prettier (コード品質)
- Jest (ユニットテスト)
- fast-check (プロパティベーステスト)
- nodemon (開発サーバー)

## コンポーネントとインターフェース

### RESTful API エンドポイント

```
# 書籍管理
GET    /api/books              # 書籍一覧取得
POST   /api/books              # 書籍登録
GET    /api/books/:id          # 書籍詳細取得
PUT    /api/books/:id          # 書籍更新
DELETE /api/books/:id          # 書籍削除
PUT    /api/books/:id/favorite # お気に入り状態切り替え

# コレクション管理
GET    /api/collections        # コレクション一覧取得
POST   /api/collections        # コレクション作成
GET    /api/collections/:id    # コレクション詳細取得
PUT    /api/collections/:id    # コレクション更新
DELETE /api/collections/:id    # コレクション削除

# インポート機能
POST   /api/import/kindle      # Kindleライブラリインポート
GET    /api/import/kindle/preview # Kindleインポートプレビュー
POST   /api/import/apple-books # Apple Booksインポート
POST   /api/import/bookwalker  # BOOK WALKERインポート
POST   /api/import/csv         # CSVインポート
POST   /api/import/scan-folder # フォルダスキャン

# 書影管理
GET    /api/covers/:id         # 書影取得
POST   /api/covers/fetch       # 書影自動取得
PUT    /api/covers/:id         # 書影更新

# 検索機能
GET    /api/search             # 書籍検索
GET    /api/search/filters     # フィルタオプション取得
GET    /api/books/favorites    # お気に入り書籍一覧取得
```

### フロントエンドコンポーネント構成

```
frontend/src/
├── components/
│   ├── BookGrid.vue          # 書影一覧表示（グリッドビュー）
│   ├── BookList.vue          # 書籍一覧表示（リストビュー）
│   ├── BookCard.vue          # 書籍カード
│   ├── BookListItem.vue      # リストビュー書籍アイテム
│   ├── BookDetail.vue        # 書籍詳細
│   ├── BookActionMenu.vue    # 三点ボタンメニュー
│   ├── SearchBar.vue         # 検索バー
│   ├── FilterPanel.vue       # フィルタパネル
│   ├── ViewToggle.vue        # グリッド/リストビュー切り替え
│   ├── FavoriteButton.vue    # お気に入りボタン
│   ├── CollectionManager.vue # コレクション管理
│   ├── ImportWizard.vue      # インポートウィザード
│   └── CoverImage.vue        # 書影表示コンポーネント
├── views/
│   ├── Home.vue              # メイン画面
│   ├── Collections.vue       # コレクション画面
│   ├── Import.vue            # インポート画面
│   └── Settings.vue          # 設定画面
├── stores/
│   ├── books.js              # 書籍状態管理
│   ├── collections.js        # コレクション状態管理
│   ├── import.js             # インポート状態管理
│   └── ui.js                 # UI状態管理
└── services/
    ├── api.js                # API通信
    ├── bookService.js        # 書籍関連API
    ├── importService.js      # インポート関連API
    └── coverService.js       # 書影関連API
```

### バックエンドサービス構成

```
src/
├── controllers/
│   ├── bookController.js     # 書籍CRUD操作
│   ├── collectionController.js # コレクション操作
│   ├── importController.js   # インポート処理
│   ├── coverController.js    # 書影処理
│   ├── searchController.js   # 検索処理
│   └── fileScanController.js # ファイルスキャン
├── services/
│   ├── bookService.js        # 書籍ビジネスロジック
│   ├── kindleImportService.js # Kindleインポートロジック
│   ├── appleBooksImportService.js # Apple Booksインポート
│   ├── bookwalkerImportService.js # BOOK WALKERインポート
│   ├── fileScanService.js    # ファイルスキャンロジック
│   ├── coverService.js       # 書影取得ロジック
│   └── metadataService.js    # メタデータ抽出
├── models/
│   ├── Book.js               # 書籍モデル
│   └── Collection.js         # コレクションモデル
├── database/
│   ├── connection.js         # DB接続
│   ├── migrate.js            # マイグレーション実行
│   └── migrations/           # マイグレーションファイル
└── middleware/
    ├── errorHandler.js       # エラーハンドリング
    ├── validation.js         # バリデーション
    └── cors.js               # CORS設定
```

## データモデル

### 書籍テーブル (books)

```sql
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
    is_favorite BOOLEAN DEFAULT 0,  -- お気に入りフラグ
    metadata JSON,              -- 追加メタデータ
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);
```

### コレクションテーブル (collections)

```sql
CREATE TABLE collections (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL UNIQUE,
    description TEXT,
    color TEXT DEFAULT '#3B82F6',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);
```

### 書籍-コレクション関連テーブル (book_collections)

```sql
CREATE TABLE book_collections (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    book_id INTEGER NOT NULL,
    collection_id INTEGER NOT NULL,
    added_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (book_id) REFERENCES books(id) ON DELETE CASCADE,
    FOREIGN KEY (collection_id) REFERENCES collections(id) ON DELETE CASCADE,
    UNIQUE(book_id, collection_id)
);
```

### インデックス

```sql
CREATE INDEX idx_books_title ON books(title);
CREATE INDEX idx_books_authors ON books(authors);
CREATE INDEX idx_books_platform ON books(platform);
CREATE INDEX idx_books_platform_id ON books(platform_id);
CREATE INDEX idx_books_is_favorite ON books(is_favorite);
CREATE INDEX idx_book_collections_book_id ON book_collections(book_id);
CREATE INDEX idx_book_collections_collection_id ON book_collections(collection_id);
```

## 正確性プロパティ

*プロパティとは、システムの全ての有効な実行において真であるべき特性や動作のことです。これは人間が読める仕様と機械で検証可能な正確性保証の橋渡しとなります。*

### プロパティベーステスト用正確性プロパティ

以下のプロパティは、要件定義の受入基準から導出された、システムが満たすべき普遍的な規則です。

**プロパティ1: インポートAPI呼び出しの一貫性**
*全ての*インポート操作について、指定されたプラットフォーム（Kindle Cloud Reader、Apple Books DB、ローカルファイル）に対して適切なAPI呼び出しまたはデータアクセスが実行されること
**検証対象: 要件1.1, 2.1, 3.1**

**プロパティ2: メタデータ抽出の完全性**
*全ての*書籍データについて、プラットフォームに応じた必要なメタデータフィールド（タイトル、著者、プラットフォーム固有ID）が正しく抽出されること
**検証対象: 要件1.2, 2.2, 3.2**

**プロパティ3: 重複データの適切な処理**
*全ての*書籍データについて、同一識別子（ASIN、ISBN、ファイルパス）での重複登録時は既存データを更新し、新規作成しないこと
**検証対象: 要件1.3, 2.3, 3.4**

**プロパティ4: インポート処理結果の完全な報告**
*全ての*インポート処理について、成功件数、エラー件数、スキップ件数を含む詳細な結果が報告されること
**検証対象: 要件1.4, 2.5, 4.5**

**プロパティ5: 接続失敗時の代替手段提案**
*全ての*外部API接続失敗について、エラーメッセージと共に手動CSVアップロードなどの代替手段が提案されること
**検証対象: 要件1.5, 2.4**

**プロパティ6: CSVファイル形式の厳密な検証**
*全ての*アップロードファイルについて、CSV形式の検証が実行され、必要な列（タイトル、著者、プラットフォーム、URL）が識別されること
**検証対象: 要件4.1, 4.2**

**プロパティ7: 不正データの適切なスキップ処理**
*全ての*不完全なCSV行について、エラーログに記録してスキップし、処理を継続すること
**検証対象: 要件4.3**

**プロパティ8: 書影表示の一貫性**
*全ての*書籍について、書影と共にタイトル・著者が表示され、書影が存在しない場合はデフォルト画像が使用されること
**検証対象: 要件5.2, 5.3**

**プロパティ9: コレクション操作の完全性**
*全ての*コレクション操作について、作成時の名前保存、書籍追加時の関連付け保存、選択時の絞り込み表示が正しく実行されること
**検証対象: 要件6.1, 6.2, 6.3**

**プロパティ10: 多対多関連付けの許可**
*全ての*書籍について、複数のコレクションへの同時所属が許可され、全ての関連付けが保存されること
**検証対象: 要件6.4**

**プロパティ11: プラットフォーム別外部リンクの提供**
*全ての*書籍について、プラットフォームに応じた適切な外部リンク（Kindle Cloud Reader、BOOK WALKER Web、Apple Booksアプリ、ローカルファイルダウンロード）が提供されること
**検証対象: 要件7.1, 7.2, 7.3, 7.4**

**プロパティ12: 検索・フィルタ機能の正確性**
*全ての*検索キーワードとプラットフォームフィルタについて、タイトル・著者での部分一致検索と指定プラットフォームでの絞り込みが正しく実行されること
**検証対象: 要件8.1, 8.2**

**プロパティ13: 検索条件クリア時の全件表示**
*全ての*検索条件クリア操作について、全ての書籍が再表示されること
**検証対象: 要件8.4**

**プロパティ14: 書影自動取得の階層的フォールバック**
*全ての*書籍について、プラットフォーム固有API → Google Books API → デフォルト画像の順でフォールバック処理が実行されること
**検証対象: 要件9.1, 9.2, 9.4, 9.5**

**プロパティ15: 書影の複数サイズ保存**
*全ての*取得された書影について、小・中・大の複数サイズで保存され、表示用途に応じて使い分けられること
**検証対象: 要件9.6**

**プロパティ16: API制限時の適切なエラー処理**
*全ての*API制限エラーについて、エラーログ記録と再試行キューへの追加が実行されること
**検証対象: 要件9.7**

**プロパティ17: データ永続化の完全性**
*全ての*書籍データについて、データベースへの保存と再起動後の復元が正しく実行されること
**検証対象: 要件10.1, 10.2**

**プロパティ18: データベースエラー時の適切な処理**
*全ての*データベース接続エラーについて、エラーメッセージ表示と操作中断が実行されること
**検証対象: 要件10.3**

**プロパティ19: お気に入り機能の一貫性**
*全ての*お気に入り操作について、追加時のフラグ保存、削除時のフラグ削除、フィルタ時の正確な絞り込みが実行されること
**検証対象: 要件12.1, 12.2, 12.4**

**プロパティ20: リストビュー操作メニューの完全性**
*全ての*リストビュー書籍について、三点ボタンクリック時に適切な操作メニュー（お気に入り、コレクション追加、編集、削除）が表示されること
**検証対象: 要件13.1, 13.2**

**プロパティ21: ビュー切り替えの状態保持**
*全ての*ビュー切り替え操作について、グリッドビューとリストビュー間で書籍データと選択状態が正しく保持されること
**検証対象: 要件13.8**

**プロパティ22: リストビュー日付表示の順序**
*全ての*リストビュー表示について、発行年月、購入年月、追加日の順で日付情報が正しく表示されること
**検証対象: 要件13.2**

**プロパティ23: BOOK WALKERデータ抽出の完全性**
*全ての*BOOK WALKERブックマークレット実行について、タイトル、著者、価格、購入日、書影URLが正しく抽出されること
**検証対象: 要件14.1, 14.2, 14.3**

## エラーハンドリング

### エラー分類と対応

**1. 外部API エラー**
- Amazon Product Advertising API制限
- Google Books API制限  
- Kindle Cloud Reader接続失敗
- 対応: 指数バックオフによる再試行、代替手段の提案

**2. ファイルシステムエラー**
- ファイルアクセス権限不足
- ファイル形式不正
- ディスク容量不足
- Kindleデータベースアクセス失敗
- Apple Booksデータベースアクセス失敗
- 対応: 詳細なエラーメッセージ、処理継続可能な場合はスキップ、フォールバック方式の提供

**3. データベースエラー**
- 接続失敗
- 制約違反
- トランザクション失敗
- 対応: ロールバック、エラーログ記録、ユーザーへの通知

**4. バリデーションエラー**
- 必須項目不足
- 形式不正
- 重複データ
- 対応: 詳細なバリデーションメッセージ、部分的な処理継続

**5. 文字エンコーディングエラー**
- Kindleデータベースの文字化け
- PDFメタデータの文字化け
- 対応: 文字化け検出とクリーンアップ、デフォルト値の使用

### エラーログ形式

```json
{
  "timestamp": "2024-12-30T10:30:00Z",
  "level": "ERROR",
  "component": "KindleImportService",
  "operation": "kindle_import",
  "error_code": "DATABASE_ACCESS_FAILED",
  "message": "Kindle database access failed, falling back to mock data",
  "details": {
    "database_path": "/Users/user/Library/Containers/com.amazon.Lassen/Data/Library/Protected/BookData.sqlite",
    "fallback_method": "mock_data",
    "affected_books": 0
  },
  "user_id": null,
  "request_id": "req_123456"
}
```

## テスト戦略

### デュアルテストアプローチ

**ユニットテスト:**
- 特定の例とエッジケースの検証
- コンポーネント間の統合ポイント
- エラー条件の処理
- 各モジュールの基本機能
- 文字化け処理の検証
- ファイルアクセス権限エラーの処理

**プロパティベーステスト:**
- 全入力に対する普遍的プロパティの検証
- ランダム化による包括的な入力カバレッジ
- 最小100回の反復実行
- 各プロパティは設計書のプロパティ番号と対応

### プロパティテスト設定

**使用ライブラリ:** fast-check (JavaScript/Node.js用プロパティベーステストライブラリ)

**テストタグ形式:**
```javascript
// Feature: digital-library-management, Property 1: インポートAPI呼び出しの一貫性
test('Property 1: Import API call consistency', () => {
  fc.assert(fc.property(
    fc.constantFrom('kindle', 'apple-books', 'local-files'),
    fc.record({
      title: fc.string(),
      authors: fc.array(fc.string()),
      platformId: fc.string()
    }),
    (platform, bookData) => {
      const result = performImport(platform, bookData);
      return result.apiCalled && result.platform === platform;
    }
  ), { numRuns: 100 });
});
```

**テスト実行設定:**
- 各プロパティテスト: 最小100回反復
- ランダムシード固定によるテスト再現性
- 失敗時の反例自動保存
- CI/CDパイプラインでの自動実行

### 特殊テストケース

**Kindleインポートテスト:**
- 複数のフォールバック方式（library、fallback、legacy）のテスト
- 文字化けデータの処理テスト
- モックデータ生成の一貫性テスト

**Apple Booksインポートテスト:**
- macOSデータベースアクセステスト
- plistデータ解析テスト

**ローカルファイルスキャンテスト:**
- 再帰的フォルダスキャンテスト
- PDF/EPUBメタデータ抽出テスト
- ファイル権限エラー処理テスト