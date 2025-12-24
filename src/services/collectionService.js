import { Collection } from '../models/Collection.js';

export const collectionService = {
  // 全コレクション取得
  async getAllCollections(options = {}) {
    const { withBookCount = false } = options;
    
    if (withBookCount) {
      return await Collection.findAllWithBookCount();
    }
    
    return await Collection.findAll(options);
  },

  // コレクション作成
  async createCollection(collectionData) {
    const collection = new Collection(collectionData);
    return await collection.save();
  },

  // コレクション詳細取得
  async getCollectionById(id) {
    return await Collection.findById(id);
  },

  // 名前でコレクション取得
  async getCollectionByName(name) {
    return await Collection.findByName(name);
  },

  // コレクション更新
  async updateCollection(id, collectionData) {
    const collection = await Collection.findById(id);
    if (!collection) {
      return null;
    }

    // データを更新
    Object.assign(collection, collectionData);
    return await collection.save();
  },

  // コレクション削除
  async deleteCollection(id) {
    const collection = await Collection.findById(id);
    if (!collection) {
      return false;
    }

    return await collection.delete();
  },

  // 書籍をコレクションに追加
  async addBookToCollection(collectionId, bookId) {
    const collection = await Collection.findById(collectionId);
    if (!collection) {
      return false;
    }

    return await collection.addBook(bookId);
  },

  // 書籍をコレクションから削除
  async removeBookFromCollection(collectionId, bookId) {
    const collection = await Collection.findById(collectionId);
    if (!collection) {
      return false;
    }

    return await collection.removeBook(bookId);
  },

  // コレクション内の書籍取得
  async getCollectionBooks(collectionId, options = {}) {
    const collection = await Collection.findById(collectionId);
    if (!collection) {
      return [];
    }

    return await collection.getBooks(options);
  },

  // コレクション検索
  async searchCollections(query, options = {}) {
    if (!query || query.trim().length === 0) {
      return await Collection.findAll(options);
    }

    return await Collection.search(query, options);
  },

  // 統計情報取得
  async getStats() {
    return await Collection.getStats();
  }
};