// 書影機能のプレースホルダー実装
// 後のタスクで詳細実装予定

export const coverController = {
  async getCover(req, res, next) {
    try {
      // TODO: 書影取得機能の実装
      res.status(501).json({ 
        error: '書影取得機能は未実装です',
        message: 'この機能は後のタスクで実装予定です'
      });
    } catch (error) {
      next(error);
    }
  },

  async fetchCover(req, res, next) {
    try {
      // TODO: 書影自動取得機能の実装
      res.status(501).json({ 
        error: '書影自動取得機能は未実装です',
        message: 'この機能は後のタスクで実装予定です'
      });
    } catch (error) {
      next(error);
    }
  }
};