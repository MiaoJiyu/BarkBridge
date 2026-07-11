<template>
  <div class="min-h-screen bg-surface-soft text-ink-900">
    <header
      class="fixed top-0 inset-x-0 h-16 bg-white/90 backdrop-blur border-b border-slate-100 z-30 flex items-center px-6"
    >
      <div class="flex items-center gap-2 font-semibold text-lg text-brand-700">
        <img src="/favicon.svg" class="w-8 h-8" alt="logo" />
        BarkBridge
      </div>

      <nav class="ml-10 hidden md:flex gap-1">
        <router-link
          v-for="m in menus"
          :key="m.to"
          :to="m.to"
          class="px-4 py-2 rounded-lg text-sm font-medium text-ink-600 hover:bg-slate-50 transition"
          active-class="!bg-brand-50 !text-brand-700"
        >
          {{ m.label }}
        </router-link>
      </nav>

      <div class="ml-auto flex items-center gap-3">
        <el-dropdown trigger="click" @command="onCommand">
          <span class="cursor-pointer flex items-center gap-2 text-sm text-ink-600">
            <User class="w-4 h-4" />
            {{ auth.user?.nickname || auth.user?.username }}
          </span>
          <template #dropdown>
            <el-dropdown-menu>
              <el-dropdown-item command="profile">个人设置</el-dropdown-item>
              <el-dropdown-item v-if="auth.isAdmin" command="admin">
                后台管理
              </el-dropdown-item>
              <el-dropdown-item command="logout" divided>
                退出登录
              </el-dropdown-item>
            </el-dropdown-menu>
          </template>
        </el-dropdown>
      </div>
    </header>

    <main class="pt-20 px-6 py-6 max-w-6xl mx-auto animate-fade-in">
      <router-view />
    </main>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useRouter } from 'vue-router'
import { User } from 'lucide-vue-next'
import { useAuthStore } from '@/stores/auth'

const auth = useAuthStore()
const router = useRouter()

const menus = computed(() => {
  const list = [
    { to: '/push', label: '推送' },
    { to: '/friends', label: '好友' },
    { to: '/history', label: '历史' },
    { to: '/profile', label: '设置' },
  ]
  return list
})

function onCommand(cmd: string) {
  if (cmd === 'logout') {
    auth.logout()
    router.push('/login')
  } else if (cmd === 'profile') {
    router.push('/profile')
  } else if (cmd === 'admin') {
    router.push('/admin/dashboard')
  }
}
</script>
