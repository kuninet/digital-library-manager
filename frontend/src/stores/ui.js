import { defineStore } from 'pinia'

export const useUIStore = defineStore('ui', {
  state: () => ({
    // レイアウト設定
    sidebarOpen: false,
    viewMode: 'grid', // 'grid' | 'list'
    
    // モーダル・ダイアログ状態
    modals: {
      bookDetail: false,
      bookEdit: false,
      collectionCreate: false,
      collectionEdit: false,
      importWizard: false,
      confirmDelete: false
    },
    
    // 選択状態
    selectedBookId: null,
    selectedCollectionId: null,
    
    // 通知・メッセージ
    notifications: [],
    
    // ローディング状態（グローバル）
    globalLoading: false,
    
    // 設定
    preferences: {
      booksPerPage: 20,
      defaultSort: 'created_at',
      defaultOrder: 'desc',
      showBookInfo: true,
      theme: 'light'
    }
  }),

  getters: {
    isModalOpen: (state) => (modalName) => {
      return state.modals[modalName] || false
    },

    hasNotifications: (state) => state.notifications.length > 0,

    unreadNotifications: (state) => {
      return state.notifications.filter(n => !n.read)
    },

    isGridView: (state) => state.viewMode === 'grid',
    
    isListView: (state) => state.viewMode === 'list'
  },

  actions: {
    // サイドバー制御
    toggleSidebar() {
      this.sidebarOpen = !this.sidebarOpen
    },

    closeSidebar() {
      this.sidebarOpen = false
    },

    openSidebar() {
      this.sidebarOpen = true
    },

    // 表示モード切り替え
    setViewMode(mode) {
      if (['grid', 'list'].includes(mode)) {
        this.viewMode = mode
      }
    },

    toggleViewMode() {
      this.viewMode = this.viewMode === 'grid' ? 'list' : 'grid'
    },

    // モーダル制御
    openModal(modalName) {
      if (this.modals.hasOwnProperty(modalName)) {
        this.modals[modalName] = true
      }
    },

    closeModal(modalName) {
      if (this.modals.hasOwnProperty(modalName)) {
        this.modals[modalName] = false
      }
    },

    closeAllModals() {
      Object.keys(this.modals).forEach(key => {
        this.modals[key] = false
      })
    },

    // 選択状態管理
    selectBook(bookId) {
      this.selectedBookId = bookId
    },

    selectCollection(collectionId) {
      this.selectedCollectionId = collectionId
    },

    clearSelections() {
      this.selectedBookId = null
      this.selectedCollectionId = null
    },

    // 通知管理
    addNotification(notification) {
      const id = Date.now() + Math.random()
      const newNotification = {
        id,
        type: 'info', // 'success' | 'error' | 'warning' | 'info'
        title: '',
        message: '',
        read: false,
        timestamp: new Date(),
        autoClose: true,
        duration: 5000,
        ...notification
      }

      this.notifications.unshift(newNotification)

      // 自動削除
      if (newNotification.autoClose) {
        setTimeout(() => {
          this.removeNotification(id)
        }, newNotification.duration)
      }

      return id
    },

    removeNotification(id) {
      this.notifications = this.notifications.filter(n => n.id !== id)
    },

    markNotificationAsRead(id) {
      const notification = this.notifications.find(n => n.id === id)
      if (notification) {
        notification.read = true
      }
    },

    clearAllNotifications() {
      this.notifications = []
    },

    // 成功通知のヘルパー
    showSuccess(message, title = '成功') {
      return this.addNotification({
        type: 'success',
        title,
        message
      })
    },

    // エラー通知のヘルパー
    showError(message, title = 'エラー') {
      return this.addNotification({
        type: 'error',
        title,
        message,
        autoClose: false // エラーは手動で閉じる
      })
    },

    // 警告通知のヘルパー
    showWarning(message, title = '警告') {
      return this.addNotification({
        type: 'warning',
        title,
        message
      })
    },

    // 情報通知のヘルパー
    showInfo(message, title = '情報') {
      return this.addNotification({
        type: 'info',
        title,
        message
      })
    },

    // グローバルローディング制御
    setGlobalLoading(loading) {
      this.globalLoading = loading
    },

    // 設定管理
    updatePreference(key, value) {
      if (this.preferences.hasOwnProperty(key)) {
        this.preferences[key] = value
        this.savePreferences()
      }
    },

    updatePreferences(preferences) {
      this.preferences = { ...this.preferences, ...preferences }
      this.savePreferences()
    },

    savePreferences() {
      try {
        localStorage.setItem('digital-library-preferences', JSON.stringify(this.preferences))
      } catch (error) {
        console.warn('設定の保存に失敗しました:', error)
      }
    },

    loadPreferences() {
      try {
        const saved = localStorage.getItem('digital-library-preferences')
        if (saved) {
          const preferences = JSON.parse(saved)
          this.preferences = { ...this.preferences, ...preferences }
        }
      } catch (error) {
        console.warn('設定の読み込みに失敗しました:', error)
      }
    },

    // 初期化
    initialize() {
      this.loadPreferences()
    }
  }
})