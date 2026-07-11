<template>
  <div>
    <div v-if="stats" class="grid grid-cols-2 md:grid-cols-4 gap-4">
      <div
        v-for="c in cards"
        :key="c.label"
        class="card p-5 flex items-center gap-4 animate-fade-in"
      >
        <div :class="`w-12 h-12 rounded-2xl flex items-center justify-center ${c.cls}`">
          <component :is="c.icon" class="w-6 h-6" />
        </div>
        <div>
          <p class="text-3xl font-semibold text-ink-900">{{ c.value }}</p>
          <p class="text-sm text-ink-500">{{ c.label }}</p>
        </div>
      </div>
    </div>
    <div class="card p-6 mt-6">
      <h3 class="font-semibold text-ink-900 mb-3">快捷入口</h3>
      <div class="flex flex-wrap gap-3">
        <el-button @click="go('/admin/users')">用户管理</el-button>
        <el-button @click="go('/admin/groups')">用户组</el-button>
        <el-button @click="go('/admin/messages')">消息管理</el-button>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import {
  Users,
  UserCheck,
  Send,
  ShieldAlert,
  Clock,
} from 'lucide-vue-next'
import { adminApi } from '@/api/admin'

const router = useRouter()
const stats = ref<any>(null)

const cards = computed(() => {
  if (!stats.value) return []
  const s = stats.value
  return [
    { label: '总用户数', value: s.totalUsers, icon: Users, cls: 'bg-brand-100 text-brand-700' },
    { label: '待审核', value: s.pendingReviews, icon: UserCheck, cls: 'bg-amber-100 text-amber-600' },
    { label: '今日推送', value: s.todayPushes, icon: Clock, cls: 'bg-emerald-100 text-emerald-600' },
    { label: '累计推送', value: s.totalPushes, icon: Send, cls: 'bg-violet-100 text-violet-600' },
    { label: '生效封禁', value: s.activeBans, icon: ShieldAlert, cls: 'bg-rose-100 text-rose-600' },
  ]
})

function go(p: string) {
  router.push(p)
}

onMounted(async () => {
  try {
    stats.value = await adminApi.dashboard()
  } catch {
    // ignore
  }
})
</script>
