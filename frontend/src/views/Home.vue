<template>
  <div class="px-4 py-6">
    <!-- ヘッダー -->
    <div class="sm:flex sm:items-center mb-6">
      <div class="sm:flex-auto">
        <h1 class="text-2xl font-semibold text-gray-900">書籍一覧</h1>
        <p class="mt-2 text-sm text-gray-700">
          登録された電子書籍の一覧です。
        </p>
      </div>
      <div class="mt-4 sm:mt-0 sm:ml-16 sm:flex-none flex items-center space-x-3">
        <!-- 表示モード切り替え -->
        <div class="flex rounded-md shadow-sm">
          <button
            @click="uiStore.setViewMode('grid')"
            class="relative inline-flex items-center px-3 py-2 rounded-l-md border text-sm font-medium focus:z-10 focus:outline-none focus:ring-1 focus:ring-blue-500"
            :class="uiStore.isGridView 
              ? 'bg-blue-50 border-blue-500 text-blue-700' 
              : 'bg-white border-gray-300 text-gray-700 hover:bg-gray-50'"
          >
            <svg class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2V6zM14 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V6zM4 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2zM14 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z" />
            </svg>
          </button>
          <button
            @click="uiStore.setViewMode('list')"
            class="relative inline-flex items-center px-3 py-2 rounded-r-md border border-l-0 text-sm font-medium focus:z-10 focus:outline-none focus:ring-1 focus:ring-blue-500"
            :class="uiStore.isListView 
              ? 'bg-blue-50 border-blue-500 text-blue-700' 
              : 'bg-white border-gray-300 text-gray-700 hover:bg-gray-50'"
          >
            <svg class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 6h16M4 10h16M4 14h16M4 18h16" />
            </svg>
          </button>
        </div>

        <!-- フィルタパネル切り替え -->
        <button
          @click="showFilterPanel = !showFilterPanel"
          class="inline-flex items-center px-3 py-2 border border-gray-300 shadow-sm text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
        >
          <svg class="w-4 h-4 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 4a1 1 0 011-1h16a1 1 0 011 1v2.586a1 1 0 01-.293.707l-6.414 6.414a1 1 0 00-.293.707V17l-4 4v-6.586a1 1 0 00-.293-.707L3.293 7.207A1 1 0 013 6.5V4z" />
          </svg>
          フィルタ
        </button>

        <!-- 書籍追加ボタン -->
        <div class="flex space-x-2">
          <!-- 全削除ボタン -->
          <button
            @click="handleDeleteAllBooks"
            class="inline-flex items-center justify-center rounded-md border border-red-300 bg-white px-3 py-2 text-sm font-medium text-red-700 shadow-sm hover:bg-red-50 focus:outline-none focus:ring-2 focus:ring-red-500 focus:ring-offset-2"
            :disabled="booksStore.totalBooks === 0"
          >
            <svg class="w-4 h-4 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
            </svg>
            全削除
          </button>

          <!-- 手動追加ボタン -->
          <button
            @click="handleManualAddBook"
            class="inline-flex items-center justify-center rounded-md border border-gray-300 bg-white px-3 py-2 text-sm font-medium text-gray-700 shadow-sm hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2"
          >
            <svg class="w-4 h-4 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
            </svg>
            手動追加
          </button>

          <!-- インポートボタン -->
          <button
            @click="handleAddBook"
            class="inline-flex items-center justify-center rounded-md border border-transparent bg-blue-600 px-4 py-2 text-sm font-medium text-white shadow-sm hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2"
          >
            <svg class="w-4 h-4 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M9 19l3 3m0 0l3-3m-3 3V10" />
            </svg>
            インポート
          </button>
        </div>
      </div>
    </div>

    <!-- 検索バー -->
    <div class="mb-6">
      <SearchBar
        v-model="searchQuery"
        :platform-options="booksStore.platformOptions"
        @search="handleSearch"
        @filter-change="handleFilterChange"
        @clear="handleSearchClear"
      />
    </div>

    <!-- メインコンテンツ -->
    <div class="flex gap-6">
      <!-- フィルタパネル -->
      <div v-if="showFilterPanel" class="flex-shrink-0">
        <FilterPanel
          :platform-options="booksStore.platformOptions"
          @filter-change="handleFilterPanelChange"
        />
      </div>

      <!-- 書籍一覧 -->
      <div class="flex-1">
        <BookGrid
          :books="booksStore.filteredBooks"
          :loading="booksStore.loading"
          :error="booksStore.error"
          :total-books="booksStore.totalBooks"
          :has-more="booksStore.pagination.hasMore"
          @book-click="handleBookClick"
          @favorite-toggle="handleFavoriteToggle"
          @load-more="handleLoadMore"
          @retry="handleRetry"
        />
      </div>
    </div>

    <!-- 書籍フォーム -->
    <BookForm
      :show="showBookForm"
      :book="editingBook"
      @close="handleBookFormClose"
      @save="handleBookSave"
    />

    <!-- 書籍詳細モーダル -->
    <BookDetail
      :show="showBookDetail"
      :book="selectedBook"
      @close="handleBookDetailClose"
      @edit="handleBookEdit"
      @delete="handleBookDelete"
    />

    <!-- インポートウィザード -->
    <ImportWizard
      :show="showImportWizard"
      @close="handleImportWizardClose"
      @import-complete="handleImportComplete"
    />
  </div>
</template>

<script>
import { useBooksStore } from '../stores/books.js'
import { useUIStore } from '../stores/ui.js'
import SearchBar from '../components/SearchBar.vue'
import FilterPanel from '../components/FilterPanel.vue'
import BookGrid from '../components/BookGrid.vue'
import BookDetail from '../components/BookDetail.vue'
import BookForm from '../components/BookForm.vue'
import ImportWizard from '../components/ImportWizard.vue'

export default {
  name: 'Home',
  components: {
    SearchBar,
    FilterPanel,
    BookGrid,
    BookDetail,
    BookForm,
    ImportWizard
  },
  setup() {
    const booksStore = useBooksStore()
    const uiStore = useUIStore()
    
    return {
      booksStore,
      uiStore
    }
  },
  data() {
    return {
      searchQuery: '',
      showFilterPanel: false,
      selectedBook: null,
      showBookDetail: false,
      showBookForm: false,
      editingBook: null,
      showImportWizard: false
    }
  },
  async mounted() {
    // 初回データ読み込み
    await this.booksStore.fetchBooks()
  },
  methods: {
    handleSearch(searchData) {
      this.booksStore.searchBooks(searchData.query)
      if (searchData.platform) {
        this.booksStore.filterByPlatform(searchData.platform)
      }
    },

    handleFilterChange(filters) {
      if (filters.platform) {
        this.booksStore.filterByPlatform(filters.platform)
      }
      // TODO: 並び順の実装
    },

    handleFilterPanelChange(filters) {
      // TODO: 詳細フィルタの実装
      console.log('Filter panel change:', filters)
    },

    handleSearchClear() {
      this.searchQuery = ''
      this.booksStore.clearFilters()
    },

    handleBookClick(book) {
      this.selectedBook = book
      this.showBookDetail = true
    },

    handleBookDetailClose() {
      this.showBookDetail = false
      this.selectedBook = null
    },

    handleBookEdit(book) {
      this.editingBook = book
      this.showBookForm = true
      this.showBookDetail = false
    },

    async handleBookDelete(book) {
      if (confirm(`「${book.title}」を削除しますか？`)) {
        try {
          await this.booksStore.deleteBook(book.id)
          this.showBookDetail = false
          // 成功メッセージ（オプション）
          console.log(`「${book.title}」を削除しました`)
        } catch (error) {
          alert(`削除に失敗しました: ${error.message}`)
        }
      }
    },

    handleFavoriteToggle(book) {
      // TODO: お気に入り機能の実装
      console.log('Toggle favorite:', book)
    },

    handleManualAddBook() {
      // 手動で書籍を追加
      this.editingBook = null
      this.showBookForm = true
    },

    async handleAddBook() {
      // インポートウィザードを開く
      this.showImportWizard = true
    },

    handleBookFormClose() {
      this.showBookForm = false
      this.editingBook = null
    },

    async handleBookSave(saveData) {
      try {
        if (saveData.isEdit) {
          // 書籍を更新
          await this.booksStore.updateBook(saveData.id, saveData.data)
          console.log('書籍を更新しました')
        } else {
          // 新しい書籍を作成
          await this.booksStore.createBook(saveData.data)
          console.log('書籍を追加しました')
        }
        
        // フォームを閉じる
        this.showBookForm = false
        this.editingBook = null
        
      } catch (error) {
        // エラーはBookFormコンポーネントで処理される
        throw error
      }
    },

    handleImportWizardClose() {
      this.showImportWizard = false
    },

    async handleImportComplete(importData) {
      console.log('インポート完了:', importData)
      
      // 書籍一覧を再読み込み
      await this.booksStore.refreshBooks()
      
      // ウィザードを閉じる
      this.showImportWizard = false
      
      // 成功メッセージを表示（オプション）
      if (importData.results && importData.results.importedBooks > 0) {
        console.log(`${importData.results.importedBooks}冊の書籍をインポートしました`)
      }
    },

    async handleLoadMore() {
      await this.booksStore.loadMoreBooks()
    },

    async handleRetry() {
      await this.booksStore.refreshBooks()
    },

    async handleDeleteAllBooks() {
      // 二重確認
      const firstConfirm = confirm('⚠️ 警告: すべての書籍を削除しますか？\n\nこの操作は取り消せません。')
      if (!firstConfirm) {
        return
      }

      const secondConfirm = confirm('本当にすべての書籍を削除しますか？\n\n「OK」を押すとすべての書籍が完全に削除されます。')
      if (!secondConfirm) {
        return
      }

      try {
        await this.booksStore.deleteAllBooks()
        console.log('すべての書籍を削除しました')
        
        // 書籍一覧を再読み込み
        await this.booksStore.refreshBooks()
        
      } catch (error) {
        alert(`全削除に失敗しました: ${error.message}`)
      }
    }
  }
}
</script>