<template>
  <div class="space-y-4">
    <!-- 工具条 -->
    <div class="flex flex-wrap items-center gap-3 bg-white rounded-xl shadow-sm border border-slate-100 p-4">
      <el-input v-model="q.senderId" placeholder="发送方 ID" clearable class="w-40" @keyup.enter="load" />
      <el-input v-model="q.receiverId" placeholder="接收方 ID" clearable class="w-40" @keyup.enter="load" />
      <el-select v-model="q.status" placeholder="状态" clearable class="w-40" @change="load">
        <el-option v-for="s in statusOptions" :key="s.value" :label="s.label" :value="s.value" />
      </el-select>
      <el-button type="primary" :icon="Search" @click="load">查询</el-button>
      <el-button :icon="RefreshCw" @click="resetQuery">重置</el-button>
    </div>

    <!-- 表格 -->
    <div class="bg-white rounded-xl shadow-sm border border-slate-100 overflow-hidden">
      <el-table :data="rows" v-loading="loading" stripe class="w-full">
        <el-table-column prop="id" label="ID" width="70" />
        <el-table-column prop="senderId" label="发送方" width="90" />
        <el-table-column prop="receiverId" label="接收方" width="90" />
        <el-table-column prop="title" label="标题" min-width="150" show-overflow-tooltip />
        <el-table-column label="内容类型" width="100">
          <template #default="{ row }">
            <el-tag :type="row.contentType === 'markdown' ? 'primary' : 'info'" size="small" effect="plain">
              {{ row.contentType === 'markdown' ? 'Markdown' : '文本' }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column label="状态" width="120">
          <template #default="{ row }">
            <el-tag :type="statusTag(row.status)" effect="light" size="small">
              {{ statusLabel(row.status) }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="responseCode" label="响应码" width="90" align="center" />
        <el-table-column prop="createdAt" label="时间" min-width="170" />
        <el-table-column label="操作" width="140" fixed="right">
          <template #default="{ row }">
            <el-button link type="primary" size="small" @click="openDetail(row)">详情</el-button>
            <el-button v-if="row.status !== 'success'" link type="danger" size="small" @click="openBan(row)">封禁发送方</el-button>
          </template>
        </el-table-column>
      </el-table>
      <div class="flex justify-end p-3">
        <el-pagination
          background layout="total, prev, pager, next"
          :total="total" :page-size="q.size" :current-page="q.page"
          @current-change="(p:number)=>{ q.page = p; load() }"
        />
      </div>
    </div>

    <!-- 详情 -->
    <el-dialog v-model="detailVisible" title="推送详情" width="560px">
      <el-descriptions :column="1" border v-if="current">
        <el-descriptions-item label="ID">{{ current.id }}</el-descriptions-item>
        <el-descriptions-item label="发送方 / 接收方">{{ current.senderId }} → {{ current.receiverId }}</el-descriptions-item>
        <el-descriptions-item label="服务器">{{ current.serverId || '-' }}</el-descriptions-item>
        <el-descriptions-item label="标题">{{ current.title || '-' }}</el-descriptions-item>
        <el-descriptions-item label="副标题">{{ current.subtitle || '-' }}</el-descriptions-item>
        <el-descriptions-item label="正文">
          <pre class="whitespace-pre-wrap text-xs text-ink-700 max-h-40 overflow-auto">{{ current.body || current.markdown || '-' }}</pre>
        </el-descriptions-item>
        <el-descriptions-item label="高级参数">{{ current.advancedParams ? JSON.stringify(current.advancedParams) : '-' }}</el-descriptions-item>
        <el-descriptions-item label="状态">{{ statusLabel(current.status) }}</el-descriptions-item>
        <el-descriptions-item label="响应码">{{ current.responseCode ?? '-' }}</el-descriptions-item>
        <el-descriptions-item label="响应体">{{ current.responseBody || '-' }}</el-descriptions-item>
        <el-descriptions-item label="错误">{{ current.errorMessage || '-' }}</el-descriptions-item>
        <el-descriptions-item label="时间">{{ current.createdAt }}</el-descriptions-item>
      </el-descriptions>
      <template #footer>
        <el-button @click="detailVisible = false">关闭</el-button>
      </template>
    </el-dialog>

    <!-- 封禁发送方 -->
    <el-dialog v-model="banVisible" :title="'封禁发送方 #' + (banTarget?.senderId || '')" width="440px">
      <el-form label-width="80px">
        <el-form-item label="类型">
          <el-radio-group v-model="banType">
            <el-radio value="username">按用户名</el-radio>
            <el-radio value="ip">按 IP</el-radio>
          </el-radio-group>
        </el-form-item>
        <el-form-item label="目标" v-if="banType === 'ip'">
          <el-input v-model="banTargetIp" placeholder="被封禁的 IP 地址" />
        </el-form-item>
        <el-form-item label="原因">
          <el-input v-model="banReason" placeholder="封禁原因（可选）" />
        </el-form-item>
        <el-form-item label="到期">
          <el-date-picker v-model="banExpire" type="datetime" placeholder="留空为永久" class="w-full" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="banVisible = false">取消</el-button>
        <el-button type="danger" :loading="submitting" @click="submitBan">确认封禁</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { onMounted, reactive, ref } from 'vue'
import { ElMessage } from 'element-plus'
import { Search, RefreshCw } from 'lucide-vue-next'
import { adminApi } from '@/api/admin'

const statusOptions = [
  { value: 'success', label: '成功' },
  { value: 'failed', label: '失败' },
  { value: 'rejected', label: '被拒' },
  { value: 'security_blocked', label: '安全拦截' },
]
function statusLabel(s: string) {
  return statusOptions.find((o) => o.value === s)?.label || s
}
function statusTag(s: string): 'success' | 'danger' | 'warning' | 'info' {
  if (s === 'success') return 'success'
  if (s === 'security_blocked') return 'warning'
  if (s === 'rejected') return 'info'
  return 'danger'
}

const rows = ref<any[]>([])
const total = ref(0)
const loading = ref(false)
const q = reactive({ senderId: undefined as number | undefined, receiverId: undefined as number | undefined, status: undefined as string | undefined, page: 1, size: 10 })

async function load() {
  loading.value = true
  try {
    const res: any = await adminApi.pushHistory({
      senderId: q.senderId || undefined,
      receiverId: q.receiverId || undefined,
      status: q.status,
      page: q.page,
      size: q.size,
    })
    rows.value = res.list || []
    total.value = res.total || 0
  } finally {
    loading.value = false
  }
}
function resetQuery() {
  q.senderId = undefined
  q.receiverId = undefined
  q.status = undefined
  q.page = 1
  load()
}

// 详情
const detailVisible = ref(false)
const current = ref<any>(null)
function openDetail(row: any) {
  current.value = row
  detailVisible.value = true
}

// 封禁发送方
const banVisible = ref(false)
const banTarget = ref<any>(null)
const banType = ref('username')
const banTargetIp = ref('')
const banReason = ref('')
const banExpire = ref<any>(null)
const submitting = ref(false)
function openBan(row: any) {
  banTarget.value = row
  banType.value = 'username'
  banTargetIp.value = ''
  banReason.value = ''
  banExpire.value = null
  banVisible.value = true
}
async function submitBan() {
  submitting.value = true
  try {
    await adminApi.banFromHistory(banTarget.value.id, {
      type: banType.value,
      target: banType.value === 'ip' ? banTargetIp.value : undefined,
      reason: banReason.value || undefined,
      expiresAt: banExpire.value ? new Date(banExpire.value).toISOString() : undefined,
    })
    ElMessage.success('已封禁发送方')
    banVisible.value = false
    load()
  } finally {
    submitting.value = false
  }
}

onMounted(load)
</script>
