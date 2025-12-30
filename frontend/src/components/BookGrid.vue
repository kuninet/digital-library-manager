<template>
  <div class="book-grid">
    <!-- ローディング状態 -->
    <div v-if="loading" class="flex justify-center items-center py-12">
      <div class="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      <span class="ml-2 text-gray-600">読み込み中...</span>
    </div>

    <!-- エラー状態 -->
    <div v-else-if="error" class="bg-red-50 border border-red-200 rounded-lg p-4 mb-6">
      <div class="flex">
        <div class="flex-shrink-0">
          <svg class="h-5 w-5 text-red-400" viewBox="0 0 20 20" fill="currentColor">
            <path fill-rule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clip-rule="evenodd" />
          </svg>
        </div>
        <div class="ml-3">
          <h3 class="text-sm font-medium text-red-800">エラーが発生しました</h3>
          <p class="mt-1 text-sm text-red-700">{{ error }}</p>
          <div class="mt-3">
            <button
              @click="$emit('retry')"
              class="text-sm bg-red-100 text-red-800 px-3 py-1 rounded hover:bg-red-200"
            >
              再試行
            </button>
          </div>
        </div>
      </div>
    </div>

    <!-- 書籍なし状態 -->
    <div v-else-if="!books.length" class="text-center py-12">
      <div class="text-gray-400 text-6xl mb-4">📚</div>
      <h3 class="text-lg font-medium text-gray-900 mb-2">
        {{ emptyMessage }}
      </h3>
      <p class="text-gray-500 mb-6">
        {{ emptyDescription }}
      </p>
      <slot name="empty-actions">
        <button
          @click="$emit('add-book')"
          class="inline-flex items-center px-4 py-2 border border-gray-300 shadow-sm text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50"
        >
          書籍を追加
        </button>
      </slot>
    </div>

    <!-- 書籍表示 -->
    <div v-else>

      <!-- 統計情報 -->
      <div v-if="showStats" class="mb-6 grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div class="bg-white rounded-lg shadow-sm p-4">
          <div class="text-2xl font-bold text-blue-600">{{ books.length }}</div>
          <div class="text-sm text-gray-600">表示中の書籍</div>
        </div>
        <div class="bg-white rounded-lg shadow-sm p-4">
          <div class="text-2xl font-bold text-green-600">{{ totalBooks }}</div>
          <div class="text-sm text-gray-600">総書籍数</div>
        </div>
        <div class="bg-white rounded-lg shadow-sm p-4">
          <div class="text-2xl font-bold text-purple-600">{{ platformCount }}</div>
          <div class="text-sm text-gray-600">プラットフォーム数</div>
        </div>
      </div>

      <!-- グリッド表示 -->
      <div 
        v-if="viewMode === 'grid'"
        class="grid gap-4 grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6"
      >
        <BookCard
          v-for="book in books"
          :key="book.id"
          :book="book"
          @click="handleBookClick"
          @favorite-toggle="handleFavoriteToggle"
        />
      </div>

      <!-- リスト表示 -->
      <div v-else-if="viewMode === 'list'" class="space-y-4">
        <BookListItem
          v-for="book in books"
          :key="book.id"
          :book="book"
          @click="handleBookClick"
          @favorite-toggle="handleFavoriteToggle"
        />
      </div>

      <!-- 無限スクロール用のローディング -->
      <div 
        v-if="hasMore && !loading"
        ref="loadMoreTrigger"
        class="flex justify-center py-8"
      >
        <button
          @click="$emit('load-more')"
          class="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
        >
          さらに読み込む
        </button>
      </div>

      <!-- 無限スクロール中のローディング -->
      <div v-if="hasMore && loading" class="flex justify-center py-8">
        <div class="animate-spin rounded-full h-6 w-6 border-b-2 border-blue-600"></div>
        <span class="ml-2 text-gray-600">読み込み中...</span>
      </div>
    </div>
  </div>
</template>

<script>
import BookCard from './BookCard.vue'
import BookListItem from './BookListItem.vue'
import { useUIStore } from '../stores/ui.js'

export default {
  name: 'BookGrid',
  components: {
    BookCard,
    BookListItem
  },
  setup() {
    const uiStore = useUIStore()
    return {
      uiStore
    }
  },
  props: {
    books: {
      type: Array,
      default: () => []
    },
    loading: {
      type: Boolean,
      default: false
    },
    error: {
      type: String,
      default: null
    },
    totalBooks: {
      type: Number,
      default: 0
    },
    hasMore: {
      type: Boolean,
      default: false
    },
    emptyMessage: {
      type: String,
      default: '書籍がまだ登録されていません'
    },
    emptyDescription: {
      type: String,
      default: '書籍を追加するか、インポート機能を使用して書籍を登録してください。'
    },
    showStats: {
      type: Boolean,
      default: true
    },
    columns: {
      type: Object,
      default: () => ({
        sm: 2,
        md: 3,
        lg: 4,
        xl: 5,
        '2xl': 6
      })
    }
  },
  emits: ['book-click', 'favorite-toggle', 'add-book', 'load-more', 'retry'],
  computed: {
    gridClasses() {
      // 固定のクラス名を使用してTailwindCSSの問題を回避
      return 'grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6'
    },

    platformCount() {
      const platforms = new Set(this.books.map(book => book.platform))
      return platforms.size
    },

    viewMode() {
      return this.uiStore.viewMode
    }
  },
  mounted() {
    // 無限スクロールの設定
    if (this.hasMore) {
      this.setupInfiniteScroll()
    }
  },
  methods: {
    handleBookClick(book) {
      this.$emit('book-click', book)
    },

    handleFavoriteToggle(book) {
      this.$emit('favorite-toggle', book)
    },

    setupInfiniteScroll() {
      const options = {
        root: null,
        rootMargin: '100px',
        threshold: 0.1
      }

      this.observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
          if (entry.isIntersecting && this.hasMore && !this.loading) {
            this.$emit('load-more')
          }
        })
      }, options)

      this.$nextTick(() => {
        if (this.$refs.loadMoreTrigger) {
          this.observer.observe(this.$refs.loadMoreTrigger)
        }
      })
    }
  },
  beforeUnmount() {
    if (this.observer) {
      this.observer.disconnect()
    }
  }
}
</script>

<style scoped>
.book-grid {
  @apply w-full;
}
</style>