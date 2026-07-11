<template>
  <div
    class="min-h-screen flex items-center justify-center bg-gradient-to-br from-brand-50 via-white to-surface-deep p-4"
  >
    <div class="card w-full max-w-md p-8 animate-fade-in">
      <div class="flex items-center gap-2 mb-6 justify-center">
        <img src="/favicon.svg" class="w-10 h-10" alt="logo" />
        <h1 class="text-xl font-semibold text-brand-700">BarkBridge</h1>
      </div>
      <h2 class="text-2xl font-semibold mb-1">欢迎回来</h2>
      <p class="text-sm text-ink-500 mb-6">登录以管理你的 Bark 推送</p>

      <el-form :model="form" label-position="top" @submit.prevent="submit">
        <el-form-item label="用户名">
          <el-input
            v-model="form.username"
            placeholder="请输入用户名"
            :prefix-icon="User"
            size="large"
          />
        </el-form-item>
        <el-form-item label="密码">
          <el-input
            v-model="form.password"
            type="password"
            show-password
            placeholder="请输入密码"
            :prefix-icon="Lock"
            size="large"
            @keyup.enter="submit"
          />
        </el-form-item>
        <el-button
          type="primary"
          class="w-full !rounded-xl !h-11 !text-base !font-medium"
          :loading="loading"
          @click="submit"
        >
          登录
        </el-button>
      </el-form>

      <p class="text-sm text-ink-500 mt-5 text-center">
        还没有账号？
        <router-link to="/register" class="text-brand-600 font-medium">
          立即注册
        </router-link>
      </p>
    </div>
  </div>
</template>

<script setup lang="ts">
import { reactive, ref, onMounted } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { User, Lock } from 'lucide-vue-next'
import { ElMessage } from 'element-plus'
import { useAuthStore } from '@/stores/auth'

const auth = useAuthStore()
const router = useRouter()
const route = useRoute()

const form = reactive({ username: '', password: '' })
const loading = ref(false)

onMounted(() => {
  if (route.query.pending) {
    ElMessage.warning('账号正在审核中，请等待管理员通过')
  } else if (route.query.banned) {
    ElMessage.error('该账号已被封禁，请联系管理员')
  } else if (route.query.emergency) {
    ElMessage.warning('账号处于紧急安全模式，已被强制退出，请联系管理员')
  }
})

async function submit() {
  if (!form.username || !form.password) {
    ElMessage.warning('请输入用户名和密码')
    return
  }
  loading.value = true
  try {
    const user = await auth.login(form.username, form.password)
    ElMessage.success('登录成功')
    router.push(user?.roles?.includes('admin') ? '/admin/dashboard' : '/push')
  } catch (e) {
    // 错误已由拦截器提示
  } finally {
    loading.value = false
  }
}
</script>
