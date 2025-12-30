# デジタルライブラリ

複数のプラットフォーム（Kindle、Apple Books、BOOK WALKER、ローカルファイル）に散在する電子書籍を統合管理を目指すWebアプリケーションです。

## ⭐️まだまだ作成途中です....Mac kindleからのインポートまでです

## 特徴

- 📚 **統合管理**: 複数プラットフォームの電子書籍を一元管理
- 🔍 **自動インポート**: Kindle、Apple Books、ローカルファイルの自動取得
- 🖼️ **書影表示**: 視覚的な書籍一覧表示
- 📁 **コレクション**: フォルダ機能による書籍整理
- 🔗 **外部リンク**: 各プラットフォームでの読書へ直接アクセス
- 🔍 **検索・フィルタ**: 高速な書籍検索機能

## 技術スタック

### バックエンド
- Node.js 18+
- Express.js 4
- SQLite3
- pdf-parse (PDFメタデータ抽出)
- epub-metadata-parser (EPUBメタデータ抽出)

### フロントエンド
- Vue.js 3 (Composition API)
- Vue Router 4
- Pinia (状態管理)
- Tailwind CSS
- Vite (ビルドツール)

## セットアップ

### 前提条件
- Node.js 18以上
- npm または yarn

### インストール

1. リポジトリのクローン
```bash
git clone <repository-url>
cd digital-library
```

2. バックエンドの依存関係インストール
```bash
npm install
```

3. フロントエンドの依存関係インストール
```bash
cd frontend
npm install
cd ..
```

4. 環境設定
```bash
cp .env.example .env
# .envファイルを編集して必要な設定を行う
```

### 開発サーバーの起動

1. バックエンドサーバー起動
```bash
npm run dev
```

2. フロントエンドサーバー起動（別ターミナル）
```bash
cd frontend
npm run dev
```

3. ブラウザでアクセス
- フロントエンド: http://localhost:5173
- バックエンドAPI: http://localhost:3000/api

## プロジェクト構造

```
digital-library/
├── src/                    # バックエンドソースコード
│   ├── controllers/        # APIコントローラー
│   ├── services/          # ビジネスロジック
│   ├── database/          # データベース関連
│   ├── routes/            # APIルーティング
│   ├── middleware/        # ミドルウェア
│   └── server.js          # サーバーエントリーポイント
├── frontend/              # フロントエンドソースコード
│   ├── src/
│   │   ├── components/    # Vueコンポーネント
│   │   ├── views/         # ページコンポーネント
│   │   ├── services/      # API通信
│   │   └── router/        # ルーティング設定
│   └── package.json
├── data/                  # SQLiteデータベースファイル
├── uploads/               # アップロードファイル
└── package.json
```

## API エンドポイント

### 書籍管理
- `GET /api/books` - 書籍一覧取得
- `POST /api/books` - 書籍作成
- `GET /api/books/:id` - 書籍詳細取得
- `PUT /api/books/:id` - 書籍更新
- `DELETE /api/books/:id` - 書籍削除

### コレクション管理
- `GET /api/collections` - コレクション一覧取得
- `POST /api/collections` - コレクション作成
- `GET /api/collections/:id` - コレクション詳細取得
- `PUT /api/collections/:id` - コレクション更新
- `DELETE /api/collections/:id` - コレクション削除

### インポート機能（実装予定）
- `POST /api/import/kindle` - Kindleライブラリインポート
- `POST /api/import/apple-books` - Apple Booksインポート
- `POST /api/import/csv` - CSVファイルインポート
- `POST /api/import/scan-folder` - ローカルフォルダスキャン

## 開発状況

✅ **完了**
- [x] プロジェクト構造とコア設定
- [x] データベーススキーマ
- [x] 基本的なREST API
- [x] フロントエンド基本構造

🚧 **実装予定**
- [ ] ファイルメタデータ抽出機能
- [ ] 外部APIインポート機能
- [ ] 書影自動取得機能
- [ ] 検索・フィルタ機能
- [ ] フロントエンドUI実装

## ライセンス

MIT License
