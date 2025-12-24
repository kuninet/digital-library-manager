<template>
  <div class="px-4 py-6">
    <div class="sm:flex sm:items-center">
      <div class="sm:flex-auto">
        <h1 class="text-2xl font-semibold text-gray-900">書籍一覧</h1>
        <p class="mt-2 text-sm text-gray-700">
          登録された電子書籍の一覧です。
        </p>
      </div>
      <div class="mt-4 sm:mt-0 sm:ml-16 sm:flex-none">
        <button
          type="button"
          class="inline-flex items-center justify-center rounded-md border border-transparent bg-blue-600 px-4 py-2 text-sm font-medium text-white shadow-sm hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 sm:w-auto"
        >
          書籍を追加
        </button>
      </div>
    </div>

    <!-- 書籍一覧（プレースホルダー） -->
    <div class="mt-8">
      <div class="bg-white shadow rounded-lg p-6">
        <div class="text-center py-12">
          <div class="text-gray-400 text-6xl mb-4">📚</div>
          <h3 class="text-lg font-medium text-gray-900 mb-2">
            書籍がまだ登録されていません
          </h3>
          <p class="text-gray-500">
            書籍を追加するか、インポート機能を使用して書籍を登録してください。
          </p>
          <div class="mt-6">
            <button
              type="button"
              class="inline-flex items-center px-4 py-2 border border-gray-300 shadow-sm text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
            >
              インポート機能を使用
            </button>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script>
export default {
  name: 'Home'
}
</script>