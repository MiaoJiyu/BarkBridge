import { createRouter, createWebHistory } from 'vue-router'
import type { RouteRecordRaw } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import DefaultLayout from '@/layouts/DefaultLayout.vue'
import AdminLayout from '@/layouts/AdminLayout.vue'

const routes: RouteRecordRaw[] = [
  {
    path: '/login',
    name: 'login',
    component: () => import('@/views/Login.vue'),
    meta: { title: '登录' },
  },
  {
    path: '/register',
    name: 'register',
    component: () => import('@/views/Register.vue'),
    meta: { title: '注册' },
  },
  {
    path: '/',
    component: DefaultLayout,
    meta: { auth: true },
    children: [
      { path: '', redirect: '/push' },
      {
        path: 'push',
        name: 'push',
        component: () => import('@/views/MainPush.vue'),
        meta: { title: '推送', perm: 'page:push' },
      },
      {
        path: 'profile',
        name: 'profile',
        component: () => import('@/views/Profile.vue'),
        meta: { title: '个人设置', perm: 'page:profile' },
      },
      {
        path: 'friends',
        name: 'friends',
        component: () => import('@/views/Friends.vue'),
        meta: { title: '好友管理', perm: 'page:friends' },
      },
      {
        path: 'history',
        name: 'history',
        component: () => import('@/views/History.vue'),
        meta: { title: '消息历史', perm: 'page:history' },
      },
    ],
  },
  {
    path: '/admin',
    component: AdminLayout,
    meta: { auth: true, admin: true },
    children: [
      { path: '', redirect: '/admin/dashboard' },
      {
        path: 'dashboard',
        name: 'admin-dashboard',
        component: () => import('@/views/admin/Dashboard.vue'),
        meta: { title: '仪表盘', perm: 'page:admin:dashboard' },
      },
      {
        path: 'users',
        name: 'admin-users',
        component: () => import('@/views/admin/Users.vue'),
        meta: { title: '用户管理', perm: 'page:admin:users' },
      },
      {
        path: 'groups',
        name: 'admin-groups',
        component: () => import('@/views/admin/Groups.vue'),
        meta: { title: '用户组', perm: 'page:admin:groups' },
      },
      {
        path: 'messages',
        name: 'admin-messages',
        component: () => import('@/views/admin/Messages.vue'),
        meta: { title: '消息管理', perm: 'page:admin:messages' },
      },
      {
        path: 'logs',
        name: 'admin-logs',
        component: () => import('@/views/admin/Logs.vue'),
        meta: { title: '日志', perm: 'page:admin:logs' },
      },
    ],
  },
  { path: '/:pathMatch(.*)*', redirect: '/push' },
]

const router = createRouter({
  history: createWebHistory(),
  routes,
})

router.beforeEach(async (to) => {
  const auth = useAuthStore()
  if (to.meta.auth) {
    if (!auth.token) return '/login'
    if (!auth.user) {
      try {
        await auth.fetchProfile()
      } catch {
        return '/login'
      }
    }
    if (to.meta.admin && !auth.isAdmin) return '/push'
    if (to.meta.perm && !auth.pageAllowed(to.meta.perm as string)) {
      return auth.isAdmin ? '/admin/dashboard' : '/profile'
    }
  }
  if ((to.name === 'login' || to.name === 'register') && auth.token) {
    return auth.isAdmin ? '/admin/dashboard' : '/push'
  }
  return true
})

export default router
