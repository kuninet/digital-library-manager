#!/usr/bin/env node

console.log('🚀 テストスクリプト開始');

try {
  console.log('📊 インポートテスト中...');
  
  // 動的インポートを使用
  const { initializeDatabase } = await import('./src/database/connection.js');
  const { Book } = await import('./src/models/Book.js');
  
  console.log('✅ インポート成功');
  
  // データベース初期化
  console.log('📊 データベース初期化中...');
  await initializeDatabase();
  console.log('✅ データベース初期化完了');
  
  // Kindle書籍数を確認
  console.log('📚 Kindle書籍を取得中...');
  const kindleBooks = await Book.findByPlatform('kindle');
  console.log(`📖 Kindle書籍数: ${kindleBooks.length}冊`);
  
  // 最初の3冊の情報を表示
  if (kindleBooks.length > 0) {
    console.log('📋 最初の3冊:');
    for (let i = 0; i < Math.min(3, kindleBooks.length); i++) {
      const book = kindleBooks[i];
      console.log(`  ${i + 1}. ${book.title} (ASIN: ${book.platform_id})`);
      console.log(`     現在の書影URL: ${book.cover_medium || 'なし'}`);
    }
  }
  
  console.log('✅ テスト完了');
  
} catch (error) {
  console.error('❌ エラー:', error);
  console.error('スタックトレース:', error.stack);
  process.exit(1);
}