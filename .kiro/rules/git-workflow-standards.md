# Git ワークフロー標準

## ブランチ命名規則

### メインブランチ
- `main`: 本番環境用の安定版
- `develop`: 開発統合ブランチ

### フィーチャーブランチ
- `feature/<機能名>`: 新機能開発
- `bugfix/<バグ修正名>`: バグ修正
- `hotfix/<緊急修正名>`: 本番緊急修正
- `refactor/<リファクタリング名>`: コードリファクタリング

例: `feature/user-authentication`, `bugfix/login-error`

## コミットメッセージ規則

### フォーマット
```
<type>(<scope>): <subject>

<body>

<footer>
```

### タイプ
- `feat`: 新機能
- `fix`: バグ修正
- `docs`: ドキュメント更新
- `style`: コードフォーマット
- `refactor`: リファクタリング
- `test`: テスト追加・修正
- `chore`: ビルド・設定変更

### 例
```
feat(auth): ユーザー認証機能を追加

- JWT トークンベースの認証を実装
- ログイン・ログアウト機能を追加
- セッション管理を実装

Closes #123
```

## マージワークフロー

### プルリクエスト要件
1. フィーチャーブランチから `develop` へのPR作成
2. コードレビュー必須（最低1名）
3. CI/CDパイプライン通過必須
4. コンフリクト解決済み

### マージ戦略
- `develop` ← フィーチャーブランチ: Squash and merge
- `main` ← `develop`: Merge commit
- `main` ← `hotfix`: Merge commit

## Kiro ガイドライン

### ブランチ作成時
```bash
# 新機能開発開始時
git checkout develop
git pull origin develop
git checkout -b feature/<機能名>
```

### コミット実行時
```bash
# 適切なコミットメッセージでコミット
git add .
git commit -m "feat(<scope>): <変更内容の説明>"
```

### プルリクエスト作成前
```bash
# 最新のdevelopブランチと同期
git checkout develop
git pull origin develop
git checkout feature/<機能名>
git rebase develop
```

### マージ後のクリーンアップ
```bash
# マージ済みブランチの削除
git checkout develop
git pull origin develop
git branch -d feature/<機能名>
git push origin --delete feature/<機能名>
```

## 禁止事項
- `main` ブランチへの直接コミット
- コミットメッセージなしのコミット
- レビューなしのマージ
- 大きすぎるコミット（複数の機能を含む）
