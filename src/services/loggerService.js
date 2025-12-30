import fs from 'fs/promises';
import path from 'path';

/**
 * ログサービス
 * 構造化ログとファイル出力機能を提供
 */
export class LoggerService {
  
  constructor() {
    this.config = {
      logLevel: process.env.LOG_LEVEL || 'info',
      logFile: process.env.LOG_FILE || './logs/app.log',
      errorLogFile: process.env.ERROR_LOG_FILE || './logs/error.log',
      maxFileSize: 10 * 1024 * 1024, // 10MB
      maxFiles: 5,
      enableConsole: process.env.NODE_ENV !== 'production'
    };
    
    this.logLevels = {
      error: 0,
      warn: 1,
      info: 2,
      debug: 3
    };
    
    this.currentLogLevel = this.logLevels[this.config.logLevel] || 2;
    
    // ログディレクトリを作成
    this.initializeLogDirectory();
  }

  /**
   * ログディレクトリの初期化
   */
  async initializeLogDirectory() {
    try {
      const logDir = path.dirname(this.config.logFile);
      await fs.mkdir(logDir, { recursive: true });
    } catch (error) {
      console.error('ログディレクトリ作成エラー:', error.message);
    }
  }

  /**
   * エラーログ
   * @param {string} message - ログメッセージ
   * @param {Object} meta - メタデータ
   */
  async error(message, meta = {}) {
    await this.log('error', message, meta);
  }

  /**
   * 警告ログ
   * @param {string} message - ログメッセージ
   * @param {Object} meta - メタデータ
   */
  async warn(message, meta = {}) {
    await this.log('warn', message, meta);
  }

  /**
   * 情報ログ
   * @param {string} message - ログメッセージ
   * @param {Object} meta - メタデータ
   */
  async info(message, meta = {}) {
    await this.log('info', message, meta);
  }

  /**
   * デバッグログ
   * @param {string} message - ログメッセージ
   * @param {Object} meta - メタデータ
   */
  async debug(message, meta = {}) {
    await this.log('debug', message, meta);
  }

  /**
   * 基本ログ機能
   * @param {string} level - ログレベル
   * @param {string} message - ログメッセージ
   * @param {Object} meta - メタデータ
   */
  async log(level, message, meta = {}) {
    if (this.logLevels[level] > this.currentLogLevel) {
      return;
    }

    const logEntry = {
      timestamp: new Date().toISOString(),
      level: level.toUpperCase(),
      message,
      ...meta,
      pid: process.pid,
      hostname: process.env.HOSTNAME || 'localhost'
    };

    // コンソール出力
    if (this.config.enableConsole) {
      this.outputToConsole(level, logEntry);
    }

    // ファイル出力
    await this.outputToFile(level, logEntry);
  }

  /**
   * コンソール出力
   * @param {string} level - ログレベル
   * @param {Object} logEntry - ログエントリ
   */
  outputToConsole(level, logEntry) {
    const colorCodes = {
      error: '\x1b[31m', // 赤
      warn: '\x1b[33m',  // 黄
      info: '\x1b[36m',  // シアン
      debug: '\x1b[37m'  // 白
    };
    
    const resetCode = '\x1b[0m';
    const color = colorCodes[level] || colorCodes.info;
    
    const formattedMessage = `${color}[${logEntry.timestamp}] ${logEntry.level}: ${logEntry.message}${resetCode}`;
    
    if (level === 'error') {
      console.error(formattedMessage);
      if (logEntry.stack) {
        console.error(logEntry.stack);
      }
    } else if (level === 'warn') {
      console.warn(formattedMessage);
    } else {
      console.log(formattedMessage);
    }
    
    // メタデータがある場合は追加出力
    const { timestamp, level: logLevel, message, pid, hostname, ...metaData } = logEntry;
    if (Object.keys(metaData).length > 0) {
      console.log(`${color}  Meta:${resetCode}`, metaData);
    }
  }

  /**
   * ファイル出力
   * @param {string} level - ログレベル
   * @param {Object} logEntry - ログエントリ
   */
  async outputToFile(level, logEntry) {
    try {
      const logLine = JSON.stringify(logEntry) + '\n';
      
      // 通常ログファイル
      await this.writeToLogFile(this.config.logFile, logLine);
      
      // エラーログは専用ファイルにも出力
      if (level === 'error') {
        await this.writeToLogFile(this.config.errorLogFile, logLine);
      }
      
    } catch (error) {
      console.error('ログファイル書き込みエラー:', error.message);
    }
  }

  /**
   * ログファイルに書き込み
   * @param {string} filePath - ファイルパス
   * @param {string} logLine - ログ行
   */
  async writeToLogFile(filePath, logLine) {
    try {
      // ファイルサイズチェック
      try {
        const stats = await fs.stat(filePath);
        if (stats.size > this.config.maxFileSize) {
          await this.rotateLogFile(filePath);
        }
      } catch {
        // ファイルが存在しない場合は無視
      }

      // ログを追記
      await fs.appendFile(filePath, logLine);
      
    } catch (error) {
      console.error(`ログファイル書き込みエラー (${filePath}):`, error.message);
    }
  }

  /**
   * ログファイルのローテーション
   * @param {string} filePath - ファイルパス
   */
  async rotateLogFile(filePath) {
    try {
      const dir = path.dirname(filePath);
      const ext = path.extname(filePath);
      const basename = path.basename(filePath, ext);
      
      // 既存のローテーションファイルをシフト
      for (let i = this.config.maxFiles - 1; i > 0; i--) {
        const oldFile = path.join(dir, `${basename}.${i}${ext}`);
        const newFile = path.join(dir, `${basename}.${i + 1}${ext}`);
        
        try {
          await fs.rename(oldFile, newFile);
        } catch {
          // ファイルが存在しない場合は無視
        }
      }
      
      // 現在のファイルを .1 にリネーム
      const rotatedFile = path.join(dir, `${basename}.1${ext}`);
      await fs.rename(filePath, rotatedFile);
      
      console.log(`ログファイルローテーション完了: ${filePath}`);
      
    } catch (error) {
      console.error('ログファイルローテーションエラー:', error.message);
    }
  }

  /**
   * HTTPリクエストログ
   * @param {Object} req - リクエストオブジェクト
   * @param {Object} res - レスポンスオブジェクト
   * @param {number} duration - 処理時間（ミリ秒）
   */
  async logHttpRequest(req, res, duration) {
    const meta = {
      method: req.method,
      url: req.url,
      statusCode: res.statusCode,
      userAgent: req.get('User-Agent'),
      ip: req.ip || req.connection.remoteAddress,
      duration: `${duration}ms`,
      requestId: req.requestId
    };

    const level = res.statusCode >= 400 ? 'warn' : 'info';
    const message = `${req.method} ${req.url} ${res.statusCode} - ${duration}ms`;
    
    await this.log(level, message, meta);
  }

  /**
   * エラー詳細ログ
   * @param {Error} error - エラーオブジェクト
   * @param {Object} req - リクエストオブジェクト
   * @param {Object} context - 追加コンテキスト
   */
  async logError(error, req = null, context = {}) {
    const meta = {
      errorName: error.name,
      errorCode: error.code,
      stack: error.stack,
      ...context
    };

    if (req) {
      meta.method = req.method;
      meta.url = req.url;
      meta.userAgent = req.get('User-Agent');
      meta.ip = req.ip || req.connection.remoteAddress;
      meta.requestId = req.requestId;
      meta.body = req.body;
      meta.params = req.params;
      meta.query = req.query;
    }

    await this.error(error.message, meta);
  }

  /**
   * データベース操作ログ
   * @param {string} operation - 操作名
   * @param {string} table - テーブル名
   * @param {Object} data - データ
   * @param {number} duration - 処理時間
   */
  async logDatabaseOperation(operation, table, data = {}, duration = null) {
    const meta = {
      operation,
      table,
      data,
      ...(duration && { duration: `${duration}ms` })
    };

    await this.debug(`DB ${operation} on ${table}`, meta);
  }

  /**
   * 外部API呼び出しログ
   * @param {string} service - サービス名
   * @param {string} endpoint - エンドポイント
   * @param {number} statusCode - ステータスコード
   * @param {number} duration - 処理時間
   * @param {Object} context - 追加コンテキスト
   */
  async logExternalApiCall(service, endpoint, statusCode, duration, context = {}) {
    const meta = {
      service,
      endpoint,
      statusCode,
      duration: `${duration}ms`,
      ...context
    };

    const level = statusCode >= 400 ? 'warn' : 'info';
    const message = `External API ${service} ${endpoint} ${statusCode} - ${duration}ms`;
    
    await this.log(level, message, meta);
  }

  /**
   * ログ統計情報を取得
   * @returns {Object} 統計情報
   */
  getStatistics() {
    return {
      currentLogLevel: this.config.logLevel,
      logFile: this.config.logFile,
      errorLogFile: this.config.errorLogFile,
      maxFileSize: this.config.maxFileSize,
      maxFiles: this.config.maxFiles,
      enableConsole: this.config.enableConsole
    };
  }
}

// シングルトンインスタンスをエクスポート
export const logger = new LoggerService();