<template>
  <div
    v-if="show && book"
    class="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50"
    @click="handleBackdropClick"
  >
    <div
      class="relative top-20 mx-auto p-5 border w-11/12 max-w-2xl shadow-lg rounded-md bg-white"
      @click.stop
    >
      <!-- ヘッダー -->
      <div class="flex items-center justify-between mb-4">
        <h3 class="text-lg font-medium text-gray-900">書籍詳細</h3>
        <button
          @click="$emit('close')"
          class="text-gray-400 hover:text-gray-600 focus:outline-none"
        >
          <svg class="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>
      </div>

      <!-- コンテンツ -->
      <div class="flex gap-6">
        <!-- 書影 -->
        <div class="flex-shrink-0">
          <div class="w-32 h-48 bg-gray-100 rounded overflow-hidden">
            <img
              v-if="book.cover_large || book.cover_medium || book.cover_url"
              :src="book.cover_large || book.cover_medium || book.cover_url"
              :alt="book.title"
              class="w-full h-full object-cover"
              @error="handleImageError"
            />
            <div v-else class="w-full h-full flex items-center justify-center text-gray-400">
              <div class="text-center">
                <div class="text-3xl mb-2">📚</div>
                <div class="text-xs">書影なし</div>
              </div>
            </div>
          </div>
        </div>

        <!-- 詳細情報 -->
        <div class="flex-1">
          <h4 class="text-xl font-semibold text-gray-900 mb-2">{{ book.title }}</h4>
          <p class="text-gray-600 mb-3">{{ book.authors }}</p>
          
          <!-- プラットフォーム情報 -->
          <div class="mb-4">
            <span 
              class="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium"
              :class="platformBadgeClass"
            >
              {{ platformLabel }}
            </span>
          </div>

          <!-- 読書進捗（Kindleの場合） -->
          <div v-if="book.reading_progress && book.reading_progress > 0" class="mb-4">
            <div class="flex items-center justify-between text-sm text-gray-600 mb-1">
              <span>読書進捗</span>
              <span>{{ book.reading_progress }}%</span>
            </div>
            <div class="w-full bg-gray-200 rounded-full h-2">
              <div 
                class="bg-blue-500 h-2 rounded-full transition-all duration-300"
                :style="{ width: `${book.reading_progress}%` }"
              ></div>
            </div>
          </div>

          <!-- 説明 -->
          <div v-if="book.description" class="mb-4">
            <h5 class="text-sm font-medium text-gray-900 mb-2">説明</h5>
            <p class="text-sm text-gray-600 leading-relaxed">{{ book.description }}</p>
          </div>

          <!-- メタデータ -->
          <div class="grid grid-cols-2 gap-4 text-sm mb-6">
            <div v-if="book.published_date">
              <span class="font-medium text-gray-900">出版日:</span>
              <span class="text-gray-600 ml-1">{{ formatDate(book.published_date) }}</span>
            </div>
            <div v-if="book.purchase_date">
              <span class="font-medium text-gray-900">購入日:</span>
              <span class="text-gray-600 ml-1">{{ formatDate(book.purchase_date) }}</span>
            </div>
            <div v-if="book.platform_id">
              <span class="font-medium text-gray-900">ID:</span>
              <span class="text-gray-600 ml-1">{{ book.platform_id }}</span>
            </div>
          </div>
        </div>
      </div>

      <!-- 外部リンクセクション -->
      <div class="border-t pt-4 mt-6">
        <h5 class="text-sm font-medium text-gray-900 mb-3">アクション</h5>
        <div class="flex flex-wrap gap-3">
          <!-- プラットフォーム別リンク -->
          <div v-if="externalLink">
            <!-- Kindle以外の場合は通常のリンク -->
            <a
              v-if="book.platform !== 'kindle'"
              :href="externalLink.url"
              target="_blank"
              rel="noopener noreferrer"
              class="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md text-white shadow-sm focus:outline-none focus:ring-2 focus:ring-offset-2"
              :class="externalLink.buttonClass"
            >
              <svg class="w-4 h-4 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
              </svg>
              {{ externalLink.label }}
            </a>

            <!-- Kindleの場合は選択ボタン -->
            <div v-else class="relative">
              <button
                @click="showKindleLinkOptions"
                class="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md text-white shadow-sm focus:outline-none focus:ring-2 focus:ring-offset-2"
                :class="externalLink.buttonClass"
              >
                <svg class="w-4 h-4 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
                </svg>
                {{ externalLink.label }}
                <svg class="w-4 h-4 ml-1" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 9l-7 7-7-7" />
                </svg>
              </button>

              <!-- Kindle選択オプション -->
              <div
                v-if="showKindleOptions"
                class="absolute z-10 mt-2 w-64 bg-white rounded-md shadow-lg ring-1 ring-black ring-opacity-5"
              >
                <div class="py-1">
                  <button
                    v-for="option in kindleLinkOptions"
                    :key="option.label"
                    @click="selectKindleLink(option.url)"
                    class="block w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-100"
                  >
                    <div class="font-medium">{{ option.label }}</div>
                    <div class="text-xs text-gray-500">{{ option.description }}</div>
                  </button>
                </div>
              </div>
            </div>
          </div>

          <!-- ローカルファイルダウンロード -->
          <a
            v-if="book.file_path"
            :href="`/api/books/${book.id}/download`"
            target="_blank"
            class="inline-flex items-center px-4 py-2 border border-gray-300 text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
          >
            <svg class="w-4 h-4 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
            </svg>
            ファイルをダウンロード
          </a>

          <!-- 編集ボタン -->
          <button
            @click="$emit('edit', book)"
            class="inline-flex items-center px-4 py-2 border border-gray-300 text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
          >
            <svg class="w-4 h-4 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
            </svg>
            編集
          </button>

          <!-- 削除ボタン -->
          <button
            @click="$emit('delete', book)"
            class="inline-flex items-center px-4 py-2 border border-red-300 text-sm font-medium rounded-md text-red-700 bg-white hover:bg-red-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-red-500"
          >
            <svg class="w-4 h-4 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
            </svg>
            削除
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<script>
export default {
  name: 'BookDetail',
  props: {
    show: {
      type: Boolean,
      default: false
    },
    book: {
      type: Object,
      default: null
    }
  },
  emits: ['close', 'edit', 'delete'],
  data() {
    return {
      showKindleOptions: false,
      kindleLinkOptions: []
    }
  },
  computed: {
    platformLabel() {
      const labels = {
        'kindle': 'Kindle',
        'apple-books': 'Apple Books',
        'book-walker': 'BOOK WALKER',
        'local': 'ローカル',
        'csv': 'CSV'
      }
      return labels[this.book?.platform] || this.book?.platform
    },

    platformBadgeClass() {
      const classes = {
        'kindle': 'bg-orange-100 text-orange-800',
        'apple-books': 'bg-blue-100 text-blue-800',
        'book-walker': 'bg-green-100 text-green-800',
        'local': 'bg-gray-100 text-gray-800',
        'csv': 'bg-purple-100 text-purple-800'
      }
      return classes[this.book?.platform] || 'bg-gray-100 text-gray-800'
    },

    externalLink() {
      if (!this.book) return null

      switch (this.book.platform) {
        case 'kindle':
          return {
            url: this.generateKindleLink(),
            label: 'Kindle Cloud Readerで読む',
            buttonClass: 'bg-orange-600 hover:bg-orange-700 focus:ring-orange-500'
          }
        
        case 'apple-books':
          return {
            url: this.generateAppleBooksLink(),
            label: 'Apple Booksで開く',
            buttonClass: 'bg-blue-600 hover:bg-blue-700 focus:ring-blue-500'
          }
        
        case 'book-walker':
          return {
            url: this.generateBookWalkerLink(),
            label: 'BOOK WALKERで読む',
            buttonClass: 'bg-green-600 hover:bg-green-700 focus:ring-green-500'
          }
        
        default:
          return null
      }
    }
  },
  methods: {
    handleBackdropClick() {
      this.$emit('close')
    },

    handleImageError(event) {
      event.target.style.display = 'none'
    },

    formatDate(dateString) {
      if (!dateString) return ''
      
      try {
        const date = new Date(dateString)
        return date.toLocaleDateString('ja-JP', {
          year: 'numeric',
          month: 'long',
          day: 'numeric'
        })
      } catch (error) {
        return dateString
      }
    },

    generateKindleLink() {
      if (this.book.url) {
        return this.book.url
      }
      
      if (this.book.platform_id) {
        // ジャンルやタイトルから漫画かどうかを判定
        const isManga = this.detectManga(this.book)
        
        if (isManga) {
          // 漫画用のKindle Cloud Reader URL
          return `https://read.amazon.co.jp/manga/${this.book.platform_id}`
        } else {
          // 本用のKindle Cloud Reader URL
          return `https://read.amazon.co.jp/?asin=${this.book.platform_id}`
        }
      }
      
      // フォールバック: Amazon検索
      const searchQuery = encodeURIComponent(`${this.book.title} ${this.book.authors}`)
      return `https://www.amazon.co.jp/s?k=${searchQuery}&i=digital-text`
    },

    detectManga(book) {
      // メタデータのジャンル情報をチェック
      if (book.metadata) {
        const metadata = typeof book.metadata === 'string' 
          ? JSON.parse(book.metadata) 
          : book.metadata
        
        if (metadata.genre) {
          const genre = metadata.genre.toLowerCase()
          if (genre.includes('漫画') || genre.includes('manga') || genre.includes('comic')) {
            return true
          }
        }
        
        if (metadata.categories && Array.isArray(metadata.categories)) {
          const categories = metadata.categories.join(' ').toLowerCase()
          if (categories.includes('漫画') || categories.includes('manga') || categories.includes('comic')) {
            return true
          }
        }
      }
      
      // タイトルから推測
      const title = book.title.toLowerCase()
      const mangaKeywords = ['漫画', 'マンガ', 'manga', 'comic', 'コミック']
      
      for (const keyword of mangaKeywords) {
        if (title.includes(keyword)) {
          return true
        }
      }
      
      // デフォルトは本として扱う
      return false
    },

    // 手動でリンクタイプを選択する機能
    showKindleLinkOptions() {
      if (!this.book.platform_id) return
      
      const asin = this.book.platform_id
      const options = [
        {
          label: '本として読む',
          url: `https://read.amazon.co.jp/?asin=${asin}`,
          description: '通常の書籍用リーダー'
        },
        {
          label: '漫画として読む', 
          url: `https://read.amazon.co.jp/manga/${asin}`,
          description: '漫画専用リーダー'
        }
      ]
      
      // 選択ダイアログを表示
      this.kindleLinkOptions = options
      this.showKindleOptions = true
    },

    selectKindleLink(url) {
      this.showKindleOptions = false
      window.open(url, '_blank')
    },

    // クリック外でオプションを閉じる
    handleDocumentClick(event) {
      if (this.showKindleOptions && !event.target.closest('.relative')) {
        this.showKindleOptions = false
      }
    },

    generateAppleBooksLink() {
      if (this.book.url) {
        return this.book.url
      }
      
      if (this.book.platform_id) {
        // Apple Books URL (ISBN based)
        return `https://books.apple.com/jp/book/id${this.book.platform_id}`
      }
      
      // フォールバック: Apple Books検索
      const searchQuery = encodeURIComponent(`${this.book.title} ${this.book.authors}`)
      return `https://books.apple.com/jp/search?term=${searchQuery}`
    },

    generateBookWalkerLink() {
      if (this.book.url) {
        return this.book.url
      }
      
      // BOOK WALKER検索
      const searchQuery = encodeURIComponent(`${this.book.title} ${this.book.authors}`)
      return `https://bookwalker.jp/search/?word=${searchQuery}`
    }
  },
  mounted() {
    document.addEventListener('click', this.handleDocumentClick)
  },
  beforeUnmount() {
    document.removeEventListener('click', this.handleDocumentClick)
  }
}
</script>

<style scoped>
/* モーダルのアニメーション */
.modal-enter-active, .modal-leave-active {
  transition: opacity 0.3s;
}
.modal-enter-from, .modal-leave-to {
  opacity: 0;
}
</style>