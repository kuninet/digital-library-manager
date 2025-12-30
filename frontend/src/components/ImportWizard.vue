<template>
  <div
    v-if="show"
    class="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50"
    @click="handleBackdropClick"
  >
    <div
      class="relative top-20 mx-auto p-5 border w-11/12 max-w-3xl shadow-lg rounded-md bg-white"
      @click.stop
    >
      <!-- ヘッダー -->
      <div class="flex items-center justify-between mb-6">
        <h3 class="text-lg font-medium text-gray-900">書籍インポートウィザード</h3>
        <button
          @click="$emit('close')"
          class="text-gray-400 hover:text-gray-600 focus:outline-none"
        >
          <svg class="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>
      </div>

      <!-- インポート方法選択 -->
      <div v-if="currentStep === 0" class="space-y-6">
        <h4 class="text-lg font-medium text-gray-900 mb-4">インポート方法を選択してください</h4>
        
        <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
          <!-- Kindleインポート -->
          <div
            @click="selectImportType('kindle')"
            class="relative rounded-lg border-2 p-6 cursor-pointer hover:bg-gray-50 transition-colors"
            :class="selectedImportType === 'kindle' ? 'border-blue-500 bg-blue-50' : 'border-gray-300'"
          >
            <div class="flex items-center">
              <div class="flex-shrink-0">
                <div class="w-8 h-8 bg-orange-500 rounded flex items-center justify-center text-white font-bold">K</div>
              </div>
              <div class="ml-4">
                <h5 class="text-lg font-medium text-gray-900">Kindle</h5>
                <p class="text-sm text-gray-500">Amazon Kindleライブラリから自動インポート</p>
              </div>
            </div>
          </div>

          <!-- CSVインポート -->
          <div
            @click="selectImportType('csv')"
            class="relative rounded-lg border-2 p-6 cursor-pointer hover:bg-gray-50 transition-colors"
            :class="selectedImportType === 'csv' ? 'border-blue-500 bg-blue-50' : 'border-gray-300'"
          >
            <div class="flex items-center">
              <div class="flex-shrink-0">
                <div class="w-8 h-8 bg-green-500 rounded flex items-center justify-center text-white font-bold">CSV</div>
              </div>
              <div class="ml-4">
                <h5 class="text-lg font-medium text-gray-900">CSVファイル</h5>
                <p class="text-sm text-gray-500">CSVファイルから一括インポート</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- 設定・ファイル選択 -->
      <div v-if="currentStep === 1" class="space-y-6">
        <h4 class="text-lg font-medium text-gray-900 mb-4">{{ getStepTitle() }}</h4>
        
        <!-- Kindle設定 -->
        <div v-if="selectedImportType === 'kindle'" class="space-y-4">
          <!-- インポート方法選択 -->
          <div class="space-y-3">
            <label class="text-sm font-medium text-gray-700">インポート方法</label>
            <div class="space-y-2">
              <div class="flex items-center">
                <input
                  id="kindle-method-library"
                  v-model="importOptions.kindleMethod"
                  type="radio"
                  value="library"
                  class="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300"
                >
                <label for="kindle-method-library" class="ml-2 block text-sm text-gray-900">
                  <span class="font-medium">ライブラリ方式</span>
                  <span class="text-gray-500 block text-xs">kindle-title-exporterライブラリを使用（推奨・高品質）</span>
                </label>
              </div>
              <div class="flex items-center">
                <input
                  id="kindle-method-fallback"
                  v-model="importOptions.kindleMethod"
                  type="radio"
                  value="fallback"
                  class="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300"
                >
                <label for="kindle-method-fallback" class="ml-2 block text-sm text-gray-900">
                  <span class="font-medium">フォールバック方式</span>
                  <span class="text-gray-500 block text-xs">better-sqlite3 + bplist-parserを使用</span>
                </label>
              </div>
              <div class="flex items-center">
                <input
                  id="kindle-method-legacy"
                  v-model="importOptions.kindleMethod"
                  type="radio"
                  value="legacy"
                  class="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300"
                >
                <label for="kindle-method-legacy" class="ml-2 block text-sm text-gray-900">
                  <span class="font-medium">レガシー方式</span>
                  <span class="text-gray-500 block text-xs">sqlite3コマンドを使用（基本品質）</span>
                </label>
              </div>
            </div>
          </div>
          
          <div class="flex items-center">
            <input
              id="kindle-update-existing"
              v-model="importOptions.updateExisting"
              type="checkbox"
              class="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
            >
            <label for="kindle-update-existing" class="ml-2 block text-sm text-gray-900">
              既存の書籍を更新する
            </label>
          </div>
        </div>

        <!-- CSVファイル選択 -->
        <div v-if="selectedImportType === 'csv'" class="space-y-4">
          <div class="border-2 border-dashed border-gray-300 rounded-lg p-6">
            <div class="text-center">
              <div class="mt-4">
                <label for="csv-file-upload" class="cursor-pointer">
                  <span class="mt-2 block text-sm font-medium text-gray-900">
                    CSVファイルをクリックして選択
                  </span>
                  <input
                    id="csv-file-upload"
                    ref="csvFileInput"
                    type="file"
                    accept=".csv"
                    class="sr-only"
                    @change="handleCsvFileSelect"
                  >
                </label>
                <p class="mt-1 text-xs text-gray-500">CSV形式のファイルのみ（最大10MB）</p>
              </div>
            </div>
          </div>
          
          <div v-if="selectedFile" class="bg-green-50 border border-green-200 rounded-md p-4">
            <p class="text-sm text-green-800">
              ファイル選択済み: {{ selectedFile.name }} ({{ formatFileSize(selectedFile.size) }})
            </p>
          </div>
          
          <div class="flex items-center">
            <input
              id="csv-update-existing"
              v-model="importOptions.updateExisting"
              type="checkbox"
              class="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
            >
            <label for="csv-update-existing" class="ml-2 block text-sm text-gray-900">
              既存の書籍を更新する
            </label>
          </div>
          
          <div class="text-center">
            <button
              @click="downloadCsvTemplate"
              class="inline-flex items-center px-3 py-2 border border-gray-300 shadow-sm text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50"
            >
              CSVテンプレートをダウンロード
            </button>
          </div>
        </div>
      </div>

      <!-- インポート実行 -->
      <div v-if="currentStep === 2" class="space-y-6">
        <h4 class="text-lg font-medium text-gray-900 mb-4">インポート実行</h4>
        
        <!-- プレビュー段階 -->
        <div v-if="!previewLoaded && !importStarted" class="text-center">
          <div class="mb-6">
            <h5 class="text-lg font-medium text-gray-900 mb-2">インポート設定確認</h5>
            <div class="bg-gray-50 rounded-lg p-4 text-left">
              <p><strong>インポート方法:</strong> {{ getImportTypeLabel() }}</p>
              <p v-if="selectedImportType === 'kindle'"><strong>Kindle方式:</strong> {{ getKindleMethodLabel() }}</p>
              <p v-if="selectedFile"><strong>ファイル:</strong> {{ selectedFile.name }}</p>
              <p><strong>既存書籍の更新:</strong> {{ importOptions.updateExisting ? 'はい' : 'いいえ' }}</p>
            </div>
          </div>
          
          <button
            @click="loadPreview"
            :disabled="previewLoading"
            class="inline-flex items-center px-6 py-3 border border-transparent text-base font-medium rounded-md shadow-sm text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-50"
          >
            <span v-if="previewLoading">プレビュー読み込み中...</span>
            <span v-else>インポート対象を確認</span>
          </button>
        </div>

        <!-- プレビュー結果表示 -->
        <div v-if="previewLoaded && !importStarted" class="space-y-6">
          <div class="bg-white border border-gray-200 rounded-lg p-6">
            <h5 class="text-lg font-medium text-gray-900 mb-4">インポート対象書籍</h5>
            
            <!-- 統計情報 -->
            <div class="grid grid-cols-3 gap-4 mb-6">
              <div class="text-center">
                <div class="text-2xl font-bold text-blue-600">{{ previewResults.totalBooks || 0 }}</div>
                <div class="text-sm text-gray-600">合計</div>
              </div>
              <div class="text-center">
                <div class="text-2xl font-bold text-green-600">{{ previewResults.newBooks || 0 }}</div>
                <div class="text-sm text-gray-600">新規追加</div>
              </div>
              <div class="text-center">
                <div class="text-2xl font-bold text-yellow-600">{{ previewResults.existingBooks || 0 }}</div>
                <div class="text-sm text-gray-600">既存</div>
              </div>
            </div>

            <!-- 書籍リスト -->
            <div class="max-h-96 overflow-y-auto">
              <div v-for="book in previewResults.books" :key="book.asin" class="flex items-center justify-between p-3 border-b border-gray-100 last:border-b-0">
                <div class="flex-1">
                  <h6 class="font-medium text-gray-900">{{ book.title }}</h6>
                  <p class="text-sm text-gray-500">{{ book.authors.join(', ') }}</p>
                </div>
                <div class="flex items-center space-x-2">
                  <span v-if="book.status === 'new'" class="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800">
                    新規
                  </span>
                  <span v-else class="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-yellow-100 text-yellow-800">
                    既存
                  </span>
                </div>
              </div>
            </div>
          </div>

          <div class="text-center">
            <button
              @click="startImport"
              class="inline-flex items-center px-6 py-3 border border-transparent text-base font-medium rounded-md shadow-sm text-white bg-green-600 hover:bg-green-700"
            >
              {{ previewResults.newBooks > 0 ? `${previewResults.newBooks}冊をインポート開始` : 'インポート開始' }}
            </button>
          </div>
        </div>
        
        <div v-else class="space-y-6">
          <!-- プログレス表示 -->
          <div class="bg-white border border-gray-200 rounded-lg p-6">
            <h5 class="text-lg font-medium text-gray-900 mb-4">インポート進行状況</h5>
            
            <div class="w-full bg-gray-200 rounded-full h-2 mb-4">
              <div
                class="bg-blue-600 h-2 rounded-full transition-all duration-300"
                :style="{ width: `${importProgress.percentage}%` }"
              ></div>
            </div>
            
            <div v-if="importProgress.currentItem" class="text-sm text-gray-600">
              処理中: {{ importProgress.currentItem }}
            </div>
          </div>
          
          <!-- 結果表示 -->
          <div v-if="importResults.totalBooks" class="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div class="bg-green-50 border border-green-200 rounded-lg p-4 text-center">
              <div class="text-2xl font-bold text-green-600">{{ importResults.importedBooks || 0 }}</div>
              <div class="text-sm text-green-800">追加</div>
            </div>
            <div class="bg-yellow-50 border border-yellow-200 rounded-lg p-4 text-center">
              <div class="text-2xl font-bold text-yellow-600">{{ importResults.skippedBooks || 0 }}</div>
              <div class="text-sm text-yellow-800">スキップ</div>
            </div>
            <div class="bg-red-50 border border-red-200 rounded-lg p-4 text-center">
              <div class="text-2xl font-bold text-red-600">{{ importResults.errorBooks || 0 }}</div>
              <div class="text-sm text-red-800">エラー</div>
            </div>
            <div class="bg-blue-50 border border-blue-200 rounded-lg p-4 text-center">
              <div class="text-2xl font-bold text-blue-600">{{ importResults.totalBooks || 0 }}</div>
              <div class="text-sm text-blue-800">合計</div>
            </div>
          </div>
        </div>
      </div>

      <!-- 完了 -->
      <div v-if="currentStep === 3" class="space-y-6">
        <div class="text-center">
          <div class="mx-auto flex items-center justify-center h-12 w-12 rounded-full bg-green-100 mb-4">
            <div class="text-green-600 text-2xl">✓</div>
          </div>
          <h4 class="text-lg font-medium text-gray-900">インポート完了</h4>
          <p class="mt-2 text-sm text-gray-500">書籍のインポートが正常に完了しました。</p>
        </div>
        
        <!-- 最終結果 -->
        <div class="bg-white border border-gray-200 rounded-lg p-6">
          <h5 class="text-lg font-medium text-gray-900 mb-4">インポート結果</h5>
          
          <div class="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
            <div class="text-center">
              <div class="text-2xl font-bold text-green-600">{{ importResults.importedBooks || 0 }}</div>
              <div class="text-sm text-gray-600">追加された書籍</div>
            </div>
            <div class="text-center">
              <div class="text-2xl font-bold text-yellow-600">{{ importResults.skippedBooks || 0 }}</div>
              <div class="text-sm text-gray-600">スキップされた書籍</div>
            </div>
            <div class="text-center">
              <div class="text-2xl font-bold text-red-600">{{ importResults.errorBooks || 0 }}</div>
              <div class="text-sm text-gray-600">エラーが発生した書籍</div>
            </div>
            <div class="text-center">
              <div class="text-2xl font-bold text-blue-600">{{ importResults.successRate || 0 }}%</div>
              <div class="text-sm text-gray-600">成功率</div>
            </div>
          </div>
        </div>
      </div>

      <!-- フッターボタン -->
      <div class="flex items-center justify-between pt-6 border-t border-gray-200">
        <button
          v-if="currentStep > 0 && currentStep < 3"
          @click="previousStep"
          class="inline-flex items-center px-4 py-2 border border-gray-300 shadow-sm text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50"
        >
          戻る
        </button>
        <div v-else></div>
        
        <div class="flex space-x-3">
          <button
            @click="$emit('close')"
            class="inline-flex items-center px-4 py-2 border border-gray-300 shadow-sm text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50"
          >
            {{ currentStep === 3 ? '閉じる' : 'キャンセル' }}
          </button>
          
          <button
            v-if="currentStep < 2 && !importStarted"
            @click="nextStep"
            :disabled="!canProceed"
            class="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md shadow-sm text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            次へ
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<script>
import { importAPI } from '../services/api.js'

export default {
  name: 'ImportWizard',
  props: {
    show: {
      type: Boolean,
      default: false
    }
  },
  emits: ['close', 'import-complete'],
  data() {
    return {
      currentStep: 0,
      selectedImportType: '',
      selectedFile: null,
      importOptions: {
        updateExisting: false,
        kindleMethod: 'library' // デフォルトはライブラリ方式
      },
      previewLoading: false,
      previewLoaded: false,
      previewResults: {},
      importStarted: false,
      importProgress: {
        percentage: 0,
        currentItem: ''
      },
      importResults: {}
    }
  },
  computed: {
    canProceed() {
      if (this.currentStep === 0) {
        return this.selectedImportType !== ''
      }
      if (this.currentStep === 1) {
        if (this.selectedImportType === 'csv') {
          return this.selectedFile !== null
        }
        return true
      }
      return true
    }
  },
  watch: {
    show(newVal) {
      if (newVal) {
        // ウィザードを開くたびに状態をリセット
        this.resetWizard()
      }
    }
  },
  methods: {
    resetWizard() {
      this.currentStep = 0
      this.selectedImportType = ''
      this.selectedFile = null
      this.importOptions = {
        updateExisting: false,
        kindleMethod: 'library'
      }
      this.previewLoading = false
      this.previewLoaded = false
      this.previewResults = {}
      this.importStarted = false
      this.importProgress = {
        percentage: 0,
        currentItem: ''
      }
      this.importResults = {}
    },

    selectImportType(type) {
      this.selectedImportType = type
    },

    getStepTitle() {
      const titles = {
        kindle: 'Kindleインポート設定',
        csv: 'CSVファイル選択'
      }
      return titles[this.selectedImportType] || '設定'
    },

    getImportTypeLabel() {
      const labels = {
        kindle: 'Kindle',
        csv: 'CSVファイル'
      }
      return labels[this.selectedImportType] || ''
    },

    getKindleMethodLabel() {
      const labels = {
        library: 'ライブラリ方式（推奨）',
        fallback: 'フォールバック方式',
        legacy: 'レガシー方式'
      }
      return labels[this.importOptions.kindleMethod] || ''
    },

    nextStep() {
      if (this.canProceed && this.currentStep < 3) {
        this.currentStep++
      }
    },

    previousStep() {
      if (this.currentStep > 0) {
        this.currentStep--
      }
    },

    handleCsvFileSelect(event) {
      const file = event.target.files[0]
      if (file && file.type === 'text/csv') {
        this.selectedFile = file
      } else {
        alert('CSVファイルを選択してください')
      }
    },

    formatFileSize(bytes) {
      if (bytes === 0) return '0 Bytes'
      const k = 1024
      const sizes = ['Bytes', 'KB', 'MB', 'GB']
      const i = Math.floor(Math.log(bytes) / Math.log(k))
      return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i]
    },

    async downloadCsvTemplate() {
      try {
        const response = await fetch('/api/import/csv/template')
        const blob = await response.blob()
        const url = window.URL.createObjectURL(blob)
        const a = document.createElement('a')
        a.href = url
        a.download = 'book-import-template.csv'
        document.body.appendChild(a)
        a.click()
        window.URL.revokeObjectURL(url)
        document.body.removeChild(a)
      } catch (error) {
        console.error('CSVテンプレートダウンロードエラー:', error)
        alert('CSVテンプレートのダウンロードに失敗しました')
      }
    },

    async loadPreview() {
      this.previewLoading = true
      this.previewResults = {}

      try {
        let result
        
        switch (this.selectedImportType) {
          case 'kindle':
            result = await this.previewKindleImport()
            break
          case 'csv':
            // CSVの場合はプレビューをスキップして直接インポート画面へ
            this.previewLoaded = true
            this.previewResults = { totalBooks: 1, newBooks: 1, existingBooks: 0, books: [] }
            return
          default:
            throw new Error('不明なインポート方法です')
        }

        this.previewResults = result.results || result
        this.previewLoaded = true
        
      } catch (error) {
        console.error('プレビュー読み込みエラー:', error)
        alert(`プレビューの読み込みに失敗しました: ${error.message}`)
      } finally {
        this.previewLoading = false
      }
    },

    async previewKindleImport() {
      const data = {
        useLocalData: true,
        kindleMethod: this.importOptions.kindleMethod
      }
      
      return await importAPI.previewKindleImport(data)
    },

    async startImport() {
      this.importStarted = true
      this.importProgress = { percentage: 0, currentItem: '' }
      this.importResults = {}

      try {
        let result
        
        // プログレス更新を開始
        this.updateProgress('インポートを開始しています...', 10)
        
        switch (this.selectedImportType) {
          case 'kindle':
            this.updateProgress('Kindleライブラリを取得中...', 30)
            result = await this.importFromKindle()
            break
          case 'csv':
            this.updateProgress('CSVファイルを解析中...', 30)
            result = await this.importFromCsv()
            break
          default:
            throw new Error('不明なインポート方法です')
        }

        // インポート完了
        this.updateProgress('インポート処理完了', 100)
        this.importResults = result.results || result
        
        // 少し待ってから完了画面に移行
        setTimeout(() => {
          this.currentStep = 3
        }, 500)
        
        // 親コンポーネントに完了を通知
        this.$emit('import-complete', {
          type: this.selectedImportType,
          results: this.importResults
        })
        
      } catch (error) {
        console.error('インポートエラー:', error)
        alert(`インポートに失敗しました: ${error.message}`)
        this.importStarted = false
        this.importProgress = { percentage: 0, currentItem: '' }
      }
    },

    updateProgress(message, percentage) {
      this.importProgress.currentItem = message
      this.importProgress.percentage = Math.min(percentage, 100)
    },

    async importFromKindle() {
      const data = {
        credentials: {},
        updateExisting: this.importOptions.updateExisting,
        includeProgress: true,
        kindleMethod: this.importOptions.kindleMethod
      }
      
      this.updateProgress('Kindleライブラリを取得中...', 50)
      const result = await importAPI.importKindle(data)
      this.updateProgress('書籍データを処理中...', 80)
      return result
    },

    async importFromCsv() {
      if (!this.selectedFile) {
        throw new Error('CSVファイルが選択されていません')
      }
      
      this.updateProgress('CSVファイルを解析中...', 50)
      const result = await importAPI.importCSV(this.selectedFile)
      this.updateProgress('書籍データを処理中...', 80)
      return result
    },

    handleBackdropClick() {
      this.$emit('close')
    }
  }
}
</script>