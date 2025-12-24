# コードコメントとドキュメント標準

## コードコメント規則

### 関数・メソッドコメント
```javascript
/**
 * ユーザー認証を実行する
 * @param {string} email - ユーザーのメールアドレス
 * @param {string} password - パスワード
 * @returns {Promise<Object>} 認証結果とトークン
 * @throws {AuthenticationError} 認証失敗時
 */
async function authenticateUser(email, password) {
    // 実装
}
```

### クラスコメント
```javascript
/**
 * ユーザー管理クラス
 * データベースとのやり取りとビジネスロジックを担当
 */
class UserManager {
    // 実装
}
```

### インラインコメント
```javascript
// 複雑なロジックの説明
const result = data
    .filter(item => item.status === 'active') // アクティブなアイテムのみ
    .map(item => transformData(item))         // データ変換
    .sort((a, b) => a.priority - b.priority); // 優先度順でソート
```

### TODOコメント
```javascript
// TODO: パフォーマンス最適化が必要 (Issue #456)
// FIXME: エラーハンドリングを改善 (Priority: High)
// NOTE: この実装は一時的なもの
```

## ドキュメント構造

### README.md 必須セクション

#### プロジェクト概要
```markdown
# プロジェクト名

## 概要
このプロジェクトの目的と主要機能の簡潔な説明

## 主要機能
- 機能1: 説明
- 機能2: 説明
- 機能3: 説明
```

#### 技術スタック
```markdown
## 技術スタック

### フロントエンド
- React 18.x
- TypeScript 5.x
- Tailwind CSS 3.x

### バックエンド
- Node.js 20.x
- Express 4.x
- PostgreSQL 15.x

### インフラ
- AWS Lambda
- Amazon RDS
- Amazon S3
```

#### セットアップ手順
```markdown
## セットアップ

### 前提条件
- Node.js 20.x以上
- npm 9.x以上
- PostgreSQL 15.x

### インストール
```bash
npm install
cp .env.example .env
npm run db:migrate
npm run dev
```

#### API ドキュメント
```markdown
## API エンドポイント

### 認証
- `POST /api/auth/login` - ユーザーログイン
- `POST /api/auth/logout` - ユーザーログアウト

### ユーザー管理
- `GET /api/users` - ユーザー一覧取得
- `POST /api/users` - ユーザー作成
```

### ディレクトリ構造ドキュメント
```markdown
## ディレクトリ構造

```
src/
├── components/     # Reactコンポーネント
├── pages/         # ページコンポーネント
├── hooks/         # カスタムフック
├── utils/         # ユーティリティ関数
├── types/         # TypeScript型定義
└── api/           # API関連
```

## Kiro ガイドライン

### コード生成時の要件
1. 全ての関数にJSDocコメントを追加
2. 複雑なロジックにはインラインコメントを追加
3. クラスと重要な変数に説明コメントを追加
4. TODOやFIXMEには課題番号を含める

### README作成・更新時の要件
1. プロジェクト概要セクションを必ず含める
2. 技術スタックを具体的なバージョンで記載
3. セットアップ手順を段階的に記載
4. 主要なAPIエンドポイントを文書化
5. ディレクトリ構造を図解で説明

### ドキュメント更新タイミング
- 新機能追加時: README の機能一覧を更新
- 依存関係変更時: 技術スタックセクションを更新
- API変更時: APIドキュメントを更新
- ディレクトリ構造変更時: 構造図を更新

## コメント品質基準

### 良いコメントの例
```javascript
// ユーザーの最終ログイン時間から30日経過をチェック
const isInactive = (lastLogin) => {
    const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
    return lastLogin < thirtyDaysAgo;
};
```

### 避けるべきコメント
```javascript
// 悪い例: コードの内容をそのまま説明
const result = a + b; // aとbを足す

// 良い例: なぜその処理が必要かを説明
const totalPrice = basePrice + tax; // 税込み価格を計算
```

## 多言語対応

### コメント言語
- 日本語: ビジネスロジックの説明
- 英語: 技術的な実装詳細（必要に応じて）

### README言語
- 日本語版: README.md
- 英語版: README.en.md（国際展開時）
