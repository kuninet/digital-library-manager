<template>
  <div 
    class="bg-white rounded-lg shadow-sm border border-gray-200 p-4 hover:shadow-md transition-shadow cursor-pointer"
    @click="handleClick"
  >
    <div class="flex items-center space-x-4">
      <!-- 書籍カバー -->
      <div class="flex-shrink-0">
        <div class="w-16 h-20 bg-gray-200 rounded-md flex items-center justify-center overflow-hidden">
          <img
            v-if="book.cover_url"
            :src="book.cover_url"
            :alt="book.title"
            class="w-full h-full object-cover"
            @error="handleImageError"
          />
          <div v-else class="text-gray-400 text-xs text-center px-1">
            📚
          </div>
        </div>
      </div>

      <!-- 書籍情報 -->
      <div class="flex-1 min-w-0">
        <div class="flex items-start justify-between">
          <div class="flex-1 min-w-0">
            <!-- タイトル -->
            <h3 class="text-lg font-medium text-gray-900 truncate">
              {{ book.title }}
            </h3>
            
            <!-- 著者 -->
            <p class="text-sm text-gray-600 mt-1">
              {{ book.authors || '著者不明' }}
            </p>
            
            <!-- メタデータ -->
            <div class="flex items-center space-x-4 mt-2 text-xs text-gray-500">
              <!-- プラットフォーム -->
              <span v-if="book.platform" class="inline-flex items-center px-2 py-1 rounded-full bg-blue-100 text-blue-800">
                {{ book.platform }}
              </span>
              
              <!-- 追加日 -->
              <span v-if="book.created_at">
                {{ formatDate(book.created_at) }}
              </span>
              
              <!-- ファイルサイズ -->
              <span v-if="book.file_size">
                {{ formatFileSize(book.file_size) }}
              </span>
            </div>
          </div>

          <!-- アクションボタン -->
          <div class="flex items-center space-x-2 ml-4">
            <!-- お気に入りボタン -->
            <button
              @click.stop="handleFavoriteToggle"
              class="p-2 rounded-full hover:bg-gray-100 transition-colors"
              :class="book.is_favorite ? 'text-red-500' : 'text-gray-400'"
            >
              <svg class="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                <path d="M3.172 5.172a4 4 0 015.656 0L10 6.343l1.172-1.171a4 4 0 115.656 5.656L10 17.657l-6.828-6.829a4 4 0 010-5.656z" />
              </svg>
            </button>

            <!-- メニューボタン -->
            <button
              @click.stop="handleMenuClick"
              class="p-2 rounded-full hover:bg-gray-100 transition-colors text-gray-400"
            >
              <svg class="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                <path d="M10 6a2 2 0 110-4 2 2 0 010 4zM10 12a2 2 0 110-4 2 2 0 010 4zM10 18a2 2 0 110-4 2 2 0 010 4z" />
              </svg>
            </button>
          </div>
        </div>

        <!-- 説明文（あれば） -->
        <p v-if="book.description" class="text-sm text-gray-600 mt-2 line-clamp-2">
          {{ book.description }}
        </p>
      </div>
    </div>
  </div>
</template>

<script>
export default {
  name: 'BookListItem',
  props: {
    book: {
      type: Object,
      required: true
    }
  },
  emits: ['click', 'favorite-toggle', 'menu-click'],
  methods: {
    handleClick() {
      this.$emit('click', this.book)
    },

    handleFavoriteToggle() {
      this.$emit('favorite-toggle', this.book)
    },

    handleMenuClick() {
      this.$emit('menu-click', this.book)
    },

    handleImageError(event) {
      // 画像読み込みエラー時の処理
      event.target.style.display = 'none'
    },

    formatDate(dateString) {
      try {
        const date = new Date(dateString)
        return date.toLocaleDateString('ja-JP', {
          year: 'numeric',
          month: 'short',
          day: 'numeric'
        })
      } catch (error) {
        return ''
      }
    },

    formatFileSize(bytes) {
      if (!bytes) return ''
      
      const sizes = ['B', 'KB', 'MB', 'GB']
      const i = Math.floor(Math.log(bytes) / Math.log(1024))
      return Math.round(bytes / Math.pow(1024, i) * 100) / 100 + ' ' + sizes[i]
    }
  }
}
</script>

<style scoped>
.line-clamp-2 {
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}
</style>