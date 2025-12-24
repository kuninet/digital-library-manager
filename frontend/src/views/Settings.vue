<template>
  <div class="px-4 py-6">
    <div class="sm:flex sm:items-center">
      <div class="sm:flex-auto">
        <h1 class="text-2xl font-semibold text-gray-900">設定</h1>
        <p class="mt-2 text-sm text-gray-700">
          アプリケーションの設定を管理します。
        </p>
      </div>
    </div>

    <!-- 設定項目（プレースホルダー） -->
    <div class="mt-8 space-y-6">
      <!-- インポート設定 -->
      <div class="bg-white shadow rounded-lg">
        <div class="px-6 py-4 border-b border-gray-200">
          <h3 class="text-lg font-medium text-gray-900">インポート設定</h3>
        </div>
        <div class="px-6 py-4">
          <div class="space-y-4">
            <div>
              <label class="block text-sm font-medium text-gray-700">
                デフォルトスキャンフォルダ
              </label>
              <input
                type="text"
                class="mt-1 block w-full border-gray-300 rounded-md shadow-sm focus:ring-blue-500 focus:border-blue-500 sm:text-sm"
                placeholder="/Users/username/Documents/Books"
                disabled
              />
              <p class="mt-1 text-sm text-gray-500">
                ローカルファイルスキャン時のデフォルトフォルダです。
              </p>
            </div>
          </div>
        </div>
      </div>

      <!-- API設定 -->
      <div class="bg-white shadow rounded-lg">
        <div class="px-6 py-4 border-b border-gray-200">
          <h3 class="text-lg font-medium text-gray-900">API設定</h3>
        </div>
        <div class="px-6 py-4">
          <div class="space-y-4">
            <div>
              <label class="block text-sm font-medium text-gray-700">
                Google Books API キー
              </label>
              <input
                type="password"
                class="mt-1 block w-full border-gray-300 rounded-md shadow-sm focus:ring-blue-500 focus:border-blue-500 sm:text-sm"
                placeholder="未設定"
                disabled
              />
            </div>
            <div>
              <label class="block text-sm font-medium text-gray-700">
                Amazon Product Advertising API
              </label>
              <input
                type="password"
                class="mt-1 block w-full border-gray-300 rounded-md shadow-sm focus:ring-blue-500 focus:border-blue-500 sm:text-sm"
                placeholder="未設定"
                disabled
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script>
export default {
  name: 'Settings'
}
</script>