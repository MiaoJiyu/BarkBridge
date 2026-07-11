<template>
  <div
    class="min-h-screen flex items-center justify-center bg-gradient-to-br from-brand-50 via-white to-surface-deep p-4"
  >
    <div class="card w-full max-w-md p-8 text-center animate-fade-in">
      <div class="flex justify-center mb-4">
        <ShieldAlert class="w-16 h-16 text-red-500" />
      </div>
      <h1 class="text-3xl font-bold text-ink-900 mb-2">403</h1>
      <h2 class="text-xl font-semibold text-ink-800 mb-2">禁止访问</h2>
      <p class="text-sm text-ink-500 mb-6">
        你没有权限访问该页面，请联系管理员或返回可用页面。
      </p>
      <div class="flex gap-3 justify-center">
        <el-button type="primary" class="!rounded-xl" @click="goHome">
          返回首页
        </el-button>
        <el-button class="!rounded-xl" @click="onLogout">退出登录</el-button>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { useRouter } from 'vue-router'
import { ShieldAlert } from 'lucide-vue-next'
import { useAuthStore } from '@/stores/auth'

const auth = useAuthStore()
const router = useRouter()

function goHome() {
  router.push(auth.isAdmin ? '/admin/dashboard' : '/push')
}

function onLogout() {
  auth.logout()
  router.push('/login')
}
</script>
