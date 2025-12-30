<template>
  <div class="filter-panel bg-white rounded-lg shadow-sm border p-4">
    <div class="flex items-center justify-between mb-4">
      <h3 class="text-lg font-medium text-gray-900">フィルタ</h3>
      <button
        v-if="hasActiveFilters"
        @click="clearAllFilters"
        class="text-sm text-blue-600 hover:text-blue-800 underline"
      >
        すべてクリア
      </button>
    </div>

    <div class="space-y-4">
      <!-- プラットフォームフィルタ -->
      <div>
        <label class="block text-sm font-medium text-gray-700 mb-2">
          プラットフォーム
        </label>
        <div class="space-y-2">
          <label
            v-for="platform in platformOptions"
            :key="platform.value"
            class="flex items-center"
          >
            <input
              v-model="selectedPlatforms"
              :value="platform.value"
              type="checkbox"
              class="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
              @change="handlePlatformChange"
            />
            <span class="ml-2 text-sm text-gray-700">
              {{ platform.label }}
              <span class="text-gray-500">({{ platform.count || 0 }})</span>
            </span>
          </label>
        </div>
      </div>

      <!-- 読書進捗フィルタ（Kindleの場合） -->
      <div v-if="showReadingProgress">
        <label class="block text-sm font-medium text-gray-700 mb-2">
          読書進捗
        </label>
        <div class="space-y-2">
          <label class="flex items-center">
            <input
              v-model="readingProgressFilters"
              value="unread"
              type="checkbox"
              class="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
              @change="handleReadingProgressChange"
            />
            <span class="ml-2 text-sm text-gray-700">未読 (0%)</span>
          </label>
          <label class="flex items-center">
            <input
              v-model="readingProgressFilters"
              value="reading"
              type="checkbox"
              class="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
              @change="handleReadingProgressChange"
            />
            <span class="ml-2 text-sm text-gray-700">読書中 (1-99%)</span>
          </label>
          <label class="flex items-center">
            <input
              v-model="readingProgressFilters"
              value="completed"
              type="checkbox"
              class="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
              @change="handleReadingProgressChange"
            />
            <span class="ml-2 text-sm text-gray-700">読了 (100%)</span>
          </label>
        </div>
      </div>

      <!-- 出版年フィルタ -->
      <div>
        <label class="block text-sm font-medium text-gray-700 mb-2">
          出版年
        </label>
        <div class="flex items-center space-x-2">
          <input
            v-model="publishedYearFrom"
            type="number"
            placeholder="開始年"
            min="1900"
            :max="currentYear"
            class="w-20 px-2 py-1 text-sm border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-blue-500"
            @change="handleYearChange"
          />
          <span class="text-gray-500">〜</span>
          <input
            v-model="publishedYearTo"
            type="number"
            placeholder="終了年"
            min="1900"
            :max="currentYear"
            class="w-20 px-2 py-1 text-sm border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-blue-500"
            @change="handleYearChange"
          />
        </div>
      </div>

      <!-- 購入日フィルタ -->
      <div>
        <label class="block text-sm font-medium text-gray-700 mb-2">
          購入日
        </label>
        <div class="space-y-2">
          <label class="flex items-center">
            <input
              v-model="purchaseDateFilter"
              value="today"
              type="radio"
              name="purchaseDate"
              class="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300"
              @change="handlePurchaseDateChange"
            />
            <span class="ml-2 text-sm text-gray-700">今日</span>
          </label>
          <label class="flex items-center">
            <input
              v-model="purchaseDateFilter"
              value="week"
              type="radio"
              name="purchaseDate"
              class="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300"
              @change="handlePurchaseDateChange"
            />
            <span class="ml-2 text-sm text-gray-700">過去1週間</span>
          </label>
          <label class="flex items-center">
            <input
              v-model="purchaseDateFilter"
              value="month"
              type="radio"
              name="purchaseDate"
              class="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300"
              @change="handlePurchaseDateChange"
            />
            <span class="ml-2 text-sm text-gray-700">過去1ヶ月</span>
          </label>
          <label class="flex items-center">
            <input
              v-model="purchaseDateFilter"
              value="year"
              type="radio"
              name="purchaseDate"
              class="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300"
              @change="handlePurchaseDateChange"
            />
            <span class="ml-2 text-sm text-gray-700">過去1年</span>
          </label>
          <label class="flex items-center">
            <input
              v-model="purchaseDateFilter"
              value=""
              type="radio"
              name="purchaseDate"
              class="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300"
              @change="handlePurchaseDateChange"
            />
            <span class="ml-2 text-sm text-gray-700">すべて</span>
          </label>
        </div>
      </div>

      <!-- カスタム日付範囲 -->
      <div>
        <label class="block text-sm font-medium text-gray-700 mb-2">
          カスタム日付範囲
        </label>
        <div class="flex items-center space-x-2">
          <input
            v-model="customDateFrom"
            type="date"
            class="px-2 py-1 text-sm border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-blue-500"
            @change="handleCustomDateChange"
          />
          <span class="text-gray-500">〜</span>
          <input
            v-model="customDateTo"
            type="date"
            class="px-2 py-1 text-sm border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-blue-500"
            @change="handleCustomDateChange"
          />
        </div>
      </div>
    </div>

    <!-- アクティブフィルタの概要 -->
    <div v-if="activeFilterCount > 0" class="mt-4 pt-4 border-t border-gray-200">
      <div class="text-sm text-gray-600">
        {{ activeFilterCount }}個のフィルタが適用されています
      </div>
    </div>
  </div>
</template>

<script>
export default {
  name: 'FilterPanel',
  props: {
    platformOptions: {
      type: Array,
      default: () => []
    },
    showReadingProgress: {
      type: Boolean,
      default: true
    }
  },
  emits: ['filter-change'],
  data() {
    return {
      selectedPlatforms: [],
      readingProgressFilters: [],
      publishedYearFrom: null,
      publishedYearTo: null,
      purchaseDateFilter: '',
      customDateFrom: '',
      customDateTo: ''
    }
  },
  computed: {
    currentYear() {
      return new Date().getFullYear()
    },

    hasActiveFilters() {
      return this.activeFilterCount > 0
    },

    activeFilterCount() {
      let count = 0
      if (this.selectedPlatforms.length > 0) count++
      if (this.readingProgressFilters.length > 0) count++
      if (this.publishedYearFrom || this.publishedYearTo) count++
      if (this.purchaseDateFilter) count++
      if (this.customDateFrom || this.customDateTo) count++
      return count
    },

    currentFilters() {
      return {
        platforms: this.selectedPlatforms,
        readingProgress: this.readingProgressFilters,
        publishedYearFrom: this.publishedYearFrom,
        publishedYearTo: this.publishedYearTo,
        purchaseDate: this.purchaseDateFilter,
        customDateFrom: this.customDateFrom,
        customDateTo: this.customDateTo
      }
    }
  },
  methods: {
    handlePlatformChange() {
      this.emitFilterChange()
    },

    handleReadingProgressChange() {
      this.emitFilterChange()
    },

    handleYearChange() {
      // 開始年が終了年より大きい場合は調整
      if (this.publishedYearFrom && this.publishedYearTo && 
          this.publishedYearFrom > this.publishedYearTo) {
        this.publishedYearTo = this.publishedYearFrom
      }
      this.emitFilterChange()
    },

    handlePurchaseDateChange() {
      // カスタム日付をクリア
      if (this.purchaseDateFilter) {
        this.customDateFrom = ''
        this.customDateTo = ''
      }
      this.emitFilterChange()
    },

    handleCustomDateChange() {
      // プリセット日付フィルタをクリア
      if (this.customDateFrom || this.customDateTo) {
        this.purchaseDateFilter = ''
      }
      
      // 開始日が終了日より後の場合は調整
      if (this.customDateFrom && this.customDateTo && 
          this.customDateFrom > this.customDateTo) {
        this.customDateTo = this.customDateFrom
      }
      
      this.emitFilterChange()
    },

    clearAllFilters() {
      this.selectedPlatforms = []
      this.readingProgressFilters = []
      this.publishedYearFrom = null
      this.publishedYearTo = null
      this.purchaseDateFilter = ''
      this.customDateFrom = ''
      this.customDateTo = ''
      this.emitFilterChange()
    },

    emitFilterChange() {
      this.$emit('filter-change', this.currentFilters)
    },

    // 外部からフィルタを設定するメソッド
    setFilters(filters) {
      if (filters.platforms) this.selectedPlatforms = [...filters.platforms]
      if (filters.readingProgress) this.readingProgressFilters = [...filters.readingProgress]
      if (filters.publishedYearFrom !== undefined) this.publishedYearFrom = filters.publishedYearFrom
      if (filters.publishedYearTo !== undefined) this.publishedYearTo = filters.publishedYearTo
      if (filters.purchaseDate !== undefined) this.purchaseDateFilter = filters.purchaseDate
      if (filters.customDateFrom !== undefined) this.customDateFrom = filters.customDateFrom
      if (filters.customDateTo !== undefined) this.customDateTo = filters.customDateTo
    }
  }
}
</script>

<style scoped>
.filter-panel {
  @apply min-w-64;
}
</style>