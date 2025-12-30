import { defineStore } from 'pinia'
import { collectionAPI } from '../services/api.js'

export const useCollectionsStore = defineStore('collections', {
  state: () => ({
    collections: [],
    loading: false,
    error: null,
    selectedCollection: null,
    collectionBooks: []
  }),

  getters: {
    hasCollections: (state) => state.collections.length > 0,
    
    isLoading: (state) => state.loading,
    
    hasError: (state) => !!state.error,

    collectionOptions: (state) => {
      return state.collections.map(collection => ({
        value: collection.id,
        label: collection.name,
        color: collection.color
      }))
    },

    selectedCollectionData: (state) => {
      return state.collections.find(c => c.id === state.selectedCollection)
    }
  },

  actions: {
    async fetchCollections() {
      this.loading = true
      this.error = null

      try {
        const response = await collectionAPI.getAll()
        this.collections = response.collections || []
      } catch (error) {
        this.error = error.response?.data?.message || error.message || 'コレクションの取得に失敗しました'
        console.error('コレクション取得エラー:', error)
      } finally {
        this.loading = false
      }
    },

    async createCollection(collectionData) {
      this.loading = true
      this.error = null

      try {
        const newCollection = await collectionAPI.create(collectionData)
        this.collections.push(newCollection.collection)
        return newCollection.collection
      } catch (error) {
        this.error = error.response?.data?.message || error.message || 'コレクションの作成に失敗しました'
        throw error
      } finally {
        this.loading = false
      }
    },

    async updateCollection(id, collectionData) {
      this.loading = true
      this.error = null

      try {
        const updatedCollection = await collectionAPI.update(id, collectionData)
        const index = this.collections.findIndex(c => c.id === id)
        if (index !== -1) {
          this.collections[index] = updatedCollection.collection
        }
        return updatedCollection.collection
      } catch (error) {
        this.error = error.response?.data?.message || error.message || 'コレクションの更新に失敗しました'
        throw error
      } finally {
        this.loading = false
      }
    },

    async deleteCollection(id) {
      this.loading = true
      this.error = null

      try {
        await collectionAPI.delete(id)
        this.collections = this.collections.filter(c => c.id !== id)
        if (this.selectedCollection === id) {
          this.selectedCollection = null
          this.collectionBooks = []
        }
      } catch (error) {
        this.error = error.response?.data?.message || error.message || 'コレクションの削除に失敗しました'
        throw error
      } finally {
        this.loading = false
      }
    },

    async addBookToCollection(collectionId, bookId) {
      this.loading = true
      this.error = null

      try {
        await collectionAPI.addBook(collectionId, bookId)
        
        // 現在選択中のコレクションの場合、書籍リストを更新
        if (this.selectedCollection === collectionId) {
          await this.fetchCollectionBooks(collectionId)
        }
      } catch (error) {
        this.error = error.response?.data?.message || error.message || '書籍の追加に失敗しました'
        throw error
      } finally {
        this.loading = false
      }
    },

    async removeBookFromCollection(collectionId, bookId) {
      this.loading = true
      this.error = null

      try {
        await collectionAPI.removeBook(collectionId, bookId)
        
        // 現在選択中のコレクションの場合、書籍リストを更新
        if (this.selectedCollection === collectionId) {
          this.collectionBooks = this.collectionBooks.filter(book => book.id !== bookId)
        }
      } catch (error) {
        this.error = error.response?.data?.message || error.message || '書籍の削除に失敗しました'
        throw error
      } finally {
        this.loading = false
      }
    },

    async fetchCollectionBooks(collectionId) {
      this.loading = true
      this.error = null

      try {
        const response = await collectionAPI.getBooks(collectionId)
        this.collectionBooks = response.books || []
        this.selectedCollection = collectionId
      } catch (error) {
        this.error = error.response?.data?.message || error.message || 'コレクション内書籍の取得に失敗しました'
        console.error('コレクション書籍取得エラー:', error)
      } finally {
        this.loading = false
      }
    },

    selectCollection(collectionId) {
      if (collectionId !== this.selectedCollection) {
        this.selectedCollection = collectionId
        if (collectionId) {
          this.fetchCollectionBooks(collectionId)
        } else {
          this.collectionBooks = []
        }
      }
    },

    clearSelection() {
      this.selectedCollection = null
      this.collectionBooks = []
    },

    clearError() {
      this.error = null
    }
  }
})