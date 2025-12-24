<template>
  <div class="px-4 py-6">
    <div class="sm:flex sm:items-center">
      <div class="sm:flex-auto">
        <h1 class="text-2xl font-semibold text-gray-900">コレクション</h1>
        <p class="mt-2 text-sm text-gray-700">
          書籍をグループ化して管理できます。
        </p>
      </div>
      <div class="mt-4 sm:mt-0 sm:ml-16 sm:flex-none">
        <button
          type="button"
          class="inline-flex items-center justify-center rounded-md border border-transparent bg-blue-600 px-4 py-2 text-sm font-medium text-white shadow-sm hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 sm:w-auto"
        >
          コレクションを作成
        </button>
      </div>
    </div>

    <!-- コレクション一覧（プレースホルダー） -->
    <div class="mt-8">
      <div class="bg-white shadow rounded-lg p-6">
        <div class="text-center py-12">
          <div class="text-gray-400 text-6xl mb-4">📁</div>
          <h3 class="text-lg font-medium text-gray-900 mb-2">
            コレクションがまだ作成されていません
          </h3>
          <p class="text-gray-500">
            コレクションを作成して書籍を整理しましょう。
          </p>
        </div>
      </div>
    </div>
  </div>
</template>

<script>
export default {
  name: 'Collections'
}
</script>