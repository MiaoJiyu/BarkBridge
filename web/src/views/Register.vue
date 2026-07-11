<template>
  <div
    class="min-h-screen flex items-center justify-center bg-gradient-to-br from-brand-50 via-white to-surface-deep p-4"
  >
    <div class="card w-full max-w-md p-8 animate-fade-in">
      <div class="flex items-center gap-2 mb-6 justify-center">
        <img src="/favicon.svg" class="w-10 h-10" alt="logo" />
        <h1 class="text-xl font-semibold text-brand-700">BarkBridge</h1>
      </div>
      <h2 class="text-2xl font-semibold mb-1">创建账号</h2>
      <p class="text-sm text-ink-500 mb-6">注册后需等待管理员审核</p>

      <el-form :model="form" label-position="top" @submit.prevent="submit">
        <el-form-item label="用户名">
          <el-input v-model="form.username" placeholder="登录用户名" :prefix-icon="User" size="large" />
        </el-form-item>
        <el-form-item label="昵称">
          <el-input v-model="form.nickname" placeholder="展示昵称" :prefix-icon="BadgeCheck" size="large" />
        </el-form-item>
        <el-form-item label="密码">
          <el-input v-model="form.password" type="password" show-password placeholder="至少 6 位" :prefix-icon="Lock" size="large" />
        </el-form-item>
        <el-form-item label="确认密码">
          <el-input v-model="form.confirmPassword" type="password" show-password placeholder="再次输入密码" :prefix-icon="Lock" size="large" @keyup.enter="submit" />
        </el-form-item>
        <el-button
          type="primary"
          class="w-full !rounded-xl !h-11 !text-base !font-medium"
          :loading="loading"
          @click="submit"
        >
          注册
        </el-button>
      </el-form>

      <p class="text-sm text-ink-500 mt-5 text-center">
        已有账号？
        <router-link to="/login" class="text-brand-600 font-medium">
          返回登录
        </router-link>
      </p>
    </div>
  </div>
</template>

<script setup lang="ts">
import { reactive, ref } from 'vue'
import { useRouter } from 'vue-router'
import { User, Lock, BadgeCheck } from 'lucide-vue-next'
import { ElMessage } from 'element-plus'
import { authApi } from '@/api/auth'

const router = useRouter()
const form = reactive({
  username: '',
  nickname: '',
  password: '',
  confirmPassword: '',
})
const loading = ref(false)

async function submit() {
  if (!form.username || !form.nickname || !form.password) {
    ElMessage.warning('请填写完整信息')
    return
  }
  if (form.password !== form.confirmPassword) {
    ElMessage.error('两次密码不一致')
    return
  }
  loading.value = true
  try {
    await authApi.register(form)
    ElMessage.success('注册成功，等待管理员审核')
    router.push('/login')
  } catch (e) {
    // 错误已由拦截器提示
  } finally {
    loading.value = false
  }
}
</script>
