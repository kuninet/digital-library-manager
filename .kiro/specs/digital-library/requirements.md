# 要件定義書

## はじめに

デジタルライブラリは、複数のプラットフォーム（Amazon Kindle、BOOK WALKER、Apple iBooks、ローカルファイル）に散在する電子書籍を統合管理するWebアプリケーションです。書影による視覚的な一覧表示と、フォルダ機能による整理を通じて、電子書籍の管理と重複購入の防止を実現します。

## 用語集

- **System**: デジタルライブラリシステム
- **User**: システムを利用するユーザー
- **Book**: 電子書籍（Kindle、BOOK WALKER、Apple iBooks、PDFファイル、EPUBファイルを含む）
- **Cover_Image**: 書影（本の表紙画像）
- **Collection**: ユーザーが作成する書籍のグループ（フォルダ的な機能）
- **Platform**: 電子書籍の提供元（Kindle、BOOK WALKER、Apple iBooks、Local Files）

## 要件

### 要件1: Kindleライブラリインポート機能

**ユーザーストーリー:** ユーザーとして、Kindleの蔵書一覧を自動的にインポートしたい。手動入力では現実的でないため、Kindle Cloud Readerから書籍データを取得できるようにしたい。

#### 受入基準

1. WHEN ユーザーがKindleインポート機能を実行する THEN THE System SHALL Kindle Cloud ReaderのAPIを使用して書籍一覧を取得する
2. WHEN Kindle書籍データを取得する THEN THE System SHALL ASIN、タイトル、著者、書影URL、読書進捗を抽出する
3. WHEN 同じASINの書籍が既に存在する THEN THE System SHALL 既存データを更新する
4. WHEN インポートが完了する THEN THE System SHALL インポート結果（成功件数、エラー件数）を表示する
5. IF Kindle Cloud Readerへの接続に失敗する THEN THE System SHALL エラーメッセージを表示し、手動CSVアップロード機能を提案する

### 要件2: Apple Booksライブラリインポート機能

**ユーザーストーリー:** ユーザーとして、Apple Booksの蔵書一覧を自動的にインポートしたい。macOSのローカルデータベースから書籍情報を取得できるようにしたい。

#### 受入基準

1. WHEN ユーザーがApple Booksインポート機能を実行する THEN THE System SHALL macOSのiBooksデータベースファイルを読み取る
2. WHEN Apple Books書籍データを取得する THEN THE System SHALL タイトル、著者、ISBN、書影パス、購入日を抽出する
3. WHEN 同じISBNの書籍が既に存在する THEN THE System SHALL 既存データを更新する
4. IF iBooksデータベースファイルが見つからない THEN THE System SHALL 手動CSVアップロード機能を提案する
5. WHEN インポートが完了する THEN THE System SHALL インポート結果を表示する

### 要件3: ローカルファイル自動スキャン機能

**ユーザーストーリー:** ユーザーとして、指定したフォルダ内のPDF・EPUBファイルを自動的にスキャンして登録したい。手動でファイルを一つずつ登録するのは現実的でないため。

#### 受入基準

1. WHEN ユーザーがスキャン対象フォルダを指定する THEN THE System SHALL そのフォルダとサブフォルダを再帰的にスキャンする
2. WHEN PDF・EPUBファイルを発見する THEN THE System SHALL ファイルのメタデータ（タイトル、著者、作成日）を抽出する
3. WHEN 書影が埋め込まれている場合 THE System SHALL 書影を抽出して保存する
4. WHEN 同じファイルパスの書籍が既に存在する THEN THE System SHALL 更新日時を比較して新しい場合のみ更新する
5. WHEN スキャンが完了する THEN THE System SHALL 発見されたファイル数と登録件数を表示する
6. IF ファイルアクセス権限がない場合 THEN THE System SHALL エラーメッセージを表示し、スキップして続行する

### 要件4: CSVインポート機能

**ユーザーストーリー:** ユーザーとして、BOOK WALKERなど自動インポートに対応していないプラットフォームの書籍をCSVファイルでインポートしたい。手動でエクスポートしたデータを効率的に登録できるようにしたい。

#### 受入基準

1. WHEN ユーザーがCSVファイルをアップロードする THEN THE System SHALL ファイル形式を検証する
2. WHEN CSVデータを解析する THEN THE System SHALL タイトル、著者、プラットフォーム、URLの列を識別する
3. WHEN 必須項目が不足している行がある THEN THE System SHALL エラー行をスキップし、ログに記録する
4. WHEN インポート処理を実行する THEN THE System SHALL 重複チェックを行い、新規データのみを登録する
5. WHEN インポートが完了する THEN THE System SHALL 成功件数、スキップ件数、エラー詳細を表示する

### 要件5: 書影一覧表示機能

**ユーザーストーリー:** ユーザーとして、登録した電子書籍を書影で一覧表示したい。文字だけでは内容が分からないため、視覚的に確認できるようにしたい。

#### 受入基準

1. WHEN ユーザーがメイン画面にアクセスする THEN THE System SHALL 登録済み書籍の書影を一覧表示する
2. WHEN 書影一覧を表示する THEN THE System SHALL 各書影にタイトルと著者を併記する
3. WHEN 書影が取得できない場合 THEN THE System SHALL デフォルトの書影画像を表示する
4. WHEN 書影をクリックする THEN THE System SHALL 書籍の詳細情報を表示する

### 要件6: コレクション管理機能

**ユーザーストーリー:** ユーザーとして、電子書籍をフォルダ的にグループ化したい。シリーズものや同じジャンルの本をまとめて管理できるようにしたい。

#### 受入基準

1. WHEN ユーザーがコレクションを作成する THEN THE System SHALL コレクション名を保存する
2. WHEN 書籍をコレクションに追加する THEN THE System SHALL 書籍とコレクションの関連付けを保存する
3. WHEN コレクションを選択する THEN THE System SHALL そのコレクションに属する書籍のみを表示する
4. WHEN 書籍を複数のコレクションに追加する THEN THE System SHALL 複数の関連付けを許可する

### 要件7: 外部リンク機能

**ユーザーストーリー:** ユーザーとして、書影一覧から実際の電子書籍を読みたい。各プラットフォームの読書アプリやWebサービスに直接アクセスできるようにしたい。

#### 受入基準

1. WHEN Kindle書籍の詳細を表示する THEN THE System SHALL Kindle Cloud Readerへのリンクを提供する
2. WHEN BOOK WALKER書籍の詳細を表示する THEN THE System SHALL BOOK WALKER Webへのリンクを提供する
3. WHEN Apple iBooks書籍の詳細を表示する THEN THE System SHALL Apple iBooksアプリへのリンクを提供する
4. WHEN ローカルファイルの詳細を表示する THEN THE System SHALL ファイルダウンロードリンクを提供する

### 要件8: 検索・フィルタ機能

**ユーザーストーリー:** ユーザーとして、大量の電子書籍から目的の本を素早く見つけたい。タイトル、著者、プラットフォームで絞り込みができるようにしたい。

#### 受入基準

1. WHEN ユーザーが検索キーワードを入力する THEN THE System SHALL タイトルと著者で部分一致検索を実行する
2. WHEN プラットフォームフィルタを選択する THEN THE System SHALL 指定されたプラットフォームの書籍のみを表示する
3. WHEN 検索結果が0件の場合 THEN THE System SHALL 「該当する書籍が見つかりません」メッセージを表示する
4. WHEN 検索条件をクリアする THEN THE System SHALL 全ての書籍を再表示する

### 要件10: 書影自動取得機能

**ユーザーストーリー:** ユーザーとして、登録した電子書籍の書影を自動的に取得したい。手動で書影を設定するのは現実的でないため、各種APIやファイルから自動取得できるようにしたい。

#### 受入基準

1. WHEN Kindle書籍をインポートする THEN THE System SHALL ASINを使用してAmazon Product Advertising APIから書影を取得する
2. WHEN Apple Books書籍をインポートする THEN THE System SHALL ISBNを使用してGoogle Books APIから書影を取得する
3. WHEN ローカルPDF・EPUBファイルをスキャンする THEN THE System SHALL ファイル内の埋め込み書影を抽出する
4. WHEN 書影が取得できない場合 THEN THE System SHALL タイトルと著者でGoogle Books APIを検索し、一致する書籍の書影を取得する
5. WHEN 全ての方法で書影が取得できない場合 THEN THE System SHALL デフォルトの書影画像を使用する
6. WHEN 書影を取得する THEN THE System SHALL 複数サイズ（小、中、大）で保存し、表示用途に応じて使い分ける
7. IF API制限に達した場合 THEN THE System SHALL エラーログを記録し、後で再試行するためのキューに追加する

### 要件11: データ永続化機能

**ユーザーストーリー:** システム管理者として、ユーザーが登録した書籍データを永続的に保存したい。アプリケーションの再起動後もデータが保持されるようにしたい。

#### 受入基準

1. WHEN 書籍データを保存する THEN THE System SHALL データベースに永続化する
2. WHEN アプリケーションを再起動する THEN THE System SHALL 保存済みデータを復元する
3. WHEN データベース接続エラーが発生する THEN THE System SHALL エラーメッセージを表示し、操作を中断する
4. WHEN データの整合性チェックを実行する THEN THE System SHALL 不正なデータを検出し、ログに記録する