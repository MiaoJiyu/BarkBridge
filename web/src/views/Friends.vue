<template>
  <div class="space-y-6">
    <!-- 添加好友 -->
    <div class="card p-6">
      <h3 class="flex items-center gap-2 font-semibold text-ink-900 mb-4">
        <UserPlus class="w-4 h-4 text-brand-600" /> 添加好友
      </h3>
      <div class="flex gap-2">
        <el-input
          v-model="keyword"
          placeholder="输入用户名搜索"
          size="large"
          :prefix-icon="Search"
          @keyup.enter="doSearch"
        />
        <el-button type="primary" size="large" @click="doSearch">搜索</el-button>
      </div>
      <div v-if="searchResult" class="mt-4 flex items-center gap-3 rounded-xl border border-slate-100 p-3">
        <div class="w-9 h-9 rounded-full bg-brand-100 text-brand-700 flex items-center justify-center font-medium">
          {{ (searchResult.nickname || searchResult.username).slice(0, 1) }}
        </div>
        <div class="min-w-0">
          <p class="text-sm font-medium">{{ searchResult.nickname }}</p>
          <p class="text-xs text-ink-500">@{{ searchResult.username }}</p>
        </div>
        <el-button class="ml-auto" type="primary" @click="openRequest(searchResult)">
          申请
        </el-button>
      </div>
      <p v-if="searchDone && !searchResult" class="text-sm text-ink-500 mt-4">
        未找到用户
      </p>
    </div>

    <!-- 收到的申请 -->
    <div class="card p-6">
      <h3 class="flex items-center gap-2 font-semibold text-ink-900 mb-4">
        <Inbox class="w-4 h-4 text-brand-600" /> 收到的申请
        <span class="text-xs text-ink-500">({{ requests.length }})</span>
      </h3>
      <div v-if="requests.length" class="space-y-2">
        <div
          v-for="r in requests"
          :key="r.id"
          class="flex items-center gap-3 rounded-xl border border-slate-100 p-3"
        >
          <div class="min-w-0">
            <p class="text-sm font-medium">
              {{ r.fromUser?.nickname || r.fromUser?.username || '用户' }}
            </p>
            <p v-if="r.message" class="text-xs text-ink-500 truncate">{{ r.message }}</p>
          </div>
          <div class="ml-auto flex gap-2">
            <el-button size="small" type="success" @click="accept(r)">通过</el-button>
            <el-button size="small" type="danger" @click="reject(r)">拒绝</el-button>
          </div>
        </div>
      </div>
      <p v-else class="text-sm text-ink-500 text-center py-6">暂无待处理申请</p>
    </div>

    <!-- 好友列表 -->
    <div class="card p-6">
      <h3 class="flex items-center gap-2 font-semibold text-ink-900 mb-4">
        <Users class="w-4 h-4 text-brand-600" /> 我的好友
        <span class="text-xs text-ink-500">({{ friends.length }})</span>
      </h3>
      <div v-if="friends.length" class="space-y-2">
        <div
          v-for="f in friends"
          :key="f.id"
          class="flex items-center gap-3 rounded-xl border border-slate-100 p-3"
        >
          <div class="min-w-0">
            <p class="text-sm font-medium">{{ f.remark || f.nickname }}</p>
            <p class="text-xs text-ink-500 truncate">@{{ f.username }}</p>
          </div>
          <div class="ml-auto flex gap-2">
            <el-button size="small" @click="openRemark(f)">备注</el-button>
            <el-button size="small" type="danger" @click="remove(f)">删除</el-button>
          </div>
        </div>
      </div>
      <p v-else class="text-sm text-ink-500 text-center py-6">还没有好友</p>
    </div>

    <!-- 申请弹窗 -->
    <el-dialog v-model="reqVisible" title="发送好友申请" width="440px">
      <el-form label-position="top">
        <el-form-item label="验证信息">
          <el-input v-model="reqForm.message" type="textarea" :rows="3" placeholder="打个招呼吧" />
        </el-form-item>
        <el-form-item>
          <el-checkbox v-model="reqForm.notifyOnAccept">通过后通知我</el-checkbox>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="reqVisible = false">取消</el-button>
        <el-button type="primary" :loading="sending" @click="send">发送</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { onMounted, reactive, ref } from 'vue'
import { UserPlus, Users, Inbox, Search } from 'lucide-vue-next'
import { ElMessage, ElMessageBox } from 'element-plus'
import { friendsApi } from '@/api/friends'

const keyword = ref('')
const searchResult = ref<any>(null)
const searchDone = ref(false)
const requests = ref<any[]>([])
const friends = ref<any[]>([])

const reqVisible = ref(false)
const sending = ref(false)
const target = ref<any>(null)
const reqForm = reactive({ message: '', notifyOnAccept: false })

async function doSearch() {
  if (!keyword.value) return
  searchDone.value = true
  try {
    const list = await friendsApi.search(keyword.value)
    searchResult.value = list && list.length ? list[0] : null
  } catch {
    searchResult.value = null
  }
}

function openRequest(u: any) {
  target.value = u
  reqForm.message = ''
  reqForm.notifyOnAccept = false
  reqVisible.value = true
}
async function send() {
  if (!target.value) return
  sending.value = true
  try {
    await friendsApi.request({
      username: target.value.username,
      message: reqForm.message,
      notifyOnAccept: reqForm.notifyOnAccept,
    })
    ElMessage.success('申请已发送')
    reqVisible.value = false
    searchResult.value = null
    keyword.value = ''
    searchDone.value = false
  } catch {
    // 拦截器已提示
  } finally {
    sending.value = false
  }
}

async function accept(r: any) {
  await friendsApi.accept(r.id)
  ElMessage.success('已通过')
  load()
}
async function reject(r: any) {
  await friendsApi.reject(r.id)
  ElMessage.success('已拒绝')
  load()
}
async function openRemark(f: any) {
  const { value } = await ElMessageBox.prompt('修改备注', '备注', {
    inputValue: f.remark || '',
  })
  await friendsApi.remark(f.id, value)
  ElMessage.success('已更新')
  load()
}
async function remove(f: any) {
  await ElMessageBox.confirm('确定删除该好友？', '提示', { type: 'warning' })
  await friendsApi.remove(f.id)
  ElMessage.success('已删除')
  load()
}

async function load() {
  try {
    friends.value = await friendsApi.list()
    requests.value = await friendsApi.requests()
  } catch {
    // ignore
  }
}

onMounted(load)
</script>
