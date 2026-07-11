<template>
  <div class="card p-6">
    <div class="flex items-center mb-4">
      <h3 class="font-semibold text-ink-900">用户组与权限</h3>
      <el-button class="ml-auto" type="primary" @click="openAdd">
        <Plus class="w-4 h-4" /> 新建用户组
      </el-button>
    </div>

    <el-alert
      class="mb-4"
      type="info"
      :closable="false"
      title="权限说明"
      description="默认策略决定未显式列出的接口/页面的放行方式；显式的允许(allow)或拒绝(deny)优先于默认策略。管理员始终放行。"
    />

    <el-table :data="groups" stripe class="w-full">
      <el-table-column prop="id" label="ID" width="70" />
      <el-table-column prop="name" label="名称" />
      <el-table-column label="rps / rpm" width="140">
        <template #default="{ row }">{{ row.rps }} / {{ row.rpm }}</template>
      </el-table-column>
      <el-table-column label="rph / rpd" width="140">
        <template #default="{ row }">{{ row.rph }} / {{ row.rpd }}</template>
      </el-table-column>
      <el-table-column label="默认策略" width="110">
        <template #default="{ row }">
          <el-tag :type="row.defaultEffect === 'deny' ? 'danger' : 'success'" size="small">
            {{ row.defaultEffect === 'deny' ? '默认拒绝' : '默认允许' }}
          </el-tag>
        </template>
      </el-table-column>
      <el-table-column label="显式规则" width="110">
        <template #default="{ row }">
          <span class="text-sm text-ink-500">{{ ruleCount(row) }} 条</span>
        </template>
      </el-table-column>
      <el-table-column label="类型" width="100">
        <template #default="{ row }">
          <el-tag v-if="row.isSystem" size="small" type="info">内置</el-tag>
          <el-tag v-else size="small" type="success">自定义</el-tag>
        </template>
      </el-table-column>
      <el-table-column label="操作" width="160">
        <template #default="{ row }">
          <el-button size="small" @click="openEdit(row)">编辑</el-button>
          <el-button
            size="small"
            type="danger"
            :disabled="row.isSystem"
            @click="del(row)"
          >
            删除
          </el-button>
        </template>
      </el-table-column>
    </el-table>

    <el-dialog
      v-model="visible"
      :title="editing ? '编辑用户组' : '新建用户组'"
      width="640px"
    >
      <el-form :model="form" label-width="84px">
        <el-form-item label="名称">
          <el-input v-model="form.name" />
        </el-form-item>
        <el-row :gutter="12">
          <el-col :span="12">
            <el-form-item label="rps">
              <el-input v-model="form.rps" placeholder="-1 不限" />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="rpm">
              <el-input v-model="form.rpm" />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="rph">
              <el-input v-model="form.rph" />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="rpd">
              <el-input v-model="form.rpd" />
            </el-form-item>
          </el-col>
        </el-row>
        <el-form-item label="默认策略">
          <el-radio-group v-model="form.defaultEffect">
            <el-radio label="allow">默认允许</el-radio>
            <el-radio label="deny">默认拒绝</el-radio>
          </el-radio-group>
        </el-form-item>

        <el-divider>权限设置</el-divider>

        <div v-if="!catalog.length" class="text-sm text-ink-400">加载权限列表…</div>
        <div v-for="group in groupedCatalog" :key="group.type" class="mb-3">
          <p class="text-xs font-medium text-ink-500 mb-1">
            {{ group.type === 'api' ? '接口权限' : '页面权限' }}
          </p>
          <div
            v-for="p in group.items"
            :key="p.code"
            class="flex items-center justify-between py-1"
          >
            <div class="min-w-0">
              <p class="text-sm">{{ p.label }}</p>
              <p class="text-xs text-ink-400 truncate">{{ p.code }}</p>
            </div>
            <el-select v-model="form.permissions[p.code]" class="w-28" size="small">
              <el-option label="默认" value="" />
              <el-option label="允许" value="allow" />
              <el-option label="拒绝" value="deny" />
            </el-select>
          </div>
        </div>
      </el-form>

      <template #footer>
        <div class="flex items-center">
          <div class="text-xs text-ink-400">快速套用预设：</div>
          <el-button link type="primary" @click="applyPreset('pending')">待审核</el-button>
          <el-button link type="primary" @click="applyPreset('normal')">普通用户</el-button>
          <el-button link type="primary" @click="applyPreset('admin')">管理员</el-button>
          <div class="ml-auto">
            <el-button @click="visible = false">取消</el-button>
            <el-button type="primary" :loading="saving" @click="save">保存</el-button>
          </div>
        </div>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { onMounted, reactive, ref, computed } from 'vue'
import { Plus } from 'lucide-vue-next'
import { ElMessage, ElMessageBox } from 'element-plus'
import { adminApi } from '@/api/admin'

const groups = ref<any[]>([])
const visible = ref(false)
const editing = ref(false)
const saving = ref(false)
const catalog = ref<any[]>([])

const form = reactive({
  id: 0,
  name: '',
  rps: -1,
  rpm: -1,
  rph: -1,
  rpd: -1,
  defaultEffect: 'allow' as 'allow' | 'deny',
  permissions: {} as Record<string, '' | 'allow' | 'deny'>,
})

const PRESETS: Record<string, { defaultEffect: 'allow' | 'deny'; permissions: Record<string, 'allow' | 'deny'> }> = {
  pending: { defaultEffect: 'deny', permissions: { 'api:profile:view': 'allow', 'api:profile:edit': 'allow', 'page:profile': 'allow' } },
  normal: { defaultEffect: 'allow', permissions: {} },
  admin: { defaultEffect: 'allow', permissions: {} },
}

const groupedCatalog = computed(() => {
  const api = catalog.value.filter((p) => p.type === 'api')
  const page = catalog.value.filter((p) => p.type === 'page')
  return [
    { type: 'api', items: api },
    { type: 'page', items: page },
  ]
})

function ruleCount(g: any): number {
  try {
    const p = typeof g.permissions === 'string' ? JSON.parse(g.permissions || '{}') : g.permissions || {}
    return Object.keys(p).length
  } catch {
    return 0
  }
}

function num(v: any, d = -1) {
  const n = Number(v)
  return Number.isFinite(n) ? n : d
}

async function load() {
  try {
    const [g, c] = await Promise.all([adminApi.groups(), adminApi.groupPermissions()])
    groups.value = g
    catalog.value = c
  } catch {
    groups.value = []
  }
}

function openAdd() {
  editing.value = false
  Object.assign(form, {
    id: 0,
    name: '',
    rps: -1,
    rpm: -1,
    rph: -1,
    rpd: -1,
    defaultEffect: 'allow',
    permissions: {},
  })
  visible.value = true
}

function openEdit(g: any) {
  editing.value = true
  let perms: Record<string, string> = {}
  try {
    perms =
      typeof g.permissions === 'string'
        ? JSON.parse(g.permissions || '{}')
        : g.permissions || {}
  } catch {
    perms = {}
  }
  const mapped: Record<string, '' | 'allow' | 'deny'> = {}
  catalog.value.forEach((p) => {
    mapped[p.code] = (perms[p.code] as any) || ''
  })
  Object.assign(form, {
    id: g.id,
    name: g.name,
    rps: g.rps,
    rpm: g.rpm,
    rph: g.rph,
    rpd: g.rpd,
    defaultEffect: g.defaultEffect || 'allow',
    permissions: mapped,
  })
  visible.value = true
}

function applyPreset(kind: string) {
  const p = PRESETS[kind]
  if (!p) return
  form.defaultEffect = p.defaultEffect
  const next: Record<string, '' | 'allow' | 'deny'> = {}
  catalog.value.forEach((c) => {
    next[c.code] = (p.permissions[c.code] as any) || ''
  })
  form.permissions = next
  if (!editing.value && kind === 'pending') form.name = '待审核'
  if (!editing.value && kind === 'normal') form.name = '普通用户'
  if (!editing.value && kind === 'admin') form.name = '系统管理员'
  ElMessage.info('已套用预设，请点击保存生效')
}

async function save() {
  saving.value = true
  const permissions: Record<string, 'allow' | 'deny'> = {}
  Object.keys(form.permissions).forEach((k) => {
    const v = form.permissions[k]
    if (v === 'allow' || v === 'deny') permissions[k] = v
  })
  const payload: any = {
    name: form.name,
    rps: num(form.rps),
    rpm: num(form.rpm),
    rph: num(form.rph),
    rpd: num(form.rpd),
    defaultEffect: form.defaultEffect,
    permissions,
  }
  try {
    if (editing.value) await adminApi.updateGroup(form.id, payload)
    else await adminApi.createGroup(payload)
    ElMessage.success('已保存')
    visible.value = false
    await load()
  } catch {
    // 拦截器已提示
  } finally {
    saving.value = false
  }
}

async function del(g: any) {
  await ElMessageBox.confirm('确定删除该用户组？', '提示', { type: 'warning' })
  await adminApi.deleteGroup(g.id)
  ElMessage.success('已删除')
  await load()
}

onMounted(load)
</script>
