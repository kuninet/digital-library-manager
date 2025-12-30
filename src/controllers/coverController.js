import { coverManagementService } from '../services/coverManagementService.js';
import { amazonCoverService } from '../services/amazonCoverService.js';
import { googleBooksService } from '../services/googleBooksService.js';
import { bookService } from '../services/bookService.js';

export const coverController = {
  /**
   * 書籍の書影を自動取得
   */
  async getCoverForBook(req, res, next) {
    try {
      const bookId = parseInt(req.params.id);
      
      if (isNaN(bookId) || bookId <= 0) {
        return res.status(400).json({
          error: 'パラメータエラー',
          message: 'IDは正の整数である必要があります'
        });
      }

      // 書籍データを取得
      const book = await bookService.getBookById(bookId);
      if (!book) {
        return res.status(404).json({
          error: '書籍が見つかりません',
          message: `ID ${bookId} の書籍は存在しません`
        });
      }

      const { 
        sizes = ['small', 'medium', 'large'],
        useCache = true,
        fallbackToDefault = true,
        forceRefresh = false
      } = req.query;

      const options = {
        sizes: Array.isArray(sizes) ? sizes : sizes.split(','),
        useCache: useCache !== 'false',
        fallbackToDefault: fallbackToDefault !== 'false',
        forceRefresh: forceRefresh === 'true'
      };

      console.log(`🎨 書影取得開始: ${book.title}`);

      const coverData = await coverManagementService.getCoverForBook(book, options);

      if (!coverData) {
        return res.status(404).json({
          error: '書影が見つかりません',
          message: '書影の取得に失敗しました'
        });
      }

      // 書籍データベースに書影URLを更新
      if (coverData.urls) {
        const updateData = {
          cover_small: coverData.urls.small || null,
          cover_medium: coverData.urls.medium || null,
          cover_large: coverData.urls.large || null,
          cover_url: coverData.urls.large || coverData.urls.medium || coverData.urls.small || null
        };

        console.log(`📝 書影URL更新中: ${bookId}`, updateData);
        await bookService.updateBook(bookId, updateData);
        console.log(`✅ 書影URL更新完了: ${bookId}`);
      }

      res.json({
        message: '書影取得が完了しました',
        bookId,
        bookTitle: book.title,
        cover: {
          source: coverData.source || 'unknown',
          urls: coverData.urls || {},
          sizes: Object.keys(coverData.sizes || {}),
          savedAt: coverData.savedAt
        }
      });
    } catch (error) {
      console.error('書影取得エラー:', error);
      next(error);
    }
  },

  /**
   * ASINから書影を取得（Amazon）
   */
  async getCoverByAsin(req, res, next) {
    try {
      const { asin } = req.params;
      const { sizes = ['small', 'medium', 'large'], useCache = true } = req.query;

      if (!asin || !/^[A-Z0-9]{10}$/.test(asin)) {
        return res.status(400).json({
          error: 'パラメータエラー',
          message: '有効なASINを指定してください'
        });
      }

      const options = {
        sizes: Array.isArray(sizes) ? sizes : sizes.split(','),
        useCache: useCache !== 'false'
      };

      const coverData = await amazonCoverService.getCoverByAsin(asin, options);

      if (!coverData) {
        return res.status(404).json({
          error: '書影が見つかりません',
          message: `ASIN ${asin} の書影が見つかりません`
        });
      }

      res.json({
        message: 'Amazon書影取得が完了しました',
        asin,
        source: 'amazon',
        cover: {
          sizes: Object.keys(coverData.sizes),
          downloadedAt: coverData.downloadedAt
        }
      });
    } catch (error) {
      console.error('Amazon書影取得エラー:', error);
      next(error);
    }
  },

  /**
   * ISBNから書影を取得（Google Books）
   */
  async getCoverByIsbn(req, res, next) {
    try {
      const { isbn } = req.params;
      const { sizes = ['small', 'medium', 'large'], useCache = true } = req.query;

      if (!isbn) {
        return res.status(400).json({
          error: 'パラメータエラー',
          message: 'ISBNを指定してください'
        });
      }

      const options = {
        sizes: Array.isArray(sizes) ? sizes : sizes.split(','),
        useCache: useCache !== 'false'
      };

      const coverData = await googleBooksService.getCoverByIsbn(isbn, options);

      if (!coverData) {
        return res.status(404).json({
          error: '書影が見つかりません',
          message: `ISBN ${isbn} の書影が見つかりません`
        });
      }

      res.json({
        message: 'Google Books書影取得が完了しました',
        isbn,
        source: 'google-books',
        cover: {
          sizes: Object.keys(coverData.sizes),
          bookInfo: coverData.bookInfo,
          downloadedAt: coverData.downloadedAt
        }
      });
    } catch (error) {
      console.error('Google Books書影取得エラー:', error);
      next(error);
    }
  },

  /**
   * タイトル・著者から書影を取得（Google Books）
   */
  async getCoverByTitleAuthor(req, res, next) {
    try {
      const { title, author } = req.query;
      const { sizes = ['small', 'medium', 'large'], useCache = true, exactMatch = false } = req.query;

      if (!title) {
        return res.status(400).json({
          error: 'パラメータエラー',
          message: 'タイトルを指定してください'
        });
      }

      const options = {
        sizes: Array.isArray(sizes) ? sizes : sizes.split(','),
        useCache: useCache !== 'false',
        exactMatch: exactMatch === 'true'
      };

      const coverData = await googleBooksService.getCoverByTitleAuthor(title, author, options);

      if (!coverData) {
        return res.status(404).json({
          error: '書影が見つかりません',
          message: `"${title}" の書影が見つかりません`
        });
      }

      res.json({
        message: 'Google Books書影取得が完了しました',
        title,
        author,
        source: 'google-books',
        cover: {
          sizes: Object.keys(coverData.sizes),
          bookInfo: coverData.bookInfo,
          downloadedAt: coverData.downloadedAt
        }
      });
    } catch (error) {
      console.error('Google Books書影取得エラー:', error);
      next(error);
    }
  },

  /**
   * 書影取得統計情報
   */
  async getCoverStatistics(req, res, next) {
    try {
      const coverStats = coverManagementService.getStatistics();
      const amazonStats = amazonCoverService.getStatistics();
      const googleBooksStats = googleBooksService.getStatistics();

      res.json({
        overall: coverStats,
        sources: {
          amazon: amazonStats,
          googleBooks: googleBooksStats
        },
        generatedAt: new Date().toISOString()
      });
    } catch (error) {
      console.error('書影統計取得エラー:', error);
      next(error);
    }
  },

  /**
   * 書影キャッシュクリア
   */
  async clearCoverCache(req, res, next) {
    try {
      await coverManagementService.clearAllCaches();

      res.json({
        message: '書影キャッシュをクリアしました',
        clearedAt: new Date().toISOString()
      });
    } catch (error) {
      console.error('書影キャッシュクリアエラー:', error);
      next(error);
    }
  },

  /**
   * 複数書籍の書影を一括取得
   */
  async getBatchCovers(req, res, next) {
    try {
      const { bookIds, options = {} } = req.body;

      if (!bookIds || !Array.isArray(bookIds) || bookIds.length === 0) {
        return res.status(400).json({
          error: 'パラメータエラー',
          message: '書籍IDの配列を指定してください'
        });
      }

      if (bookIds.length > 50) {
        return res.status(400).json({
          error: 'パラメータエラー',
          message: '一度に処理できる書籍は50冊までです'
        });
      }

      const results = {
        successful: [],
        failed: [],
        total: bookIds.length
      };

      console.log(`📚 一括書影取得開始: ${bookIds.length}冊`);

      for (const bookId of bookIds) {
        try {
          const book = await bookService.getBookById(bookId);
          if (!book) {
            results.failed.push({
              bookId,
              error: '書籍が見つかりません'
            });
            continue;
          }

          const coverData = await coverManagementService.getCoverForBook(book, options);
          
          if (coverData && coverData.urls) {
            // 書籍データベースに書影URLを更新
            const updateData = {
              cover_small: coverData.urls.small || null,
              cover_medium: coverData.urls.medium || null,
              cover_large: coverData.urls.large || null,
              cover_url: coverData.urls.large || coverData.urls.medium || coverData.urls.small || null
            };

            await bookService.updateBook(bookId, updateData);

            results.successful.push({
              bookId,
              title: book.title,
              source: coverData.source,
              urls: coverData.urls
            });
          } else {
            results.failed.push({
              bookId,
              title: book.title,
              error: '書影取得に失敗しました'
            });
          }
        } catch (error) {
          results.failed.push({
            bookId,
            error: error.message
          });
        }
      }

      console.log(`✅ 一括書影取得完了: 成功${results.successful.length}冊、失敗${results.failed.length}冊`);

      res.json({
        message: '一括書影取得が完了しました',
        results,
        summary: {
          total: results.total,
          successful: results.successful.length,
          failed: results.failed.length,
          successRate: ((results.successful.length / results.total) * 100).toFixed(1)
        }
      });
    } catch (error) {
      console.error('一括書影取得エラー:', error);
      next(error);
    }
  }
};