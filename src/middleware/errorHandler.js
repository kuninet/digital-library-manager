import { logger } from '../services/loggerService.js';
import { v4 as uuidv4 } from 'uuid';

/**
 * 包括的エラーハンドリングミドルウェア
 * API、ファイルシステム、データベースエラーの統一処理
 */
export function errorHandler(error, req, res, next) {
  // エラーIDを生成（トレーサビリティ用）
  const errorId = uuidv4();
  
  // 詳細なエラーログを記録
  logger.logError(error, req, { errorId });

  // エラータイプ別の処理
  const errorResponse = categorizeError(error, errorId);
  
  // レスポンス送信
  res.status(errorResponse.statusCode).json(errorResponse.body);
}

/**
 * エラーを分類して適切なレスポンスを生成
 * @param {Error} error - エラーオブジェクト
 * @param {string} errorId - エラーID
 * @returns {Object} エラーレスポンス
 */
function categorizeError(error, errorId) {
  // SQLiteエラーの処理
  if (error.code && error.code.startsWith('SQLITE_')) {
    return handleSQLiteError(error, errorId);
  }

  // バリデーションエラーの処理
  if (error.name === 'ValidationError') {
    return {
      statusCode: 400,
      body: {
        error: 'バリデーションエラー',
        message: error.message,
        details: error.details || null,
        errorId,
        timestamp: new Date().toISOString()
      }
    };
  }

  // ファイルシステムエラーの処理
  if (error.code === 'ENOENT') {
    return {
      statusCode: 404,
      body: {
        error: 'ファイルが見つかりません',
        message: 'リクエストされたファイルまたはリソースが見つかりません',
        errorId,
        timestamp: new Date().toISOString()
      }
    };
  }

  if (error.code === 'EACCES' || error.code === 'EPERM') {
    return {
      statusCode: 403,
      body: {
        error: 'アクセス権限エラー',
        message: 'ファイルまたはディレクトリへのアクセス権限がありません',
        errorId,
        timestamp: new Date().toISOString()
      }
    };
  }

  if (error.code === 'ENOSPC') {
    return {
      statusCode: 507,
      body: {
        error: 'ストレージ容量不足',
        message: 'ディスク容量が不足しています',
        errorId,
        timestamp: new Date().toISOString()
      }
    };
  }

  // ネットワーク・外部APIエラーの処理
  if (error.code === 'ECONNREFUSED' || error.code === 'ENOTFOUND') {
    return {
      statusCode: 503,
      body: {
        error: '外部サービス接続エラー',
        message: '外部サービスに接続できません。しばらく時間をおいて再試行してください',
        errorId,
        timestamp: new Date().toISOString(),
        suggestion: 'CSVインポート機能をご利用ください'
      }
    };
  }

  if (error.code === 'ETIMEDOUT') {
    return {
      statusCode: 504,
      body: {
        error: 'タイムアウトエラー',
        message: 'リクエストがタイムアウトしました',
        errorId,
        timestamp: new Date().toISOString()
      }
    };
  }

  // HTTPエラーの処理
  if (error.response && error.response.status) {
    return handleHttpError(error, errorId);
  }

  // 認証・認可エラーの処理
  if (error.name === 'UnauthorizedError' || error.statusCode === 401) {
    return {
      statusCode: 401,
      body: {
        error: '認証エラー',
        message: '認証が必要です',
        errorId,
        timestamp: new Date().toISOString()
      }
    };
  }

  if (error.name === 'ForbiddenError' || error.statusCode === 403) {
    return {
      statusCode: 403,
      body: {
        error: '認可エラー',
        message: 'この操作を実行する権限がありません',
        errorId,
        timestamp: new Date().toISOString()
      }
    };
  }

  // レート制限エラーの処理
  if (error.statusCode === 429 || error.message.includes('rate limit')) {
    return {
      statusCode: 429,
      body: {
        error: 'レート制限エラー',
        message: 'リクエスト頻度が制限を超えています。しばらく時間をおいて再試行してください',
        errorId,
        timestamp: new Date().toISOString(),
        retryAfter: error.retryAfter || 3600
      }
    };
  }

  // デフォルトエラー
  const statusCode = error.statusCode || 500;
  const isServerError = statusCode >= 500;
  
  return {
    statusCode,
    body: {
      error: isServerError ? '内部サーバーエラー' : 'エラー',
      message: isServerError ? 
        '内部サーバーエラーが発生しました。管理者にお問い合わせください' : 
        error.message || 'リクエストの処理中にエラーが発生しました',
      errorId,
      timestamp: new Date().toISOString(),
      ...(process.env.NODE_ENV === 'development' && { 
        originalMessage: error.message,
        stack: error.stack 
      })
    }
  };
}

/**
 * SQLiteエラーの詳細処理
 * @param {Error} error - SQLiteエラー
 * @param {string} errorId - エラーID
 * @returns {Object} エラーレスポンス
 */
function handleSQLiteError(error, errorId) {
  const baseResponse = {
    errorId,
    timestamp: new Date().toISOString()
  };

  switch (error.code) {
    case 'SQLITE_CONSTRAINT_UNIQUE':
      return {
        statusCode: 409,
        body: {
          error: '重複エラー',
          message: '同じデータが既に存在します',
          ...baseResponse
        }
      };
    
    case 'SQLITE_CONSTRAINT_FOREIGNKEY':
      return {
        statusCode: 400,
        body: {
          error: '関連データエラー',
          message: '参照先のデータが存在しません',
          ...baseResponse
        }
      };
    
    case 'SQLITE_CONSTRAINT_NOTNULL':
      return {
        statusCode: 400,
        body: {
          error: '必須項目エラー',
          message: '必須項目が入力されていません',
          ...baseResponse
        }
      };
    
    case 'SQLITE_BUSY':
      return {
        statusCode: 503,
        body: {
          error: 'データベースビジー',
          message: 'データベースが一時的に利用できません。しばらく時間をおいて再試行してください',
          ...baseResponse
        }
      };
    
    case 'SQLITE_LOCKED':
      return {
        statusCode: 503,
        body: {
          error: 'データベースロック',
          message: 'データベースがロックされています。しばらく時間をおいて再試行してください',
          ...baseResponse
        }
      };
    
    default:
      return {
        statusCode: 500,
        body: {
          error: 'データベースエラー',
          message: 'データベース操作中にエラーが発生しました',
          ...baseResponse
        }
      };
  }
}

/**
 * HTTPエラーの処理
 * @param {Error} error - HTTPエラー
 * @param {string} errorId - エラーID
 * @returns {Object} エラーレスポンス
 */
function handleHttpError(error, errorId) {
  const status = error.response.status;
  const baseResponse = {
    errorId,
    timestamp: new Date().toISOString()
  };

  if (status === 400) {
    return {
      statusCode: 400,
      body: {
        error: '不正なリクエスト',
        message: '外部サービスから不正なリクエストエラーが返されました',
        ...baseResponse
      }
    };
  }

  if (status === 401) {
    return {
      statusCode: 503,
      body: {
        error: '外部サービス認証エラー',
        message: '外部サービスの認証に失敗しました。管理者にお問い合わせください',
        ...baseResponse
      }
    };
  }

  if (status === 403) {
    return {
      statusCode: 503,
      body: {
        error: '外部サービスアクセス拒否',
        message: '外部サービスへのアクセスが拒否されました',
        ...baseResponse
      }
    };
  }

  if (status === 404) {
    return {
      statusCode: 404,
      body: {
        error: 'リソースが見つかりません',
        message: '外部サービスで指定されたリソースが見つかりませんでした',
        ...baseResponse
      }
    };
  }

  if (status === 429) {
    return {
      statusCode: 429,
      body: {
        error: '外部サービスレート制限',
        message: '外部サービスのレート制限に達しました。しばらく時間をおいて再試行してください',
        ...baseResponse,
        retryAfter: 3600
      }
    };
  }

  if (status >= 500) {
    return {
      statusCode: 503,
      body: {
        error: '外部サービスエラー',
        message: '外部サービスで内部エラーが発生しています。しばらく時間をおいて再試行してください',
        ...baseResponse
      }
    };
  }

  return {
    statusCode: 500,
    body: {
      error: '外部サービス通信エラー',
      message: '外部サービスとの通信でエラーが発生しました',
      ...baseResponse
    }
  };
}

/**
 * リクエストIDミドルウェア
 * 各リクエストに一意のIDを付与
 */
export function requestIdMiddleware(req, res, next) {
  req.requestId = uuidv4();
  res.setHeader('X-Request-ID', req.requestId);
  next();
}

/**
 * HTTPリクエストログミドルウェア
 */
export function requestLoggerMiddleware(req, res, next) {
  const startTime = Date.now();
  
  // レスポンス完了時にログを記録
  res.on('finish', () => {
    const duration = Date.now() - startTime;
    logger.logHttpRequest(req, res, duration);
  });
  
  next();
}

/**
 * 未処理の例外とPromise拒否をキャッチ
 */
export function setupGlobalErrorHandlers() {
  // 未処理の例外
  process.on('uncaughtException', (error) => {
    logger.error('未処理の例外が発生しました', {
      error: error.message,
      stack: error.stack,
      type: 'uncaughtException'
    });
    
    // グレースフルシャットダウン
    process.exit(1);
  });

  // 未処理のPromise拒否
  process.on('unhandledRejection', (reason, promise) => {
    logger.error('未処理のPromise拒否が発生しました', {
      reason: reason?.message || reason,
      stack: reason?.stack,
      type: 'unhandledRejection'
    });
  });

  // SIGTERMシグナル（グレースフルシャットダウン）
  process.on('SIGTERM', () => {
    logger.info('SIGTERMシグナルを受信しました。グレースフルシャットダウンを開始します');
    process.exit(0);
  });

  // SIGINTシグナル（Ctrl+C）
  process.on('SIGINT', () => {
    logger.info('SIGINTシグナルを受信しました。アプリケーションを終了します');
    process.exit(0);
  });
}