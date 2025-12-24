/**
 * バリデーションミドルウェア
 */

/**
 * 書籍データのバリデーション
 */
export function validateBook(req, res, next) {
  const { title, authors, platform } = req.body;
  const errors = [];

  // 必須項目チェック
  if (!title || title.trim().length === 0) {
    errors.push('タイトルは必須です');
  }

  if (!authors || authors.trim().length === 0) {
    errors.push('著者は必須です');
  }

  if (!platform || platform.trim().length === 0) {
    errors.push('プラットフォームは必須です');
  }

  // プラットフォーム値の検証
  const validPlatforms = ['kindle', 'apple-books', 'book-walker', 'local'];
  if (platform && !validPlatforms.includes(platform)) {
    errors.push(`プラットフォームは次のいずれかである必要があります: ${validPlatforms.join(', ')}`);
  }

  // 読書進捗の検証
  if (req.body.reading_progress !== undefined) {
    const progress = parseInt(req.body.reading_progress);
    if (isNaN(progress) || progress < 0 || progress > 100) {
      errors.push('読書進捗は0-100の範囲で入力してください');
    }
  }

  // URLの検証（設定されている場合）
  if (req.body.url && !isValidUrl(req.body.url)) {
    errors.push('URLの形式が正しくありません');
  }

  if (errors.length > 0) {
    return res.status(400).json({
      error: 'バリデーションエラー',
      message: '入力データに問題があります',
      details: errors
    });
  }

  next();
}

/**
 * コレクションデータのバリデーション
 */
export function validateCollection(req, res, next) {
  const { name } = req.body;
  const errors = [];

  // 必須項目チェック
  if (!name || name.trim().length === 0) {
    errors.push('コレクション名は必須です');
  }

  if (name && name.length > 100) {
    errors.push('コレクション名は100文字以内で入力してください');
  }

  if (req.body.description && req.body.description.length > 500) {
    errors.push('説明は500文字以内で入力してください');
  }

  // カラーコードの検証
  if (req.body.color && !isValidColor(req.body.color)) {
    errors.push('カラーコードの形式が正しくありません（例: #3B82F6）');
  }

  if (errors.length > 0) {
    return res.status(400).json({
      error: 'バリデーションエラー',
      message: '入力データに問題があります',
      details: errors
    });
  }

  next();
}

/**
 * IDパラメータのバリデーション
 */
export function validateId(req, res, next) {
  const id = parseInt(req.params.id);
  
  if (isNaN(id) || id <= 0) {
    return res.status(400).json({
      error: 'パラメータエラー',
      message: 'IDは正の整数である必要があります'
    });
  }

  req.params.id = id;
  next();
}

/**
 * 検索クエリのバリデーション
 */
export function validateSearchQuery(req, res, next) {
  const { q: query, limit, offset } = req.query;

  if (!query || query.trim().length === 0) {
    return res.status(400).json({
      error: 'パラメータエラー',
      message: '検索クエリ（qパラメータ）は必須です'
    });
  }

  if (query.length > 100) {
    return res.status(400).json({
      error: 'パラメータエラー',
      message: '検索クエリは100文字以内で入力してください'
    });
  }

  // limitとoffsetの検証
  if (limit !== undefined) {
    const limitNum = parseInt(limit);
    if (isNaN(limitNum) || limitNum <= 0 || limitNum > 100) {
      return res.status(400).json({
        error: 'パラメータエラー',
        message: 'limitは1-100の範囲で指定してください'
      });
    }
    req.query.limit = limitNum;
  }

  if (offset !== undefined) {
    const offsetNum = parseInt(offset);
    if (isNaN(offsetNum) || offsetNum < 0) {
      return res.status(400).json({
        error: 'パラメータエラー',
        message: 'offsetは0以上の整数で指定してください'
      });
    }
    req.query.offset = offsetNum;
  }

  next();
}

/**
 * URL形式の検証
 */
function isValidUrl(string) {
  try {
    new URL(string);
    return true;
  } catch (_) {
    return false;
  }
}

/**
 * カラーコード形式の検証
 */
function isValidColor(color) {
  return /^#[0-9A-Fa-f]{6}$/.test(color);
}