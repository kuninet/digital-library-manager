import axios from 'axios'

// APIクライアントの設定
const apiClient = axios.create({
  baseURL: '/api',
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json'
  }
})

// レスポンスインターセプター（エラーハンドリング）
apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    console.error('API Error:', error.response?.data || error.message)
    return Promise.reject(error)
  }
)

// 書籍API
export const bookAPI = {
  // 全書籍取得
  async getAll(params = {}) {
    const response = await apiClient.get('/books', { params })
    return response.data
  },

  // 書籍詳細取得
  async getById(id) {
    const response = await apiClient.get(`/books/${id}`)
    return response.data
  },

  // 書籍作成
  async create(bookData) {
    const response = await apiClient.post('/books', bookData)
    return response.data
  },

  // 書籍更新
  async update(id, bookData) {
    const response = await apiClient.put(`/books/${id}`, bookData)
    return response.data
  },

  // 書籍削除
  async delete(id) {
    await apiClient.delete(`/books/${id}`)
  },

  // 全書籍削除
  async deleteAll() {
    const response = await apiClient.delete('/books/all', {
      data: { confirm: 'DELETE_ALL_BOOKS' }
    })
    return response.data
  },

  // 書籍検索
  async search(params = {}) {
    const response = await apiClient.get('/search', { params })
    return response.data
  }
}

// コレクションAPI
export const collectionAPI = {
  // 全コレクション取得
  async getAll() {
    const response = await apiClient.get('/collections')
    return response.data
  },

  // コレクション詳細取得
  async getById(id) {
    const response = await apiClient.get(`/collections/${id}`)
    return response.data
  },

  // コレクション作成
  async create(collectionData) {
    const response = await apiClient.post('/collections', collectionData)
    return response.data
  },

  // コレクション更新
  async update(id, collectionData) {
    const response = await apiClient.put(`/collections/${id}`, collectionData)
    return response.data
  },

  // コレクション削除
  async delete(id) {
    await apiClient.delete(`/collections/${id}`)
  },

  // 書籍をコレクションに追加
  async addBook(collectionId, bookId) {
    const response = await apiClient.post(`/collections/${collectionId}/books`, {
      bookId
    })
    return response.data
  },

  // 書籍をコレクションから削除
  async removeBook(collectionId, bookId) {
    await apiClient.delete(`/collections/${collectionId}/books/${bookId}`)
  },

  // コレクション内の書籍取得
  async getBooks(collectionId) {
    const response = await apiClient.get(`/collections/${collectionId}/books`)
    return response.data
  }
}

// インポートAPI（プレースホルダー）
export const importAPI = {
  async previewKindleImport(data) {
    const response = await apiClient.post('/import/kindle/preview', data)
    return response.data
  },

  async importKindle(data) {
    const response = await apiClient.post('/import/kindle', data)
    return response.data
  },

  async importAppleBooks(data) {
    const response = await apiClient.post('/import/apple-books', data)
    return response.data
  },

  async importCSV(file) {
    const formData = new FormData()
    formData.append('csvFile', file)
    
    const response = await apiClient.post('/import/csv', formData, {
      headers: {
        'Content-Type': 'multipart/form-data'
      }
    })
    return response.data
  },

  async scanFolder(folderPath) {
    const response = await apiClient.post('/import/scan-folder', {
      folderPath
    })
    return response.data
  }
}

// 検索API（プレースホルダー）
export const searchAPI = {
  async search(query, filters = {}) {
    const response = await apiClient.get('/search', {
      params: { q: query, ...filters }
    })
    return response.data
  }
}

export default apiClient