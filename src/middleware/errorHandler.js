/**
 * 統一エラーハンドリングミドルウェア
 */
export function errorHandler(error, req, res, next) {
  console.error('❌ エラー発生:', {
    message: error.message,
    stack: error.stack,
    url: req.url,
    method: req.method,
    timestamp: new Date().toISOString()
  });

  // SQLiteエラーの処理
  if (error.code && error.code.startsWith('SQLITE_')) {
    return handleSQLiteError(error, res);
  }

  // バリデーションエラーの処理
  if (error.name === 'ValidationError') {
    return res.status(400).json({
      error: 'バリデーションエラー',
      message: error.message,
      details: error.details || null
    });
  }

  // ファイルシステムエラーの処理
  if (error.code === 'ENOENT') {
    return res.status(404).json({
      error: 'ファイルが見つかりません',
      message: error.message
    });
  }

  if (error.code === 'EACCES') {
    return res.status(403).json({
      error: 'ファイルアクセス権限がありません',
      message: error.message
    });
  }

  // デフォルトエラー
  const statusCode = error.statusCode || 500;
  const message = error.message || '内部サーバーエラーが発生しました';

  res.status(statusCode).json({
    error: statusCode === 500 ? '内部サーバーエラー' : 'エラー',
    message: message,
    ...(process.env.NODE_ENV === 'development' && { stack: error.stack })
  });
}

/**
 * SQLiteエラーの詳細処理
 */
function handleSQLiteError(error, res) {
  switch (error.code) {
    case 'SQLITE_CONSTRAINT_UNIQUE':
      return res.status(409).json({
        error: '重複エラー',
        message: '同じデータが既に存在します'
      });
    
    case 'SQLITE_CONSTRAINT_FOREIGNKEY':
      return res.status(400).json({
        error: '関連データエラー',
        message: '参照先のデータが存在しません'
      });
    
    case 'SQLITE_CONSTRAINT_NOTNULL':
      return res.status(400).json({
        error: '必須項目エラー',
        message: '必須項目が入力されていません'
      });
    
    default:
      return res.status(500).json({
        error: 'データベースエラー',
        message: 'データベース操作中にエラーが発生しました'
      });
  }
}