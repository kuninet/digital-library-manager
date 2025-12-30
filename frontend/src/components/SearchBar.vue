<template>
  <div class="search-bar">
    <div class="relative">
      <!-- 検索入力 -->
      <div class="relative">
        <div class="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
          <svg class="h-5 w-5 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
          </svg>
        </div>
        <input
          ref="searchInput"
          v-model="localQuery"
          type="text"
          :placeholder="placeholder"
          class="block w-full pl-10 pr-12 py-2 border border-gray-300 rounded-lg leading-5 bg-white placeholder-gray-500 focus:outline-none focus:placeholder-gray-400 focus:ring-1 focus:ring-blue-500 focus:border-blue-500"
          @input="handleInput"
          @keydown.enter="handleSearch"
          @keydown.esc="handleClear"
        />
        
        <!-- クリアボタン -->
        <div class="absolute inset-y-0 right-0 flex items-center">
          <button
            v-if="localQuery"
            @click="handleClear"
            class="p-2 text-gray-400 hover:text-gray-600 focus:outline-none"
            title="検索をクリア"
          >
            <svg class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
      </div>

      <!-- 検索候補（オプション） -->
      <div
        v-if="showSuggestions && suggestions.length > 0"
        class="absolute z-10 mt-1 w-full bg-white shadow-lg max-h-60 rounded-md py-1 text-base ring-1 ring-black ring-opacity-5 overflow-auto focus:outline-none"
      >
        <div
          v-for="(suggestion, index) in suggestions"
          :key="index"
          @click="selectSuggestion(suggestion)"
          class="cursor-pointer select-none relative py-2 pl-3 pr-9 hover:bg-gray-50"
        >
          <div class="flex items-center">
            <span class="font-normal block truncate">
              {{ suggestion.text }}
            </span>
            <span class="text-gray-500 ml-2 text-sm">
              {{ suggestion.type }}
            </span>
          </div>
        </div>
      </div>
    </div>

    <!-- 検索フィルタ（展開可能） -->
    <div v-if="showFilters" class="mt-4">
      <div class="flex flex-wrap gap-2">
        <!-- プラットフォームフィルタ -->
        <div class="flex items-center space-x-2">
          <label class="text-sm font-medium text-gray-700">プラットフォーム:</label>
          <select
            v-model="selectedPlatform"
            @change="handlePlatformChange"
            class="text-sm border border-gray-300 rounded px-2 py-1 focus:outline-none focus:ring-1 focus:ring-blue-500"
          >
            <option value="">すべて</option>
            <option
              v-for="platform in platformOptions"
              :key="platform.value"
              :value="platform.value"
            >
              {{ platform.label }}
            </option>
          </select>
        </div>

        <!-- 並び順フィルタ -->
        <div class="flex items-center space-x-2">
          <label class="text-sm font-medium text-gray-700">並び順:</label>
          <select
            v-model="selectedSort"
            @change="handleSortChange"
            class="text-sm border border-gray-300 rounded px-2 py-1 focus:outline-none focus:ring-1 focus:ring-blue-500"
          >
            <option value="created_at_desc">新しい順</option>
            <option value="created_at_asc">古い順</option>
            <option value="title_asc">タイトル順</option>
            <option value="authors_asc">著者順</option>
            <option value="published_date_desc">出版日順</option>
          </select>
        </div>

        <!-- フィルタクリアボタン -->
        <button
          v-if="hasActiveFilters"
          @click="clearAllFilters"
          class="text-sm text-blue-600 hover:text-blue-800 underline"
        >
          フィルタをクリア
        </button>
      </div>
    </div>

    <!-- アクティブなフィルタの表示 -->
    <div v-if="activeFilters.length > 0" class="mt-2 flex flex-wrap gap-2">
      <span
        v-for="filter in activeFilters"
        :key="filter.key"
        class="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-blue-100 text-blue-800"
      >
        {{ filter.label }}
        <button
          @click="removeFilter(filter.key)"
          class="ml-1 inline-flex items-center justify-center w-4 h-4 rounded-full text-blue-400 hover:bg-blue-200 hover:text-blue-600"
        >
          <svg class="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>
      </span>
    </div>
  </div>
</template>

<script>
export default {
  name: 'SearchBar',
  props: {
    modelValue: {
      type: String,
      default: ''
    },
    placeholder: {
      type: String,
      default: 'タイトルや著者で検索...'
    },
    showFilters: {
      type: Boolean,
      default: true
    },
    showSuggestions: {
      type: Boolean,
      default: false
    },
    platformOptions: {
      type: Array,
      default: () => []
    },
    debounceMs: {
      type: Number,
      default: 300
    }
  },
  emits: ['update:modelValue', 'search', 'filter-change', 'clear'],
  data() {
    return {
      localQuery: this.modelValue,
      selectedPlatform: '',
      selectedSort: 'created_at_desc',
      suggestions: [],
      debounceTimer: null
    }
  },
  computed: {
    hasActiveFilters() {
      return this.selectedPlatform || this.selectedSort !== 'created_at_desc'
    },

    activeFilters() {
      const filters = []
      
      if (this.selectedPlatform) {
        const platform = this.platformOptions.find(p => p.value === this.selectedPlatform)
        filters.push({
          key: 'platform',
          label: `プラットフォーム: ${platform?.label || this.selectedPlatform}`
        })
      }

      if (this.selectedSort !== 'created_at_desc') {
        const sortLabels = {
          'created_at_asc': '古い順',
          'title_asc': 'タイトル順',
          'authors_asc': '著者順',
          'published_date_desc': '出版日順'
        }
        filters.push({
          key: 'sort',
          label: `並び順: ${sortLabels[this.selectedSort]}`
        })
      }

      return filters
    }
  },
  watch: {
    modelValue(newValue) {
      this.localQuery = newValue
    }
  },
  methods: {
    handleInput() {
      this.$emit('update:modelValue', this.localQuery)
      
      // デバウンス処理
      if (this.debounceTimer) {
        clearTimeout(this.debounceTimer)
      }
      
      this.debounceTimer = setTimeout(() => {
        this.emitSearch()
      }, this.debounceMs)
    },

    handleSearch() {
      if (this.debounceTimer) {
        clearTimeout(this.debounceTimer)
      }
      this.emitSearch()
    },

    handleClear() {
      this.localQuery = ''
      this.$emit('update:modelValue', '')
      this.$emit('clear')
      this.emitSearch()
      this.$refs.searchInput.focus()
    },

    handlePlatformChange() {
      this.emitFilterChange()
    },

    handleSortChange() {
      this.emitFilterChange()
    },

    clearAllFilters() {
      this.selectedPlatform = ''
      this.selectedSort = 'created_at_desc'
      this.emitFilterChange()
    },

    removeFilter(filterKey) {
      if (filterKey === 'platform') {
        this.selectedPlatform = ''
      } else if (filterKey === 'sort') {
        this.selectedSort = 'created_at_desc'
      }
      this.emitFilterChange()
    },

    selectSuggestion(suggestion) {
      this.localQuery = suggestion.text
      this.$emit('update:modelValue', this.localQuery)
      this.suggestions = []
      this.emitSearch()
    },

    emitSearch() {
      this.$emit('search', {
        query: this.localQuery,
        platform: this.selectedPlatform,
        sort: this.selectedSort
      })
    },

    emitFilterChange() {
      this.$emit('filter-change', {
        platform: this.selectedPlatform,
        sort: this.selectedSort
      })
    },

    focus() {
      this.$refs.searchInput.focus()
    }
  }
}
</script>

<style scoped>
.search-bar {
  @apply w-full;
}
</style>