<template>
  <div class="card p-6">
    <div class="flex items-center gap-2 font-semibold text-ink-900 mb-5">
      <History class="w-4 h-4 text-brand-600" /> 消息历史
    </div>

    <el-table :data="rows" stripe class="w-full" empty-text="暂无推送记录">
      <el-table-column label="标题" min-width="160">
        <template #default="{ row }">
          <span class="font-medium">{{ row.title || '（无标题）' }}</span>
          <p class="text-xs text-ink-500 truncate">{{ row.subtitle }}</p>
        </template>
      </el-table-column>
      <el-table-column label="接收方" width="110">
        <template #default="{ row }">#{{ row.receiverId }}</template>
      </el-table-column>
      <el-table-column label="状态" width="110">
        <template #default="{ row }">
          <el-tag :type="statusType(row.status)" size="small">
            {{ statusText(row.status) }}
          </el-tag>
        </template>
      </el-table-column>
      <el-table-column label="时间" width="170">
        <template #default="{ row }">
          {{ format(row.createdAt) }}
        </template>
      </el-table-column>
    </el-table>

    <div class="flex items-center justify-between mt-5">
      <span class="text-xs text-ink-500">共 {{ total }} 条</span>
      <div class="flex items-center gap-2">
        <span class="text-xs text-ink-500 mr-2">每页</span>
        <el-select v-model="size" class="w-20" @change="changeSize">
          <el-option :value="10" label="10" />
          <el-option :value="20" label="20" />
          <el-option :value="50" label="50" />
        </el-select>
        <el-button :disabled="page <= 1" @click="prev">上一页</el-button>
        <span class="text-sm text-ink-600">第 {{ page }} 页</span>
        <el-button :disabled="rows.length < size" @click="next">下一页</el-button>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { History } from 'lucide-vue-next'
import { pushApi } from '@/api/push'

const rows = ref<any[]>([])
const total = ref(0)
const page = ref(1)
const size = ref(10)

async function load() {
  try {
    const data = await pushApi.history(page.value, size.value)
    rows.value = data.list || []
    total.value = data.total || 0
  } catch {
    rows.value = []
  }
}
function prev() {
  if (page.value > 1) {
    page.value -= 1
    load()
  }
}
function next() {
  if (rows.value.length >= size.value) {
    page.value += 1
    load()
  }
}
function changeSize() {
  page.value = 1
  load()
}
function statusType(s: string) {
  return s === 'success' ? 'success' : s === 'rejected' ? 'warning' : 'danger'
}
function statusText(s: string) {
  return s === 'success' ? '成功' : s === 'rejected' ? '被拒绝' : s === 'security_blocked' ? '安全拦截' : '失败'
}
function format(d: string) {
  if (!d) return ''
  return new Date(d).toLocaleString('zh-CN')
}

onMounted(load)
</script>
