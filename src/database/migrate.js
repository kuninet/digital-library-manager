import { initializeDatabase, closeDatabase } from './connection.js';

async function runMigrations() {
  try {
    console.log('🔄 マイグレーション開始...');
    await initializeDatabase();
    console.log('✅ マイグレーション完了');
    closeDatabase();
  } catch (error) {
    console.error('❌ マイグレーションエラー:', error);
    process.exit(1);
  }
}

runMigrations();