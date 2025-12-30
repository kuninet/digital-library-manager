#!/usr/bin/env node

/**
 * 既存のKindle書籍に書影URLを追加するスクリプト
 */

/**
 * Amazon書影URLを生成
 * @param {string} asin - Amazon ASIN
 * @returns {Object} 書影URL（small, medium, large）
 */
function generateAmazonCoverUrls(asin) {
  if (!asin) return { small: null, medium: null, large: null };
  
  // 標準的なAmazon ASINの形式をチェック（B + 9文字の英数字）
  const isValidAsin = /^B[A-Z0-9]{9}$/.test(asin);
  
  if (!isValidAsin) {
    console.log(`⚠️ 無効なASIN形式: ${asin} - スキップします`);
    return { small: null, medium: null, large: null };
  }
  
  // 動作確認済みのAmazon書影URL形式を使用
  const baseUrl = 'https://images-na.ssl-images-amazon.com/images/P';
  
  return {
    small: `${baseUrl}/${asin}.01._SX160_.jpg`,
    medium: `${baseUrl}/${asin}.01._SX300_.jpg`, 
    large: `${baseUrl}/${asin}.01._SX500_.jpg`
  };
}

async function updateKindleCovers() {
  try {
    console.log('🚀 Kindle書籍の書影URL更新を開始します...');
    
    // 動的インポート
    console.log('📊 モジュールをインポート中...');
    const { initializeDatabase } = await import('../src/database/connection.js');
    const { Book } = await import('../src/models/Book.js');
    console.log('✅ インポート完了');
    
    // データベース初期化
    console.log('📊 データベースを初期化中...');
    await initializeDatabase();
    console.log('✅ データベース初期化完了');
    
    // 全てのKindle書籍を取得（既存の書影URLも更新）
    console.log('📚 Kindle書籍を取得中...');
    const kindleBooks = await Book.findByPlatform('kindle');
    console.log(`📖 取得したKindle書籍数: ${kindleBooks.length}冊`);
    
    const booksToUpdate = kindleBooks.filter(book => book.platform_id);
    
    console.log(`📚 更新対象: ${booksToUpdate.length}冊のKindle書籍（全て更新）`);

    let updatedCount = 0;
    let skippedCount = 0;
    
    for (const book of booksToUpdate) {
      try {
        // Amazon書影URLを生成
        const coverUrls = generateAmazonCoverUrls(book.platform_id);
        
        // 有効なASINの場合のみ更新
        if (coverUrls.medium) {
          // 書籍データを更新
          book.cover_url = coverUrls.large;
          book.cover_small = coverUrls.small;
          book.cover_medium = coverUrls.medium;
          book.cover_large = coverUrls.large;
          
          await book.save();
          
          updatedCount++;
          console.log(`✅ 更新完了: ${book.title} (${book.platform_id})`);
        } else {
          skippedCount++;
          console.log(`⏭️ スキップ: ${book.title} (無効なASIN: ${book.platform_id})`);
        }
        
      } catch (error) {
        console.error(`❌ 更新失敗: ${book.title} - ${error.message}`);
      }
    }
    
    console.log(`🎉 書影URL更新完了: ${updatedCount}冊更新, ${skippedCount}冊スキップ`);
    
  } catch (error) {
    console.error('❌ 書影URL更新エラー:', error);
    console.error('スタックトレース:', error.stack);
    process.exit(1);
  }
}

// スクリプト実行
updateKindleCovers()
  .then(() => {
    console.log('✨ 処理が完了しました');
    process.exit(0);
  })
  .catch((error) => {
    console.error('💥 処理中にエラーが発生しました:', error);
    process.exit(1);
  });