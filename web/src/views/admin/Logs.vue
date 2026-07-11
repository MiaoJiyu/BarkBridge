<template>
  <div class="card p-6">
    <div class="flex items-center mb-4">
      <h3 class="font-semibold text-ink-900">访问日志</h3>
      <el-button class="ml-auto" :loading="loading" @click="load">刷新</el-button>
    </div>

    <el-form :inline="true" class="mb-4" @submit.prevent>
      <el-form-item label="用户ID">
        <el-input v-model="q.userId" placeholder="可选" class="w-24" />
      </el-form-item>
      <el-form-item label="方法">
        <el-select v-model="q.method" placeholder="全部" clearable class="w-28">
          <el-option v-for="m in methods" :key="m" :label="m" :value="m" />
        </el-select>
      </el-form-item>
      <el-form-item label="状态码">
        <el-input v-model="q.status" placeholder="可选" class="w-24" />
      </el-form-item>
      <el-form-item label="路径">
        <el-input v-model="q.path" placeholder="模糊匹配" class="w-48" />
      </el-form-item>
      <el-form-item>
        <el-button type="primary" :loading="loading" @click="search">查询</el-button>
      </el-form-item>
    </el-form>

    <el-table :data="list" stripe class="w-full" v-loading="loading">
      <el-table-column label="时间" width="180">
        <template #default="{ row }">{{ row.createdAt }}</template>
      </el-table-column>
      <el-table-column label="方法" width="90">
        <template #default="{ row }">
          <el-tag size="small">{{ row.method }}</el-tag>
        </template>
      </el-table-column>
      <el-table-column prop="path" label="路径" min-width="200" show-overflow-tooltip />
      <el-table-column label="状态" width="90">
        <template #default="{ row }">
          <el-tag :type="row.status < 400 ? 'success' : row.status < 500 ? 'warning' : 'danger'" size="small">
            {{ row.status }}
          </el-tag>
        </template>
      </el-table-column>
      <el-table-column label="耗时" width="100">
        <template #default="{ row }">{{ row.latencyMs }} ms</template>
      </el-table-column>
      <el-table-column prop="userId" label="用户" width="90">
        <template #default="{ row }">{{ row.userId || '-' }}</template>
      </el-table-column>
      <el-table-column prop="ip" label="IP" width="130" />
      <el-table-column prop="userAgent" label="UA" min-width="160" show-overflow-tooltip />
    </el-table>

    <div class="flex justify-end mt-4">
      <el-pagination
        layout="total, prev, pager, next"
        :total="total"
        :current-page="q.page"
        :page-size="q.size"
        @current-change="onPage"
      />
    </div>
  </div>
</template>

<script setup lang="ts">
import { onMounted, reactive, ref } from 'vue'
import { adminApi } from '@/api/admin'

const methods = ['GET', 'POST', 'PUT', 'DELETE', 'PATCH']
const list = ref<any[]>([])
const total = ref(0)
const loading = ref(false)
const q = reactive({
  page: 1,
  size: 20,
  userId: '',
  method: '',
  status: '',
  path: '',
})

async function load() {
  loading.value = true
  try {
    const r: any = await adminApi.logs({
      page: q.page,
      size: q.size,
      userId: q.userId || undefined,
      method: q.method || undefined,
      status: q.status || undefined,
      path: q.path || undefined,
    })
    list.value = (r.list || []).map((x: any) => ({ ...x, latencyMs: x.latency }))
    total.value = r.total || 0
  } catch {
    list.value = []
  } finally {
    loading.value = false
  }
}

function search() {
  q.page = 1
  load()
}

function onPage(p: number) {
  q.page = p
  load()
}

onMounted(load)
</script>
