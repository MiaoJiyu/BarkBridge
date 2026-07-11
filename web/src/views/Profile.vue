<template>
  <div class="space-y-6">
    <!-- 推送服务器 -->
    <div class="card p-6">
      <div class="flex items-center mb-4">
        <h3 class="flex items-center gap-2 font-semibold text-ink-900">
          <Server class="w-4 h-4 text-brand-600" /> 推送服务器
        </h3>
        <el-button class="ml-auto" type="primary" @click="openAdd">
          <Plus class="w-4 h-4" /> 新增服务器
        </el-button>
      </div>
      <div v-if="servers.length" class="space-y-2">
        <div
          v-for="s in servers"
          :key="s.id"
          class="flex items-center gap-3 rounded-xl border border-slate-100 p-3"
        >
          <div class="min-w-0">
            <p class="text-sm font-medium">
              {{ s.name }}
              <el-tag v-if="s.isDefault" size="small" type="success">默认</el-tag>
              <el-tag v-if="s.verified" size="small" type="success">已验证</el-tag>
              <el-tag v-else size="small" type="warning">未验证</el-tag>
            </p>
            <p class="text-xs text-ink-500 truncate">{{ s.baseUrl }}</p>
          </div>
          <div class="ml-auto flex gap-2">
            <el-button size="small" :loading="verifying === s.id" @click="verify(s)">
              验证
            </el-button>
            <el-button size="small" @click="openEdit(s)">编辑</el-button>
            <el-button size="small" type="danger" @click="del(s)">删除</el-button>
          </div>
        </div>
      </div>
      <p v-else class="text-sm text-ink-500 text-center py-6">
        还没有推送服务器，新增一个吧
      </p>
    </div>

    <!-- 修改密码 -->
    <div class="card p-6">
      <h3 class="flex items-center gap-2 font-semibold text-ink-900 mb-4">
        <Key class="w-4 h-4 text-brand-600" /> 账户安全
      </h3>
      <el-button @click="pwVisible = true">
        <Lock class="w-4 h-4" /> 修改密码
      </el-button>
    </div>

    <!-- 推送与模式 -->
    <div class="card p-6">
      <h3 class="flex items-center gap-2 font-semibold text-ink-900 mb-4">
        <Shield class="w-4 h-4 text-brand-600" /> 推送与模式
      </h3>
      <div class="flex items-center justify-between py-2">
        <div>
          <p class="text-sm font-medium">拒绝推送模式</p>
          <p class="text-xs text-ink-500">开启后，他人无法向你推送</p>
        </div>
        <el-switch
          :model-value="!!user?.rejectPush"
          @change="toggleReject"
          active-text="拒绝"
          inactive-text="允许"
        />
      </div>
      <el-divider />
      <div class="flex items-center justify-between py-2">
        <div>
          <p class="text-sm font-medium text-amber-600">紧急安全模式</p>
          <p class="text-xs text-ink-500">开启后账户锁定，仅管理员可解冻</p>
        </div>
        <el-button type="warning" @click="toggleEmergency">
          {{ user?.status === 2 ? '解除（联系管理员）' : '进入紧急安全模式' }}
        </el-button>
      </div>
    </div>

    <!-- 服务器弹窗 -->
    <el-dialog v-model="srvVisible" :title="editing ? '编辑服务器' : '新增服务器'" width="460px">
      <el-form :model="srvForm" label-width="80px">
        <el-form-item label="名称">
          <el-input v-model="srvForm.name" placeholder="服务器名称" />
        </el-form-item>
        <el-form-item label="根地址">
          <el-input v-model="srvForm.baseUrl" placeholder="https://api.day.app" />
        </el-form-item>
        <el-form-item label="Key">
          <el-input
            v-model="srvForm.pushKey"
            :placeholder="editing ? '留空则不修改' : '设备 Key'"
            show-password
          />
        </el-form-item>
        <el-form-item label="默认">
          <el-switch v-model="srvForm.isDefault" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="srvVisible = false">取消</el-button>
        <el-button type="primary" :loading="saving" @click="saveServer">保存</el-button>
      </template>
    </el-dialog>

    <!-- 改密弹窗 -->
    <el-dialog v-model="pwVisible" title="修改密码" width="460px">
      <el-form :model="pwForm" label-width="80px">
        <el-form-item label="原密码">
          <el-input v-model="pwForm.oldPassword" type="password" show-password />
        </el-form-item>
        <el-form-item label="新密码">
          <el-input v-model="pwForm.newPassword" type="password" show-password />
        </el-form-item>
        <el-form-item label="确认">
          <el-input v-model="pwForm.confirmPassword" type="password" show-password />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="pwVisible = false">取消</el-button>
        <el-button type="primary" :loading="saving" @click="savePw">确定</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { onMounted, reactive, ref } from 'vue'
import { useRouter } from 'vue-router'
import { Server, Plus, Key, Lock, Shield } from 'lucide-vue-next'
import { ElMessage, ElMessageBox } from 'element-plus'
import { userApi } from '@/api/user'
import { useAuthStore } from '@/stores/auth'

const auth = useAuthStore()
const router = useRouter()
const user = ref<any>(auth.user)
const servers = ref<any[]>([])

const srvVisible = ref(false)
const editing = ref(false)
const saving = ref(false)
const verifying = ref<number>(-1)
const srvForm = reactive({ id: 0, name: '', baseUrl: '', pushKey: '', isDefault: false })

const pwVisible = ref(false)
const pwForm = reactive({ oldPassword: '', newPassword: '', confirmPassword: '' })

async function loadServers() {
  servers.value = await userApi.listServers()
}

function openAdd() {
  editing.value = false
  Object.assign(srvForm, { id: 0, name: '', baseUrl: '', pushKey: '', isDefault: false })
  srvVisible.value = true
}
function openEdit(s: any) {
  editing.value = true
  Object.assign(srvForm, {
    id: s.id,
    name: s.name,
    baseUrl: s.baseUrl,
    pushKey: '',
    isDefault: !!s.isDefault,
  })
  srvVisible.value = true
}
async function saveServer() {
  saving.value = true
  try {
    const payload: any = {
      name: srvForm.name,
      baseUrl: srvForm.baseUrl,
      isDefault: srvForm.isDefault,
    }
    if (srvForm.pushKey) payload.pushKey = srvForm.pushKey
    const res: any = editing.value
      ? await userApi.updateServer(srvForm.id, payload)
      : await userApi.createServer(payload)
    if (res?.verify) ElMessage.info(res.verify.message)
    else ElMessage.success('已保存')
    srvVisible.value = false
    await loadServers()
  } catch {
    // 拦截器已提示
  } finally {
    saving.value = false
  }
}

async function verify(s: any) {
  verifying.value = s.id
  try {
    const res: any = await userApi.verifyServer(s.id)
    ElMessage.info(res?.verify?.message || (res?.verified ? '服务器可用' : '验证未通过'))
    await loadServers()
  } catch {
    // 拦截器已提示
  } finally {
    verifying.value = -1
  }
}
async function del(s: any) {
  await ElMessageBox.confirm('确定删除该服务器？', '提示', { type: 'warning' })
  await userApi.deleteServer(s.id)
  ElMessage.success('已删除')
  await loadServers()
}
async function savePw() {
  if (pwForm.newPassword !== pwForm.confirmPassword) {
    ElMessage.error('两次密码不一致')
    return
  }
  saving.value = true
  try {
    await userApi.changePassword(pwForm)
    ElMessage.success('密码已修改，正在退出登录')
    auth.logout()
    setTimeout(() => router.push('/login'), 800)
  } catch {
    // 拦截器已提示
  } finally {
    saving.value = false
  }
}
async function toggleReject(val: boolean) {
  await ElMessageBox.confirm(
    val ? '开启后将拒绝所有推送请求？' : '关闭后允许他人推送？',
    '确认操作',
    { type: 'warning' },
  )
  await userApi.setReject(val)
  ElMessage.success('已更新')
  await auth.fetchProfile()
  user.value = auth.user
}
async function toggleEmergency() {
  await ElMessageBox.confirm(
    '紧急安全模式会锁定账户，仅管理员可解冻，确定开启？',
    '高危操作',
    { type: 'warning' },
  )
  await userApi.setEmergency(true)
  ElMessage.success('已开启紧急安全模式，正在退出登录')
  // 进入紧急安全模式后强制退出登录
  auth.logout()
  setTimeout(() => router.push('/login?emergency=1'), 600)
}

onMounted(async () => {
  user.value = await auth.fetchProfile()
  await loadServers()
})
</script>
