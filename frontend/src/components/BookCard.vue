<template>
  <div 
    class="bg-white rounded-lg shadow-sm hover:shadow-md transition-shadow duration-200 cursor-pointer"
    @click="handleClick"
  >
    <!-- 書影 -->
    <div class="aspect-[3/4] relative overflow-hidden rounded-t-lg bg-gray-100">
      <img
        v-if="book.cover_medium || book.cover_url"
        :src="book.cover_medium || book.cover_url"
        :alt="book.title"
        class="w-full h-full object-cover transition-transform duration-200"
        @error="handleImageError"
      />
      <div
        v-else
        class="w-full h-full flex items-center justify-center bg-gradient-to-br from-gray-100 to-gray-200"
      >
        <div class="text-center">
          <div class="text-4xl text-gray-400 mb-2">📚</div>
          <div class="text-xs text-gray-500 px-2">
            {{ book.title.substring(0, 20) }}{{ book.title.length > 20 ? '...' : '' }}
          </div>
        </div>
      </div>
      
      <!-- プラットフォームバッジ -->
      <div class="absolute top-2 right-2">
        <span 
          class="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium"
          :class="platformBadgeClass"
        >
          {{ platformLabel }}
        </span>
      </div>
      
      <!-- 読書進捗（Kindleの場合） -->
      <div 
        v-if="book.reading_progress && book.reading_progress > 0"
        class="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/50 to-transparent p-2"
      >
        <div class="w-full bg-gray-200 rounded-full h-1">
          <div 
            class="bg-blue-500 h-1 rounded-full transition-all duration-300"
            :style="{ width: `${book.reading_progress}%` }"
          ></div>
        </div>
        <div class="text-white text-xs mt-1">
          {{ book.reading_progress }}% 完了
        </div>
      </div>
    </div>

    <!-- 書籍情報 -->
    <div class="p-4">
      <h3 
        class="font-medium text-gray-900 text-sm leading-5 mb-1 line-clamp-2"
        :title="book.title"
      >
        {{ book.title }}
      </h3>
      <p 
        class="text-gray-600 text-xs mb-2 line-clamp-1"
        :title="book.authors"
      >
        {{ book.authors }}
      </p>
      
      <!-- 追加情報 -->
      <div class="flex items-center justify-between text-xs text-gray-500">
        <span v-if="book.published_date">
          {{ formatDate(book.published_date) }}
        </span>
        <span v-if="book.purchase_date">
          購入: {{ formatDate(book.purchase_date) }}
        </span>
      </div>
    </div>

    <!-- ホバー時のアクションボタン（一時的に無効化） -->
    <!-- 
    <div class="absolute inset-0 bg-black/0 group-hover:bg-black/10 transition-colors duration-200 rounded-lg">
      <div class="absolute top-2 left-2 opacity-0 group-hover:opacity-100 transition-opacity duration-200">
        <button
          @click.stop="toggleFavorite"
          class="p-1 bg-white/90 rounded-full shadow-sm hover:bg-white"
          :title="isFavorite ? 'お気に入りから削除' : 'お気に入りに追加'"
        >
          <svg 
            class="w-4 h-4"
            :class="isFavorite ? 'text-red-500' : 'text-gray-400'"
            fill="currentColor" 
            viewBox="0 0 20 20"
          >
            <path d="M3.172 5.172a4 4 0 015.656 0L10 6.343l1.172-1.171a4 4 0 115.656 5.656L10 17.657l-6.828-6.829a4 4 0 010-5.656z" />
          </svg>
        </button>
      </div>
    </div>
    -->
  </div>
</template>

<script>
export default {
  name: 'BookCard',
  props: {
    book: {
      type: Object,
      required: true
    }
  },
  emits: ['click', 'favorite-toggle'],
  computed: {
    platformLabel() {
      const labels = {
        'kindle': 'Kindle',
        'apple-books': 'Apple Books',
        'book-walker': 'BOOK WALKER',
        'local': 'ローカル',
        'csv': 'CSV'
      }
      return labels[this.book.platform] || this.book.platform
    },

    platformBadgeClass() {
      const classes = {
        'kindle': 'bg-orange-100 text-orange-800',
        'apple-books': 'bg-blue-100 text-blue-800',
        'book-walker': 'bg-green-100 text-green-800',
        'local': 'bg-gray-100 text-gray-800',
        'csv': 'bg-purple-100 text-purple-800'
      }
      return classes[this.book.platform] || 'bg-gray-100 text-gray-800'
    },

    isFavorite() {
      // TODO: お気に入り機能の実装
      return false
    }
  },
  methods: {
    handleClick() {
      this.$emit('click', this.book)
    },

    handleImageError(event) {
      // 画像読み込みエラー時はデフォルト表示に切り替え
      event.target.style.display = 'none'
    },

    toggleFavorite() {
      this.$emit('favorite-toggle', this.book)
    },

    formatDate(dateString) {
      if (!dateString) return ''
      
      try {
        const date = new Date(dateString)
        return date.toLocaleDateString('ja-JP', {
          year: 'numeric',
          month: 'short'
        })
      } catch (error) {
        return dateString
      }
    }
  }
}
</script>

<style scoped>
.line-clamp-1 {
  display: -webkit-box;
  -webkit-line-clamp: 1;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.line-clamp-2 {
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}
</style>