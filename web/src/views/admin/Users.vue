<template>
  <div class="space-y-4">
    <!-- 工具条 -->
    <div class="flex flex-wrap items-center gap-3 bg-white rounded-xl shadow-sm border border-slate-100 p-4">
      <el-input v-model="q.search" placeholder="搜索用户名" clearable class="w-52" @keyup.enter="load" @clear="load" />
      <el-select v-model="q.status" placeholder="状态" clearable class="w-36" @change="load">
        <el-option v-for="s in statusOptions" :key="s.value" :label="s.label" :value="s.value" />
      </el-select>
      <el-select v-model="q.groupId" placeholder="用户组" clearable class="w-36" @change="load">
        <el-option v-for="g in groups" :key="g.id" :label="g.name" :value="g.id" />
      </el-select>
      <el-button type="primary" :icon="Search" @click="load">查询</el-button>
      <el-button :icon="RefreshCw" @click="resetQuery">重置</el-button>
      <el-button type="success" :icon="UserPlus" class="ml-auto" @click="openCreate">新建用户</el-button>
    </div>

    <!-- 表格 -->
    <div class="bg-white rounded-xl shadow-sm border border-slate-100 overflow-hidden">
      <el-table :data="rows" v-loading="loading" stripe class="w-full">
        <el-table-column prop="id" label="ID" width="70" />
        <el-table-column prop="username" label="用户名" width="130" />
        <el-table-column prop="nickname" label="昵称" width="130" />
        <el-table-column label="用户组" width="120">
          <template #default="{ row }">
            <span class="text-ink-600">{{ row.group?.name || '待审核' }}</span>
          </template>
        </el-table-column>
        <el-table-column label="状态" width="110">
          <template #default="{ row }">
            <el-tag :type="statusTag(row.status)" effect="light" size="small">
              {{ statusLabel(row.status) }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column label="拒绝推送" width="90" align="center">
          <template #default="{ row }">
            <el-tag v-if="row.rejectPush" type="warning" size="small" effect="plain">是</el-tag>
            <span v-else class="text-ink-400">否</span>
          </template>
        </el-table-column>
        <el-table-column label="类型" width="80" align="center">
          <template #default="{ row }">
            <el-tag v-if="row.isVirtual" type="info" size="small" effect="plain">虚拟</el-tag>
            <span v-else class="text-ink-400">普通</span>
          </template>
        </el-table-column>
        <el-table-column prop="createdAt" label="注册时间" min-width="170" />
        <el-table-column label="操作" width="270" fixed="right">
          <template #default="{ row }">
            <el-button link type="primary" size="small" @click="openEdit(row)">编辑</el-button>
            <el-button link type="primary" size="small" @click="openReset(row)">重置密码</el-button>
            <el-button link type="warning" size="small" @click="forceLogout(row)">登出</el-button>
            <el-button v-if="row.status === 3" link type="success" size="small" @click="unban(row)">解封</el-button>
            <el-button v-else link type="danger" size="small" @click="openBan(row)">封禁</el-button>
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

    <!-- 新建/编辑用户 -->
    <el-dialog v-model="dialogVisible" :title="editing ? '编辑用户 #' + form.id : '新建用户'" width="460px">
      <el-form :model="form" label-width="88px">
        <el-form-item label="用户名" v-if="!editing">
          <el-input v-model="form.username" placeholder="登录用户名" />
        </el-form-item>
        <el-form-item label="昵称">
          <el-input v-model="form.nickname" placeholder="展示昵称" />
        </el-form-item>
        <el-form-item label="密码" v-if="!editing">
          <el-input v-model="form.password" type="password" show-password placeholder="至少 6 位" />
        </el-form-item>
        <el-form-item label="用户组">
          <el-select v-model="form.groupId" placeholder="选择组" class="w-full">
            <el-option v-for="g in groups" :key="g.id" :label="g.name" :value="g.id" />
          </el-select>
        </el-form-item>
        <el-form-item label="状态" v-if="editing">
          <el-select v-model="form.status" class="w-full">
            <el-option v-for="s in statusOptions" :key="s.value" :label="s.label" :value="s.value" />
          </el-select>
        </el-form-item>
        <el-form-item label="拒绝推送" v-if="editing">
          <el-switch v-model="form.rejectPushBool" />
        </el-form-item>
        <el-form-item label="虚拟用户" v-if="!editing">
          <el-switch v-model="form.isVirtual" />
        </el-form-item>
        <el-form-item label="管理员备注" v-if="editing">
          <el-input v-model="form.note" type="textarea" :rows="2" placeholder="可选" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" :loading="submitting" @click="submit">确定</el-button>
      </template>
    </el-dialog>

    <!-- 重置密码 -->
    <el-dialog v-model="resetVisible" title="重置密码并强制登出" width="420px">
      <el-input v-model="resetPwd" type="password" show-password placeholder="新密码（至少 6 位）" />
      <template #footer>
        <el-button @click="resetVisible = false">取消</el-button>
        <el-button type="primary" :loading="submitting" @click="submitReset">确定</el-button>
      </template>
    </el-dialog>

    <!-- 封禁 -->
    <el-dialog v-model="banVisible" :title="'封禁用户 #' + (banTarget?.id || '')" width="440px">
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
import { ElMessage, ElMessageBox } from 'element-plus'
import { Search, RefreshCw, UserPlus } from 'lucide-vue-next'
import { adminApi } from '@/api/admin'

const statusOptions = [
  { value: 0, label: '待审核' },
  { value: 1, label: '正常' },
  { value: 2, label: '紧急安全' },
  { value: 3, label: '已封禁' },
]
function statusLabel(s: number) {
  return statusOptions.find((o) => o.value === s)?.label || '未知'
}
function statusTag(s: number): 'info' | 'success' | 'danger' | 'warning' {
  return s === 1 ? 'success' : s === 3 ? 'danger' : s === 2 ? 'warning' : 'info'
}

const rows = ref<any[]>([])
const groups = ref<any[]>([])
const total = ref(0)
const loading = ref(false)
const q = reactive({ search: '', status: undefined as number | undefined, groupId: undefined as number | undefined, page: 1, size: 10 })

async function load() {
  loading.value = true
  try {
    const res: any = await adminApi.users(q)
    rows.value = res.list || []
    total.value = res.total || 0
  } finally {
    loading.value = false
  }
}
function resetQuery() {
  q.search = ''
  q.status = undefined
  q.groupId = undefined
  q.page = 1
  load()
}

// 新建/编辑
const dialogVisible = ref(false)
const editing = ref(false)
const submitting = ref(false)
const form = reactive<any>({ id: 0, username: '', nickname: '', password: '', groupId: 2, status: 1, rejectPushBool: false, isVirtual: false, note: '' })

function openCreate() {
  editing.value = false
  Object.assign(form, { id: 0, username: '', nickname: '', password: '', groupId: 2, isVirtual: false })
  dialogVisible.value = true
}
function openEdit(row: any) {
  editing.value = true
  Object.assign(form, {
    id: row.id, nickname: row.nickname, groupId: row.group?.id ?? 1,
    status: row.status, rejectPushBool: !!row.rejectPush, note: row.note || '',
  })
  dialogVisible.value = true
}
async function submit() {
  submitting.value = true
  try {
    if (editing.value) {
      await adminApi.updateUser(form.id, {
        nickname: form.nickname, groupId: form.groupId, status: form.status,
        rejectPush: form.rejectPushBool ? 1 : 0, note: form.note,
      })
      ElMessage.success('已保存')
    } else {
      await adminApi.createUser({
        username: form.username, nickname: form.nickname, password: form.password,
        groupId: form.groupId, isVirtual: form.isVirtual ? 1 : 0,
      })
      ElMessage.success('用户已创建')
    }
    dialogVisible.value = false
    load()
  } finally {
    submitting.value = false
  }
}

// 重置密码
const resetVisible = ref(false)
const resetTarget = ref<any>(null)
const resetPwd = ref('')
function openReset(row: any) {
  resetTarget.value = row
  resetPwd.value = ''
  resetVisible.value = true
}
async function submitReset() {
  if (resetPwd.value.length < 6) return ElMessage.warning('密码至少 6 位')
  submitting.value = true
  try {
    await adminApi.resetPassword(resetTarget.value.id, resetPwd.value)
    ElMessage.success('密码已重置并强制登出')
    resetVisible.value = false
  } finally {
    submitting.value = false
  }
}

// 强制登出
async function forceLogout(row: any) {
  await ElMessageBox.confirm(`确认强制用户 ${row.username} 全部设备登出？`, '提示', { type: 'warning' })
  await adminApi.forceLogout(row.id)
  ElMessage.success('已强制登出')
}

// 封禁
const banVisible = ref(false)
const banTarget = ref<any>(null)
const banType = ref('username')
const banTargetIp = ref('')
const banReason = ref('')
const banExpire = ref<any>(null)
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
    await adminApi.ban(banTarget.value.id, {
      type: banType.value,
      target: banType.value === 'ip' ? banTargetIp.value : undefined,
      reason: banReason.value || undefined,
      expiresAt: banExpire.value ? new Date(banExpire.value).toISOString() : undefined,
    })
    ElMessage.success('已封禁')
    banVisible.value = false
    load()
  } finally {
    submitting.value = false
  }
}
async function unban(row: any) {
  await ElMessageBox.confirm(`确认解封 ${row.username}？`, '提示', { type: 'warning' })
  await adminApi.unban(row.id)
  ElMessage.success('已解封')
  load()
}

onMounted(async () => {
  groups.value = (await adminApi.groups()) || []
  load()
})
</script>
