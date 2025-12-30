import { defineStore } from 'pinia'
import { bookAPI } from '../services/api.js'

export const useBooksStore = defineStore('books', {
  state: () => ({
    books: [],
    loading: false,
    error: null,
    searchQuery: '',
    selectedPlatform: '',
    currentPage: 1,
    totalBooks: 0,
    pagination: {
      limit: 20,
      offset: 0,
      hasMore: false
    },
    statistics: {
      total: 0,
      byPlatform: []
    }
  }),

  getters: {
    filteredBooks: (state) => {
      // 検索クエリがある場合は、サーバーサイド検索結果をそのまま返す
      if (state.searchQuery) {
        return state.books
      }

      let filtered = state.books

      // プラットフォームフィルタ（検索時以外）
      if (state.selectedPlatform) {
        filtered = filtered.filter(book => book.platform === state.selectedPlatform)
      }

      return filtered
    },

    platformOptions: (state) => {
      const platforms = [...new Set(state.books.map(book => book.platform))]
      return platforms.map(platform => ({
        value: platform,
        label: platform.charAt(0).toUpperCase() + platform.slice(1).replace('-', ' ')
      }))
    },

    hasBooks: (state) => state.books.length > 0,
    
    isLoading: (state) => state.loading,
    
    hasError: (state) => !!state.error
  },

  actions: {
    async fetchBooks(options = {}) {
      this.loading = true
      this.error = null

      try {
        const params = {
          limit: options.limit || this.pagination.limit,
          offset: options.offset || this.pagination.offset,
          platform: options.platform || this.selectedPlatform,
          orderBy: options.orderBy || 'created_at DESC'
        }

        const response = await bookAPI.getAll(params)
        
        if (options.append) {
          this.books.push(...response.books)
        } else {
          this.books = response.books
        }

        this.pagination = response.pagination || this.pagination
        this.statistics = response.stats || this.statistics
        this.totalBooks = response.stats?.total || this.books.length

      } catch (error) {
        this.error = error.response?.data?.message || error.message || '書籍の取得に失敗しました'
        console.error('書籍取得エラー:', error)
      } finally {
        this.loading = false
      }
    },

    async loadMoreBooks() {
      if (this.pagination.hasMore && !this.loading) {
        const nextOffset = this.pagination.offset + this.pagination.limit
        await this.fetchBooks({
          offset: nextOffset,
          append: true
        })
      }
    },

    async refreshBooks() {
      this.currentPage = 1
      this.pagination.offset = 0
      await this.fetchBooks()
    },

    async searchBooks(query) {
      this.searchQuery = query
      this.currentPage = 1
      this.pagination.offset = 0
      
      // サーバーサイド検索を使用（全書籍を対象）
      if (query.trim()) {
        await this.fetchBooksWithSearch(query.trim())
      } else {
        await this.fetchBooks()
      }
    },

    async fetchBooksWithSearch(query) {
      this.loading = true
      this.error = null

      try {
        const params = {
          q: query,
          platform: this.selectedPlatform,
          limit: this.pagination.limit,
          offset: this.pagination.offset
        }

        const response = await bookAPI.search(params)
        
        this.books = response.results || []
        this.totalBooks = response.count || 0
        this.pagination.hasMore = response.hasMore || false

      } catch (error) {
        this.error = error.response?.data?.message || error.message || '検索に失敗しました'
        console.error('検索エラー:', error)
      } finally {
        this.loading = false
      }
    },

    async filterByPlatform(platform) {
      this.selectedPlatform = platform
      this.currentPage = 1
      this.pagination.offset = 0
      await this.fetchBooks({ platform })
    },

    clearFilters() {
      this.searchQuery = ''
      this.selectedPlatform = ''
      this.currentPage = 1
      this.pagination.offset = 0
      this.fetchBooks()
    },

    async createBook(bookData) {
      this.loading = true
      this.error = null

      try {
        const newBook = await bookAPI.create(bookData)
        this.books.unshift(newBook.book)
        this.totalBooks++
        return newBook.book
      } catch (error) {
        this.error = error.response?.data?.message || error.message || '書籍の作成に失敗しました'
        throw error
      } finally {
        this.loading = false
      }
    },

    async updateBook(id, bookData) {
      this.loading = true
      this.error = null

      try {
        const updatedBook = await bookAPI.update(id, bookData)
        const index = this.books.findIndex(book => book.id === id)
        if (index !== -1) {
          this.books[index] = updatedBook.book
        }
        return updatedBook.book
      } catch (error) {
        this.error = error.response?.data?.message || error.message || '書籍の更新に失敗しました'
        throw error
      } finally {
        this.loading = false
      }
    },

    async deleteBook(id) {
      this.loading = true
      this.error = null

      try {
        await bookAPI.delete(id)
        this.books = this.books.filter(book => book.id !== id)
        this.totalBooks--
      } catch (error) {
        this.error = error.response?.data?.message || error.message || '書籍の削除に失敗しました'
        throw error
      } finally {
        this.loading = false
      }
    },

    async deleteAllBooks() {
      this.loading = true
      this.error = null

      try {
        const result = await bookAPI.deleteAll()
        this.books = []
        this.totalBooks = 0
        this.statistics = {
          total: 0,
          byPlatform: []
        }
        console.log(result.message)
        return result
      } catch (error) {
        this.error = error.response?.data?.message || error.message || 'すべての書籍の削除に失敗しました'
        throw error
      } finally {
        this.loading = false
      }
    },

    clearError() {
      this.error = null
    }
  }
})