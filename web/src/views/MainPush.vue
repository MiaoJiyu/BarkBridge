<template>
  <div class="grid grid-cols-1 lg:grid-cols-12 gap-6">
    <!-- 好友列表 -->
    <section class="lg:col-span-4">
      <div class="card p-5">
        <h3 class="flex items-center gap-2 font-semibold text-ink-900 mb-4">
          <Users class="w-4 h-4 text-brand-600" /> 选择好友
        </h3>
        <div class="space-y-2 max-h-[60vh] overflow-auto pr-1">
          <button
            v-for="f in friends"
            :key="f.id"
            :disabled="f.status === 2"
            @click="selectFriend(f)"
            class="w-full text-left rounded-xl border p-3 flex items-center gap-3 transition"
            :class="selected?.id === f.id
              ? 'border-brand-500 bg-brand-50'
              : 'border-slate-100 hover:bg-slate-50'"
          >
            <div
              class="w-9 h-9 rounded-full bg-brand-100 text-brand-700 flex items-center justify-center font-medium"
            >
              {{ (f.remark || f.nickname).slice(0, 1) }}
            </div>
            <div class="min-w-0">
              <p class="text-sm font-medium truncate">
                {{ f.remark || f.nickname }}
              </p>
              <p class="text-xs text-ink-500 truncate">@{{ f.username }}</p>
            </div>
            <span
              v-if="f.status === 2"
              class="ml-auto text-xs text-amber-500 whitespace-nowrap"
            >安全模式</span>
          </button>
          <p v-if="!friends.length" class="text-sm text-ink-500 text-center py-6">
            暂无好友，先去添加吧
          </p>
        </div>
      </div>
    </section>

    <!-- 推送表单 -->
    <section class="lg:col-span-8">
      <div v-if="success" class="card p-10 text-center animate-fade-in">
        <div class="w-16 h-16 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto mb-4">
          <Check class="w-8 h-8" />
        </div>
        <h3 class="text-xl font-semibold text-ink-900">推送成功</h3>
        <p class="text-sm text-ink-500 mt-1">
          {{ countdown }} 秒后自动返回
        </p>
      </div>

      <div v-else class="card p-6">
        <h3 class="flex items-center gap-2 font-semibold text-ink-900 mb-5">
          <Send class="w-4 h-4 text-brand-600" /> 发送推送
        </h3>

        <el-form label-position="top">
          <el-form-item label="标题（可选）">
            <el-input v-model="title" placeholder="通知标题" size="large" />
          </el-form-item>
          <el-form-item label="副标题（可选）">
            <el-input v-model="subtitle" placeholder="副标题" size="large" />
          </el-form-item>
          <el-form-item label="正文格式">
            <el-radio-group v-model="contentType">
              <el-radio-button value="txt">文本</el-radio-button>
              <el-radio-button value="markdown">Markdown</el-radio-button>
            </el-radio-group>
          </el-form-item>
          <el-form-item label="正文内容">
            <el-input
              v-model="body"
              type="textarea"
              :rows="contentType === 'markdown' ? 6 : 4"
              :placeholder="contentType === 'markdown' ? '支持 Markdown' : '推送正文'"
            />
          </el-form-item>

          <el-divider>推送服务器（好友配置）</el-divider>
          <el-select
            v-model="serverId"
            placeholder="选择好友的推送服务器"
            size="large"
            class="w-full"
            :disabled="!selected"
          >
            <el-option
              v-for="s in servers"
              :key="s.id"
              :label="s.name + (s.isDefault ? '（默认）' : '')"
              :value="s.id"
            />
          </el-select>
          <p v-if="selected && !servers.length" class="text-xs text-ink-500 mt-2">
            该好友尚未配置推送服务器
          </p>

          <el-collapse class="mt-4" v-model="advancedOpen">
            <el-collapse-item title="高级参数（可选）" name="adv">
              <div class="grid grid-cols-2 gap-3">
                <el-form-item label="级别">
                  <el-select v-model="adv.level" placeholder="默认" clearable>
                    <el-option label="active" value="active" />
                    <el-option label="timeSensitive" value="timeSensitive" />
                    <el-option label="passive" value="passive" />
                    <el-option label="critical" value="critical" />
                  </el-select>
                </el-form-item>
                <el-form-item label="中断级别">
                  <el-select v-model="adv.interruptionLevel" placeholder="默认" clearable>
                    <el-option label="active" value="active" />
                    <el-option label="timeSensitive" value="timeSensitive" />
                    <el-option label="passive" value="passive" />
                    <el-option label="critical" value="critical" />
                  </el-select>
                </el-form-item>
                <el-form-item label="角标数字">
                  <el-input v-model="adv.badge" placeholder="如 1" />
                </el-form-item>
                <el-form-item label="声音">
                  <el-input v-model="adv.sound" placeholder="如 minuet" clearable />
                </el-form-item>
                <el-form-item label="图标">
                  <el-input v-model="adv.icon" placeholder="SF Symbols" clearable />
                </el-form-item>
                <el-form-item label="分组">
                  <el-input v-model="adv.group" placeholder="分组名" clearable />
                </el-form-item>
                <el-form-item label="跳转链接">
                  <el-input v-model="adv.url" placeholder="https://" clearable />
                </el-form-item>
                <el-form-item label="加密文本">
                  <el-input v-model="adv.ciphertext" placeholder="密文（配合 key）" clearable />
                </el-form-item>
                <el-form-item label="图片">
                  <el-input v-model="adv.image" placeholder="图片 URL" clearable />
                </el-form-item>
                <el-form-item label="视频">
                  <el-input v-model="adv.video" placeholder="视频 URL" clearable />
                </el-form-item>
                <el-form-item label="呼叫">
                  <el-input v-model="adv.call" placeholder="呼叫内容" clearable />
                </el-form-item>
                <el-form-item label="复制内容">
                  <el-input v-model="adv.copy" placeholder="点击复制的文本" clearable />
                </el-form-item>
                <el-form-item label="分类">
                  <el-input v-model="adv.category" placeholder="category" clearable />
                </el-form-item>
                <el-form-item label="语言">
                  <el-input v-model="adv.language" placeholder="如 zh-Hans" clearable />
                </el-form-item>
              </div>
              <div class="flex flex-wrap gap-4">
                <el-checkbox v-model="adv.isArchive">归档</el-checkbox>
                <el-checkbox v-model="adv.automaticallyCopy">自动复制</el-checkbox>
                <el-checkbox v-model="adv.mutableContent">可变内容</el-checkbox>
              </div>
            </el-collapse-item>
          </el-collapse>

          <el-button
            type="primary"
            size="large"
            class="w-full !mt-6 !rounded-xl !h-11 !text-base"
            :disabled="!canSend"
            :loading="sending"
            @click="send"
          >
            发送推送
          </el-button>
        </el-form>
      </div>
    </section>
  </div>
</template>

<script setup lang="ts">
import { onUnmounted, reactive, ref, computed } from 'vue'
import { useRouter } from 'vue-router'
import { Users, Send, Check } from 'lucide-vue-next'
import { ElMessage } from 'element-plus'
import { friendsApi } from '@/api/friends'
import { pushApi } from '@/api/push'
import { useAuthStore } from '@/stores/auth'

const router = useRouter()
const auth = useAuthStore()

const friends = ref<any[]>([])
const selected = ref<any>(null)
const servers = ref<any[]>([])
const serverId = ref<number | null>(null)
const title = ref('')
const subtitle = ref('')
const contentType = ref<'txt' | 'markdown'>('txt')
const body = ref('')
const advancedOpen = ref<string[]>([])
const adv = reactive({
  level: '',
  interruptionLevel: '',
  badge: '',
  sound: '',
  icon: '',
  group: '',
  url: '',
  ciphertext: '',
  image: '',
  video: '',
  call: '',
  copy: '',
  category: '',
  language: '',
  isArchive: false,
  automaticallyCopy: false,
  mutableContent: false,
})
const sending = ref(false)
const success = ref(false)
const countdown = ref(10)
let timer: any = null

const canSend = computed(
  () => !!selected.value && !!serverId.value && !!body.value.trim(),
)

async function loadFriends() {
  try {
    friends.value = await friendsApi.list()
  } catch {
    friends.value = []
  }
}

async function selectFriend(f: any) {
  selected.value = f
  serverId.value = null
  servers.value = []
  try {
    servers.value = await friendsApi.servers(f.id)
  } catch {
    servers.value = []
  }
}

function buildAdvanced() {
  const a: any = {}
  if (adv.level) a.level = adv.level
  if (adv.interruptionLevel) a.interruptionLevel = adv.interruptionLevel
  if (adv.badge !== '') a.badge = Number(adv.badge)
  if (adv.sound) a.sound = adv.sound
  if (adv.icon) a.icon = adv.icon
  if (adv.group) a.group = adv.group
  if (adv.url) a.url = adv.url
  if (adv.ciphertext) a.ciphertext = adv.ciphertext
  if (adv.image) a.image = adv.image
  if (adv.video) a.video = adv.video
  if (adv.call) a.call = adv.call
  if (adv.copy) a.copy = adv.copy
  if (adv.category) a.category = adv.category
  if (adv.language) a.language = adv.language
  if (adv.isArchive) a.isArchive = 1
  if (adv.automaticallyCopy) a.automaticallyCopy = 1
  if (adv.mutableContent) a.mutableContent = 1
  return a
}

async function send() {
  if (!canSend.value) return
  sending.value = true
  try {
    await pushApi.send({
      receiverId: selected.value.id,
      serverId: serverId.value,
      title: title.value,
      subtitle: subtitle.value,
      contentType: contentType.value,
      body: body.value,
      advanced: buildAdvanced(),
    })
    success.value = true
    countdown.value = 10
    timer = setInterval(() => {
      countdown.value -= 1
      if (countdown.value <= 0) {
        clearInterval(timer)
        resetForm()
        success.value = false
      }
    }, 1000)
  } catch (e: any) {
    console.error('[Push] 失败详情：', e)
    // 具体错误已由拦截器提示
  } finally {
    sending.value = false
  }
}

function resetForm() {
  title.value = ''
  subtitle.value = ''
  body.value = ''
  serverId.value = null
  contentType.value = 'txt'
}

onUnmounted(() => timer && clearInterval(timer))

loadFriends()
</script>
