import { fileScanService } from '../services/fileScanService.js';
import { metadataService } from '../services/metadataService.js';

export const fileScanController = {
  /**
   * フォルダスキャン実行
   */
  async scanFolder(req, res, next) {
    try {
      const { folderPath, recursive = true, updateExisting = false, maxDepth = 10 } = req.body;

      if (!folderPath || folderPath.trim().length === 0) {
        return res.status(400).json({
          error: 'パラメータエラー',
          message: 'フォルダパスは必須です'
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
        results: fileScanService.getScanSummary(),
        scanOptions: options
      });
    } catch (error) {
      console.error('フォルダスキャンエラー:', error);
      next(error);
    }
  },

  /**
   * 単一ファイルのメタデータ抽出
   */
  async extractFileMetadata(req, res, next) {
    try {
      const { filePath } = req.body;

      if (!filePath || filePath.trim().length === 0) {
        return res.status(400).json({
          error: 'パラメータエラー',
          message: 'ファイルパスは必須です'
        });
      }

      // ファイル存在チェック
      const fileExists = await metadataService.fileExists(filePath);
      if (!fileExists) {
        return res.status(404).json({
          error: 'ファイルが見つかりません',
          message: `指定されたファイルが存在しません: ${filePath}`
        });
      }

      // サポートされているファイル形式かチェック
      if (!metadataService.isSupportedFormat(filePath)) {
        return res.status(400).json({
          error: 'サポートされていないファイル形式',
          message: 'PDF または EPUB ファイルのみサポートされています'
        });
      }

      const metadata = await metadataService.extractMetadata(filePath);

      res.json({
        message: 'メタデータ抽出が完了しました',
        metadata: {
          ...metadata,
          // バイナリデータは除外
          coverImage: metadata.coverImage ? '書影データあり' : null
        }
      });
    } catch (error) {
      console.error('メタデータ抽出エラー:', error);
      next(error);
    }
  },

  /**
   * サポートされているファイル形式一覧取得
   */
  async getSupportedFormats(req, res, next) {
    try {
      res.json({
        supportedFormats: [
          {
            extension: '.pdf',
            description: 'PDF (Portable Document Format)',
            features: ['メタデータ抽出', 'テキスト抽出', 'ページ数取得']
          },
          {
            extension: '.epub',
            description: 'EPUB (Electronic Publication)',
            features: ['メタデータ抽出', '書影抽出', 'ISBN取得', '出版情報取得']
          }
        ],
        notes: [
          'PDF書影抽出は現在未対応です',
          'ファイルサイズが大きい場合、処理に時間がかかる場合があります',
          '破損したファイルは処理できません'
        ]
      });
    } catch (error) {
      next(error);
    }
  },

  /**
   * スキャン結果の取得
   */
  async getScanResults(req, res, next) {
    try {
      const results = fileScanService.getScanSummary();
      
      res.json({
        results,
        lastScanTime: new Date().toISOString()
      });
    } catch (error) {
      next(error);
    }
  }
};