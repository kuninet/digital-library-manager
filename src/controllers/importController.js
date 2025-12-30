import { kindleImportService } from '../services/kindleImportService.js';
import { appleBooksImportService } from '../services/appleBooksImportService.js';
import { csvImportService } from '../services/csvImportService.js';
import { fileScanService } from '../services/fileScanService.js';
import multer from 'multer';
import path from 'path';
import fs from 'fs/promises';

// ファイルアップロード設定
const storage = multer.diskStorage({
  destination: async (req, file, cb) => {
    const uploadDir = 'uploads/temp';
    await fs.mkdir(uploadDir, { recursive: true });
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, file.fieldname + '-' + uniqueSuffix + path.extname(file.originalname));
  }
});

const upload = multer({ 
  storage: storage,
  fileFilter: (req, file, cb) => {
    if (file.mimetype === 'text/csv' || path.extname(file.originalname).toLowerCase() === '.csv') {
      cb(null, true);
    } else {
      cb(new Error('CSVファイルのみアップロード可能です'), false);
    }
  },
  limits: {
    fileSize: 10 * 1024 * 1024 // 10MB制限
  }
});

export const importController = {
  /**
   * Kindleライブラリプレビュー
   */
  async previewKindleImport(req, res, next) {
    try {
      const { 
        useLocalData = true 
      } = req.body;

      console.log('🔍 Kindleプレビュー開始');

      const options = {
        useLocalData: useLocalData === true || useLocalData === 'true'
      };

      const results = await kindleImportService.previewKindleImport(options);

      res.json({
        message: 'Kindleライブラリプレビューが完了しました',
        source: 'kindle-preview',
        results,
        options,
        systemInfo: kindleImportService.getSystemInfo()
      });
    } catch (error) {
      console.error('Kindleプレビューエラー:', error);
      next(error);
    }
  },

  /**
   * Kindleライブラリインポート
   */
  async importFromKindle(req, res, next) {
    try {
      const { 
        credentials = {}, 
        updateExisting = false, 
        includeProgress = true,
        useLocalData = true 
      } = req.body;

      console.log('🔄 Kindleインポート開始');

      const options = {
        updateExisting: updateExisting === true || updateExisting === 'true',
        includeProgress: includeProgress === true || includeProgress === 'true',
        useLocalData: useLocalData === true || useLocalData === 'true'
      };

      const results = await kindleImportService.importFromKindle(options);

      res.json({
        message: 'Kindleライブラリインポートが完了しました',
        source: 'kindle',
        results,
        options,
        systemInfo: kindleImportService.getSystemInfo()
      });
    } catch (error) {
      console.error('Kindleインポートエラー:', error);
      next(error);
    }
  },

  /**
   * Apple Booksライブラリインポート
   */
  async importFromAppleBooks(req, res, next) {
    try {
      const { dbPath = null, updateExisting = false } = req.body;

      console.log('🍎 Apple Booksインポート開始');

      // macOSチェック
      const systemInfo = appleBooksImportService.getSystemInfo();
      if (!systemInfo.isMacOS) {
        return res.status(400).json({
          error: 'プラットフォームエラー',
          message: 'Apple BooksインポートはmacOSでのみサポートされています',
          systemInfo
        });
      }

      const options = {
        dbPath,
        updateExisting: updateExisting === true || updateExisting === 'true'
      };

      const results = await appleBooksImportService.importFromAppleBooks(options);

      res.json({
        message: 'Apple Booksライブラリインポートが完了しました',
        source: 'apple-books',
        results,
        options,
        systemInfo
      });
    } catch (error) {
      console.error('Apple Booksインポートエラー:', error);
      next(error);
    }
  },

  /**
   * CSVファイルインポート
   */
  async importFromCsv(req, res, next) {
    try {
      if (!req.file) {
        return res.status(400).json({
          error: 'ファイルエラー',
          message: 'CSVファイルがアップロードされていません'
        });
      }

      const { updateExisting = false, delimiter = ',', encoding = 'utf8' } = req.body;

      console.log(`📄 CSVインポート開始: ${req.file.originalname}`);

      const options = {
        updateExisting: updateExisting === true || updateExisting === 'true',
        delimiter,
        encoding
      };

      const results = await csvImportService.importFromCsv(req.file.path, options);

      // 一時ファイルを削除
      try {
        await fs.unlink(req.file.path);
      } catch (unlinkError) {
        console.warn('一時ファイル削除エラー:', unlinkError.message);
      }

      res.json({
        message: 'CSVファイルインポートが完了しました',
        source: 'csv',
        fileName: req.file.originalname,
        results,
        options
      });
    } catch (error) {
      console.error('CSVインポートエラー:', error);
      
      // エラー時も一時ファイルを削除
      if (req.file) {
        try {
          await fs.unlink(req.file.path);
        } catch (unlinkError) {
          console.warn('一時ファイル削除エラー:', unlinkError.message);
        }
      }
      
      next(error);
    }
  },

  /**
   * フォルダスキャン
   */
  async scanFolder(req, res, next) {
    try {
      const { folderPath, recursive = true, updateExisting = false, maxDepth = 10 } = req.body;

      if (!folderPath) {
        return res.status(400).json({
          error: 'パラメータエラー',
          message: 'フォルダパスが指定されていません'
        });
      }

      console.log(`📁 フォルダスキャン開始: ${folderPath}`);

      const options = {
        recursive: recursive === true || recursive === 'true',
        updateExisting: updateExisting === true || updateExisting === 'true',
        maxDepth: parseInt(maxDepth) || 10
      };

      const results = await fileScanService.scanFolder(folderPath, options);

      res.json({
        message: 'フォルダスキャンが完了しました',
        source: 'folder-scan',
        folderPath,
        results,
        options
      });
    } catch (error) {
      console.error('フォルダスキャンエラー:', error);
      next(error);
    }
  },

  /**
   * CSVテンプレートダウンロード
   */
  async downloadCsvTemplate(req, res, next) {
    try {
      const template = csvImportService.generateCsvTemplate();
      
      res.setHeader('Content-Type', 'text/csv; charset=utf-8');
      res.setHeader('Content-Disposition', 'attachment; filename="book-import-template.csv"');
      res.send('\uFEFF' + template); // BOM付きでExcel対応
    } catch (error) {
      console.error('CSVテンプレート生成エラー:', error);
      next(error);
    }
  },

  /**
   * インポート機能の状態確認
   */
  async getImportStatus(req, res, next) {
    try {
      const systemInfo = appleBooksImportService.getSystemInfo();
      const appleBooksAccess = await appleBooksImportService.checkDatabaseAccess();
      const kindleAccess = await kindleImportService.checkDatabaseAccess();

      res.json({
        supportedSources: [
          {
            name: 'kindle',
            displayName: 'Kindle',
            description: 'Amazon Kindleライブラリからのインポート',
            available: true,
            localDataAccess: systemInfo.isMacOS && kindleAccess,
            features: ['ASIN取得', 'タイトル・著者抽出', '読書進捗同期', 'ローカルデータアクセス'],
            notes: systemInfo.isMacOS 
              ? kindleAccess 
                ? ['MacのKindleアプリからローカルデータを取得可能']
                : ['Kindleアプリのデータが見つかりません', 'モックデータを使用します']
              : ['macOSでローカルデータアクセス可能', 'その他のOSではモックデータを使用']
          },
          {
            name: 'apple-books',
            displayName: 'Apple Books',
            description: 'Apple Booksライブラリからのインポート',
            available: systemInfo.isMacOS && appleBooksAccess,
            localDataAccess: systemInfo.isMacOS && appleBooksAccess,
            features: ['ISBN取得', 'タイトル・著者抽出', '購入日取得'],
            notes: systemInfo.isMacOS 
              ? ['macOSのセキュリティ制限により制限される場合があります']
              : ['macOSでのみ利用可能']
          },
          {
            name: 'csv',
            displayName: 'CSV',
            description: 'CSVファイルからのインポート',
            available: true,
            localDataAccess: false,
            features: ['カスタムフィールド対応', 'バッチインポート', 'バリデーション'],
            notes: ['最大10MBまで', 'UTF-8エンコーディング推奨']
          }
        ],
        systemInfo,
        appleBooksAccess,
        kindleAccess
      });
    } catch (error) {
      console.error('インポート状態確認エラー:', error);
      next(error);
    }
  }
};

// multerミドルウェアをエクスポート
export { upload };