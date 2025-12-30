<template>
  <div
    v-if="show"
    class="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50"
    @click="handleBackdropClick"
  >
    <div
      class="relative top-10 mx-auto p-5 border w-11/12 max-w-2xl shadow-lg rounded-md bg-white"
      @click.stop
    >
      <!-- ヘッダー -->
      <div class="flex items-center justify-between mb-6">
        <h3 class="text-lg font-medium text-gray-900">
          {{ isEditMode ? '書籍を編集' : '書籍を追加' }}
        </h3>
        <button
          @click="$emit('close')"
          class="text-gray-400 hover:text-gray-600 focus:outline-none"
        >
          <svg class="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>
      </div>

      <!-- フォーム -->
      <form @submit.prevent="handleSubmit" class="space-y-6">
        <!-- 基本情報 -->
        <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
          <!-- タイトル -->
          <div class="md:col-span-2">
            <label for="title" class="block text-sm font-medium text-gray-700 mb-2">
              タイトル <span class="text-red-500">*</span>
            </label>
            <input
              id="title"
              v-model="formData.title"
              type="text"
              required
              class="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500"
              placeholder="書籍のタイトルを入力"
            />
          </div>

          <!-- 著者 -->
          <div class="md:col-span-2">
            <label for="authors" class="block text-sm font-medium text-gray-700 mb-2">
              著者 <span class="text-red-500">*</span>
            </label>
            <input
              id="authors"
              v-model="formData.authors"
              type="text"
              required
              class="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500"
              placeholder="著者名を入力（複数の場合はカンマ区切り）"
            />
          </div>

          <!-- プラットフォーム -->
          <div>
            <label for="platform" class="block text-sm font-medium text-gray-700 mb-2">
              プラットフォーム <span class="text-red-500">*</span>
            </label>
            <select
              id="platform"
              v-model="formData.platform"
              required
              class="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500"
            >
              <option value="">選択してください</option>
              <option value="kindle">Kindle</option>
              <option value="apple-books">Apple Books</option>
              <option value="book-walker">BOOK WALKER</option>
              <option value="local">ローカル</option>
              <option value="other">その他</option>
            </select>
          </div>

          <!-- プラットフォームID -->
          <div>
            <label for="platform_id" class="block text-sm font-medium text-gray-700 mb-2">
              プラットフォームID
            </label>
            <input
              id="platform_id"
              v-model="formData.platform_id"
              type="text"
              class="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500"
              placeholder="ASIN、ISBN等"
            />
          </div>

          <!-- 出版日 -->
          <div>
            <label for="published_date" class="block text-sm font-medium text-gray-700 mb-2">
              出版日
            </label>
            <input
              id="published_date"
              v-model="formData.published_date"
              type="date"
              class="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500"
            />
          </div>

          <!-- 購入日 -->
          <div>
            <label for="purchase_date" class="block text-sm font-medium text-gray-700 mb-2">
              購入日
            </label>
            <input
              id="purchase_date"
              v-model="formData.purchase_date"
              type="date"
              class="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500"
            />
          </div>
        </div>

        <!-- 説明 -->
        <div>
          <label for="description" class="block text-sm font-medium text-gray-700 mb-2">
            説明
          </label>
          <textarea
            id="description"
            v-model="formData.description"
            rows="4"
            class="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500"
            placeholder="書籍の説明を入力"
          ></textarea>
        </div>

        <!-- 書影URL -->
        <div>
          <label for="cover_url" class="block text-sm font-medium text-gray-700 mb-2">
            書影URL
          </label>
          <input
            id="cover_url"
            v-model="formData.cover_url"
            type="url"
            class="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500"
            placeholder="https://example.com/cover.jpg"
          />
        </div>

        <!-- 外部リンク -->
        <div>
          <label for="url" class="block text-sm font-medium text-gray-700 mb-2">
            外部リンク
          </label>
          <input
            id="url"
            v-model="formData.url"
            type="url"
            class="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500"
            placeholder="https://example.com/book"
          />
        </div>

        <!-- 読書進捗（Kindleの場合のみ） -->
        <div v-if="formData.platform === 'kindle'">
          <label for="reading_progress" class="block text-sm font-medium text-gray-700 mb-2">
            読書進捗 (%)
          </label>
          <input
            id="reading_progress"
            v-model.number="formData.reading_progress"
            type="number"
            min="0"
            max="100"
            class="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500"
            placeholder="0-100"
          />
        </div>

        <!-- エラーメッセージ -->
        <div v-if="error" class="bg-red-50 border border-red-200 rounded-md p-4">
          <div class="flex">
            <div class="flex-shrink-0">
              <svg class="h-5 w-5 text-red-400" viewBox="0 0 20 20" fill="currentColor">
                <path fill-rule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clip-rule="evenodd" />
              </svg>
            </div>
            <div class="ml-3">
              <p class="text-sm text-red-800">{{ error }}</p>
            </div>
          </div>
        </div>

        <!-- フッターボタン -->
        <div class="flex items-center justify-end space-x-3 pt-6 border-t border-gray-200">
          <button
            type="button"
            @click="$emit('close')"
            class="inline-flex items-center px-4 py-2 border border-gray-300 shadow-sm text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
          >
            キャンセル
          </button>
          <button
            type="submit"
            :disabled="loading"
            class="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md shadow-sm text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <svg v-if="loading" class="animate-spin -ml-1 mr-2 h-4 w-4 text-white" fill="none" viewBox="0 0 24 24">
              <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
              <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
            </svg>
            {{ loading ? '保存中...' : (isEditMode ? '更新' : '追加') }}
          </button>
        </div>
      </form>
    </div>
  </div>
</template>

<script>
export default {
  name: 'BookForm',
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
  emits: ['close', 'save'],
  data() {
    return {
      loading: false,
      error: null,
      formData: {
        title: '',
        authors: '',
        platform: '',
        platform_id: '',
        published_date: '',
        purchase_date: '',
        description: '',
        cover_url: '',
        url: '',
        reading_progress: 0
      }
    }
  },
  computed: {
    isEditMode() {
      return !!this.book
    }
  },
  watch: {
    show(newVal) {
      if (newVal) {
        this.initializeForm()
      }
    },
    book: {
      handler() {
        if (this.show) {
          this.initializeForm()
        }
      },
      deep: true
    }
  },
  methods: {
    initializeForm() {
      if (this.book) {
        // 編集モード: 既存データを設定
        this.formData = {
          title: this.book.title || '',
          authors: this.book.authors || '',
          platform: this.book.platform || '',
          platform_id: this.book.platform_id || '',
          published_date: this.book.published_date ? this.formatDateForInput(this.book.published_date) : '',
          purchase_date: this.book.purchase_date ? this.formatDateForInput(this.book.purchase_date) : '',
          description: this.book.description || '',
          cover_url: this.book.cover_url || '',
          url: this.book.url || '',
          reading_progress: this.book.reading_progress || 0
        }
      } else {
        // 新規作成モード: フォームをリセット
        this.formData = {
          title: '',
          authors: '',
          platform: '',
          platform_id: '',
          published_date: '',
          purchase_date: '',
          description: '',
          cover_url: '',
          url: '',
          reading_progress: 0
        }
      }
      this.error = null
    },

    formatDateForInput(dateString) {
      if (!dateString) return ''
      try {
        const date = new Date(dateString)
        return date.toISOString().split('T')[0]
      } catch (error) {
        return ''
      }
    },

    async handleSubmit() {
      this.loading = true
      this.error = null

      try {
        // バリデーション
        if (!this.formData.title.trim()) {
          throw new Error('タイトルは必須です')
        }
        if (!this.formData.authors.trim()) {
          throw new Error('著者は必須です')
        }
        if (!this.formData.platform) {
          throw new Error('プラットフォームは必須です')
        }

        // データを整形
        const bookData = {
          ...this.formData,
          title: this.formData.title.trim(),
          authors: this.formData.authors.trim(),
          description: this.formData.description.trim(),
          platform_id: this.formData.platform_id.trim(),
          cover_url: this.formData.cover_url.trim(),
          url: this.formData.url.trim()
        }

        // 空の値を削除
        Object.keys(bookData).forEach(key => {
          if (bookData[key] === '' || bookData[key] === null) {
            delete bookData[key]
          }
        })

        // 親コンポーネントに保存を委譲
        await this.$emit('save', {
          data: bookData,
          isEdit: this.isEditMode,
          id: this.book?.id
        })

      } catch (error) {
        this.error = error.message || '保存に失敗しました'
      } finally {
        this.loading = false
      }
    },

    handleBackdropClick() {
      if (!this.loading) {
        this.$emit('close')
      }
    }
  }
}
</script>