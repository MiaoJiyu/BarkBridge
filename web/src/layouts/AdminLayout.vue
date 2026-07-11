<template>
  <div class="min-h-screen bg-surface-soft text-ink-900 flex">
    <aside
      class="fixed left-0 top-0 bottom-0 w-60 bg-white border-r border-slate-100 z-30 flex flex-col"
    >
      <div class="h-16 flex items-center gap-2 px-5 border-b border-slate-100">
        <img src="/favicon.svg" class="w-8 h-8" alt="logo" />
        <span class="font-semibold text-lg text-brand-700">BarkBridge</span>
      </div>
      <el-menu :default-active="active" class="flex-1 border-0" @select="onSelect">
        <el-menu-item index="/admin/dashboard">
          <LayoutDashboard class="w-4 h-4 mr-2" /> 仪表盘
        </el-menu-item>
        <el-menu-item index="/admin/users">
          <Users class="w-4 h-4 mr-2" /> 用户管理
        </el-menu-item>
        <el-menu-item index="/admin/groups">
          <Layers class="w-4 h-4 mr-2" /> 用户组
        </el-menu-item>
        <el-menu-item index="/admin/messages">
          <MessageSquare class="w-4 h-4 mr-2" /> 消息管理
        </el-menu-item>
        <el-menu-item
          v-if="auth.pageAllowed('page:admin:logs')"
          index="/admin/logs"
        >
          <ScrollText class="w-4 h-4 mr-2" /> 访问日志
        </el-menu-item>
        <el-menu-item index="/push">
          <ArrowLeft class="w-4 h-4 mr-2" /> 返回前台
        </el-menu-item>
      </el-menu>
    </aside>

    <div class="flex-1 ml-60">
      <header
        class="h-16 bg-white/90 backdrop-blur border-b border-slate-100 flex items-center px-6 sticky top-0 z-20"
      >
        <h1 class="text-base font-semibold">{{ title }}</h1>
        <div class="ml-auto flex items-center gap-3 text-sm text-ink-600">
          <span class="flex items-center gap-2">
            <User class="w-4 h-4" /> {{ auth.user?.nickname }}
          </span>
          <el-button text @click="logout">退出</el-button>
        </div>
      </header>
      <main class="p-6 animate-fade-in">
        <router-view />
      </main>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import {
  LayoutDashboard,
  Users,
  Layers,
  MessageSquare,
  ScrollText,
  ArrowLeft,
  User,
} from 'lucide-vue-next'
import { useAuthStore } from '@/stores/auth'

const route = useRoute()
const router = useRouter()
const auth = useAuthStore()

const active = computed(() => '/' + (route.path.split('/')[1] || '') + '/' + (route.path.split('/')[2] || ''))
const title = computed(() => (route.meta.title as string) || '后台管理')

function onSelect(index: string) {
  router.push(index)
}
function logout() {
  auth.logout()
  router.push('/login')
}
</script>
