<template>
  <div class="collection-manager">
    <!-- ヘッダー -->
    <div class="flex items-center justify-between mb-6">
      <h2 class="text-xl font-semibold text-gray-900">コレクション管理</h2>
      <button
        @click="openCreateModal"
        class="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
      >
        <svg class="w-4 h-4 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4v16m8-8H4" />
        </svg>
        新しいコレクション
      </button>
    </div>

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
        </div>
      </div>
    </div>

    <!-- コレクション一覧 -->
    <div v-else-if="collections.length > 0" class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
      <div
        v-for="collection in collections"
        :key="collection.id"
        class="bg-white rounded-lg shadow-sm border hover:shadow-md transition-shadow duration-200"
      >
        <!-- コレクションヘッダー -->
        <div class="p-4 border-b border-gray-200">
          <div class="flex items-center justify-between">
            <div class="flex items-center">
              <div
                class="w-4 h-4 rounded-full mr-3"
                :style="{ backgroundColor: collection.color || '#3B82F6' }"
              ></div>
              <h3 class="text-lg font-medium text-gray-900">
                {{ collection.name }}
              </h3>
            </div>
            <div class="flex items-center space-x-2">
              <button
                @click="editCollection(collection)"
                class="p-1 text-gray-400 hover:text-gray-600"
                title="編集"
              >
                <svg class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                </svg>
              </button>
              <button
                @click="deleteCollection(collection)"
                class="p-1 text-gray-400 hover:text-red-600"
                title="削除"
              >
                <svg class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                </svg>
              </button>
            </div>
          </div>
          <p v-if="collection.description" class="mt-2 text-sm text-gray-600">
            {{ collection.description }}
          </p>
          <div class="mt-2 text-sm text-gray-500">
            {{ getCollectionBookCount(collection.id) }}冊の書籍
          </div>
        </div>

        <!-- ドロップゾーン -->
        <div
          class="p-4 min-h-32 border-2 border-dashed border-gray-200 rounded-b-lg transition-colors duration-200"
          :class="{
            'border-blue-400 bg-blue-50': isDragOver === collection.id,
            'hover:border-gray-300': isDragOver !== collection.id
          }"
          @dragover.prevent="handleDragOver(collection.id)"
          @dragleave.prevent="handleDragLeave"
          @drop.prevent="handleDrop(collection.id, $event)"
        >
          <div v-if="getCollectionBooks(collection.id).length === 0" class="text-center py-8">
            <svg class="mx-auto h-8 w-8 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.746 0 3.332.477 4.5 1.253v13C19.832 18.477 18.246 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
            </svg>
            <p class="mt-2 text-sm text-gray-500">
              書籍をここにドラッグ&ドロップ
            </p>
          </div>
          
          <!-- コレクション内の書籍 -->
          <div v-else class="grid grid-cols-3 gap-2">
            <div
              v-for="book in getCollectionBooks(collection.id).slice(0, 6)"
              :key="book.id"
              class="relative group"
            >
              <div class="aspect-[3/4] bg-gray-100 rounded overflow-hidden">
                <img
                  v-if="book.cover_small || book.cover_url"
                  :src="book.cover_small || book.cover_url"
                  :alt="book.title"
                  class="w-full h-full object-cover"
                />
                <div v-else class="w-full h-full flex items-center justify-center text-xs text-gray-500">
                  📚
                </div>
              </div>
              
              <!-- 削除ボタン -->
              <button
                @click="removeBookFromCollection(collection.id, book.id)"
                class="absolute -top-1 -right-1 w-5 h-5 bg-red-500 text-white rounded-full opacity-0 group-hover:opacity-100 transition-opacity duration-200 flex items-center justify-center"
                title="コレクションから削除"
              >
                <svg class="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
            
            <!-- もっと見るボタン -->
            <div
              v-if="getCollectionBooks(collection.id).length > 6"
              class="aspect-[3/4] bg-gray-50 rounded border-2 border-dashed border-gray-300 flex items-center justify-center cursor-pointer hover:bg-gray-100"
              @click="viewCollection(collection)"
            >
              <div class="text-center">
                <div class="text-sm text-gray-600">+{{ getCollectionBooks(collection.id).length - 6 }}</div>
                <div class="text-xs text-gray-500">もっと見る</div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- コレクションなし状態 -->
    <div v-else class="text-center py-12">
      <div class="text-gray-400 text-6xl mb-4">📁</div>
      <h3 class="text-lg font-medium text-gray-900 mb-2">
        コレクションがまだ作成されていません
      </h3>
      <p class="text-gray-500 mb-6">
        書籍を整理するためのコレクションを作成してください。
      </p>
      <button
        @click="openCreateModal"
        class="inline-flex items-center px-4 py-2 border border-gray-300 shadow-sm text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50"
      >
        最初のコレクションを作成
      </button>
    </div>

    <!-- コレクション作成/編集モーダル -->
    <div
      v-if="showModal"
      class="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50"
      @click="closeModal"
    >
      <div
        class="relative top-20 mx-auto p-5 border w-96 shadow-lg rounded-md bg-white"
        @click.stop
      >
        <div class="mt-3">
          <h3 class="text-lg font-medium text-gray-900 mb-4">
            {{ editingCollection ? 'コレクションを編集' : '新しいコレクション' }}
          </h3>
          
          <form @submit.prevent="saveCollection">
            <div class="mb-4">
              <label class="block text-sm font-medium text-gray-700 mb-2">
                コレクション名
              </label>
              <input
                v-model="collectionForm.name"
                type="text"
                required
                class="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-1 focus:ring-blue-500"
                placeholder="コレクション名を入力"
              />
            </div>
            
            <div class="mb-4">
              <label class="block text-sm font-medium text-gray-700 mb-2">
                説明（オプション）
              </label>
              <textarea
                v-model="collectionForm.description"
                rows="3"
                class="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-1 focus:ring-blue-500"
                placeholder="コレクションの説明を入力"
              ></textarea>
            </div>
            
            <div class="mb-6">
              <label class="block text-sm font-medium text-gray-700 mb-2">
                カラー
              </label>
              <div class="flex space-x-2">
                <button
                  v-for="color in colorOptions"
                  :key="color"
                  type="button"
                  class="w-8 h-8 rounded-full border-2 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
                  :class="{
                    'border-gray-800': collectionForm.color === color,
                    'border-gray-300': collectionForm.color !== color
                  }"
                  :style="{ backgroundColor: color }"
                  @click="collectionForm.color = color"
                ></button>
              </div>
            </div>
            
            <div class="flex justify-end space-x-3">
              <button
                type="button"
                @click="closeModal"
                class="px-4 py-2 text-sm font-medium text-gray-700 bg-gray-100 rounded-md hover:bg-gray-200"
              >
                キャンセル
              </button>
              <button
                type="submit"
                class="px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-md hover:bg-blue-700"
              >
                {{ editingCollection ? '更新' : '作成' }}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  </div>
</template>

<script>
import { useCollectionsStore } from '../stores/collections.js'
import { useBooksStore } from '../stores/books.js'
import { useUIStore } from '../stores/ui.js'

export default {
  name: 'CollectionManager',
  setup() {
    const collectionsStore = useCollectionsStore()
    const booksStore = useBooksStore()
    const uiStore = useUIStore()
    
    return {
      collectionsStore,
      booksStore,
      uiStore
    }
  },
  data() {
    return {
      showModal: false,
      editingCollection: null,
      isDragOver: null,
      collectionForm: {
        name: '',
        description: '',
        color: '#3B82F6'
      },
      colorOptions: [
        '#3B82F6', // blue
        '#EF4444', // red
        '#10B981', // green
        '#F59E0B', // yellow
        '#8B5CF6', // purple
        '#EC4899', // pink
        '#6B7280', // gray
        '#F97316'  // orange
      ]
    }
  },
  computed: {
    collections() {
      return this.collectionsStore.collections
    },
    
    loading() {
      return this.collectionsStore.loading
    },
    
    error() {
      return this.collectionsStore.error
    }
  },
  async mounted() {
    await this.collectionsStore.fetchCollections()
  },
  methods: {
    openCreateModal() {
      this.editingCollection = null
      this.collectionForm = {
        name: '',
        description: '',
        color: '#3B82F6'
      }
      this.showModal = true
    },

    editCollection(collection) {
      this.editingCollection = collection
      this.collectionForm = {
        name: collection.name,
        description: collection.description || '',
        color: collection.color || '#3B82F6'
      }
      this.showModal = true
    },

    closeModal() {
      this.showModal = false
      this.editingCollection = null
    },

    async saveCollection() {
      try {
        if (this.editingCollection) {
          await this.collectionsStore.updateCollection(
            this.editingCollection.id,
            this.collectionForm
          )
          this.uiStore.showSuccess('コレクションを更新しました')
        } else {
          await this.collectionsStore.createCollection(this.collectionForm)
          this.uiStore.showSuccess('コレクションを作成しました')
        }
        this.closeModal()
      } catch (error) {
        this.uiStore.showError('操作に失敗しました')
      }
    },

    async deleteCollection(collection) {
      if (confirm(`「${collection.name}」を削除しますか？`)) {
        try {
          await this.collectionsStore.deleteCollection(collection.id)
          this.uiStore.showSuccess('コレクションを削除しました')
        } catch (error) {
          this.uiStore.showError('削除に失敗しました')
        }
      }
    },

    handleDragOver(collectionId) {
      this.isDragOver = collectionId
    },

    handleDragLeave() {
      this.isDragOver = null
    },

    async handleDrop(collectionId, event) {
      this.isDragOver = null
      
      try {
        const bookData = JSON.parse(event.dataTransfer.getData('application/json'))
        await this.collectionsStore.addBookToCollection(collectionId, bookData.id)
        this.uiStore.showSuccess('書籍をコレクションに追加しました')
      } catch (error) {
        this.uiStore.showError('書籍の追加に失敗しました')
      }
    },

    async removeBookFromCollection(collectionId, bookId) {
      try {
        await this.collectionsStore.removeBookFromCollection(collectionId, bookId)
        this.uiStore.showSuccess('書籍をコレクションから削除しました')
      } catch (error) {
        this.uiStore.showError('削除に失敗しました')
      }
    },

    getCollectionBookCount(collectionId) {
      // TODO: 実際のコレクション内書籍数を取得
      return 0
    },

    getCollectionBooks(collectionId) {
      // TODO: 実際のコレクション内書籍を取得
      return []
    },

    viewCollection(collection) {
      this.$router.push(`/collections/${collection.id}`)
    }
  }
}
</script>

<style scoped>
.collection-manager {
  @apply w-full;
}
</style>