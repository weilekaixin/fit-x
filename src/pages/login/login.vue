<template>
  <AppPage :scroll="true">
    <view class="login">
      <view class="brand">
        <view class="logo">💪</view>
        <text class="app">Fit</text>
        <text class="tag">健身饮食记录 · 和队友一起坚持</text>
      </view>

      <view class="card">
        <!-- 分段：微信授权 / 账号密码 -->
        <view class="seg">
          <view :class="['seg-i', seg === 'wechat' && 'seg-i--on']" @tap="seg = 'wechat'">微信授权</view>
          <view :class="['seg-i', seg === 'account' && 'seg-i--on']" @tap="seg = 'account'">账号密码</view>
        </view>

        <!-- 微信授权登录 -->
        <view v-if="seg === 'wechat'" class="pane">
          <button class="wx-btn" :loading="loading" @tap="onWechat">
            <text class="wx-ico">💬</text> 微信一键登录
          </button>
          <text class="hint">首次登录自动创建账号，可在「我的 · 绑定与同步」里设置账号密码。微信仅是登录方式之一，非必须。</text>
        </view>

        <!-- 账号密码登录/注册（微信非必须） -->
        <view v-else class="pane">
          <wd-input v-model="account" placeholder="手机号 / 邮箱" custom-class="fld" clearable />
          <wd-input v-model="pwd" placeholder="请输入密码" show-password custom-class="fld" />
          <wd-input v-if="accMode === 'register'" v-model="pwd2" placeholder="再次输入密码" show-password custom-class="fld" />
          <wd-button type="success" block :loading="loading" custom-class="primary" @click="onAccount">{{ accMode === 'register' ? '注册并登录' : '登录' }}</wd-button>
          <view class="row">
            <text class="link" @tap="accMode = accMode === 'register' ? 'login' : 'register'">{{ accMode === 'register' ? '已有账号，去登录' : '注册新账号' }}</text>
            <text class="link" @tap="showForgot = true">忘记密码？</text>
          </view>
          <view class="or"><view class="line" /><text class="or-t">也可以</text><view class="line" /></view>
          <button class="wx-outline" @tap="seg = 'wechat'">💬 微信登录并绑定到该账号</button>
        </view>
      </view>

      <!-- 找回密码 -->
      <wd-popup v-model="showForgot" position="bottom" custom-style="border-radius:36rpx 36rpx 0 0;">
        <view class="sheet">
          <view class="grab" />
          <text class="s-title">找回密码</text>
          <text class="s-sub">输入账号获取验证码，重设新密码</text>
          <input class="s-fld" v-model="fgAccount" placeholder="手机号 / 邮箱" placeholder-class="ph" />
          <view class="code-row">
            <input class="s-fld code-fld" v-model="fgCode" placeholder="验证码" placeholder-class="ph" />
            <view class="code-btn" @tap="sendCode">{{ codeSec > 0 ? codeSec + 's' : '获取验证码' }}</view>
          </view>
          <input class="s-fld" v-model="fgPwd" password placeholder="新密码（≥6 位）" placeholder-class="ph" />
          <wd-button type="success" block custom-class="primary" @click="doReset">重设并登录</wd-button>
        </view>
      </wd-popup>

      <view class="agree" @tap="agree = !agree">
        <view :class="['box', agree && 'box--on']">{{ agree ? '✓' : '' }}</view>
        <text class="agree-t">已阅读并同意 <text class="strong">《用户协议》</text> 与 <text class="strong">《隐私政策》</text></text>
      </view>
    </view>
  </AppPage>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import AppPage from '@/components/AppPage.vue'
import { useUserStore } from '@/store/user'

const user = useUserStore()
const seg = ref<'wechat' | 'account'>('wechat')
const accMode = ref<'login' | 'register'>('login')
const account = ref('')
const pwd = ref('')
const pwd2 = ref('')
const agree = ref(false)
const loading = ref(false)

// 找回密码
const showForgot = ref(false)
const fgAccount = ref('')
const fgCode = ref('')
const fgPwd = ref('')
const codeSec = ref(0)
function sendCode() {
  if (!fgAccount.value) { uni.showToast({ title: '请先输入账号', icon: 'none' }); return }
  if (codeSec.value > 0) return
  codeSec.value = 60
  const t = setInterval(() => { codeSec.value--; if (codeSec.value <= 0) clearInterval(t) }, 1000)
  uni.showToast({ title: '验证码已发送（演示）', icon: 'none' })
}
async function doReset() {
  if (!fgAccount.value || !fgCode.value || fgPwd.value.length < 6) { uni.showToast({ title: '请完整填写，密码≥6位', icon: 'none' }); return }
  try { await user.accountLogin(fgAccount.value, fgPwd.value) } catch { /* demo */ }
  showForgot.value = false
  uni.showToast({ title: '密码已重置', icon: 'none' })
  setTimeout(done, 500)
}
function guard(): boolean {
  if (!agree.value) { uni.showToast({ title: '请先阅读并同意协议', icon: 'none' }); return false }
  return true
}
function done() { uni.reLaunch({ url: '/pages/today/today' }) }

async function onWechat() {
  if (!guard()) return
  loading.value = true
  try { await user.wechatLogin(); done() } finally { loading.value = false }
}
async function onAccount() {
  if (!guard()) return
  if (!account.value || !pwd.value) { uni.showToast({ title: '请输入账号和密码', icon: 'none' }); return }
  if (accMode.value === 'register' && pwd.value !== pwd2.value) { uni.showToast({ title: '两次密码不一致', icon: 'none' }); return }
  loading.value = true
  try {
    if (accMode.value === 'register') await user.register(account.value, pwd.value)
    else await user.accountLogin(account.value, pwd.value)
    done()
  } finally { loading.value = false }
}
</script>

<style lang="scss" scoped>
.login { min-height: 82vh; display: flex; flex-direction: column; justify-content: center; padding: 40rpx 12rpx 60rpx; }
.brand { text-align: center; margin-bottom: 48rpx; }
.logo { width: 150rpx; height: 150rpx; margin: 0 auto 28rpx; border-radius: 44rpx; background: linear-gradient(150deg, $mint-300, $mint-600); box-shadow: $shadow-raised; display: flex; align-items: center; justify-content: center; font-size: 80rpx; }
.app { display: block; font-size: 60rpx; font-weight: 800; color: $ink-900; }
.tag { display: block; font-size: 27rpx; color: $gray-500; margin-top: 10rpx; }

.card { @include card; padding: 36rpx; }
.seg { display: flex; background: $surface-sunk; border-radius: $r-pill; padding: 6rpx; }
.seg-i { flex: 1; text-align: center; line-height: 68rpx; font-size: 28rpx; font-weight: 700; color: $gray-500; border-radius: $r-pill; }
.seg-i--on { background: #fff; color: $mint-700; box-shadow: $shadow-soft; }
.pane { margin-top: 32rpx; }

.wx-btn { height: 96rpx; line-height: 96rpx; border-radius: $r-pill; background: #07C160; color: #fff; font-size: 30rpx; font-weight: 700; }
.wx-ico { margin-right: 8rpx; }
.hint { display: block; font-size: 23rpx; color: $gray-500; margin-top: 22rpx; text-align: center; line-height: 1.6; }

:deep(.fld) { margin-bottom: 20rpx; background: $surface-sunk; border-radius: $r-md; }
:deep(.primary) { margin-top: 8rpx; }
.row { display: flex; justify-content: space-between; margin-top: 18rpx; }
.link { font-size: 25rpx; font-weight: 600; color: $gray-500; }
.or { display: flex; align-items: center; gap: 18rpx; margin: 24rpx 0 16rpx; }
.line { flex: 1; height: 1px; background: $hairline; }
.or-t { font-size: 23rpx; color: $gray-400; }
.wx-outline { height: 88rpx; line-height: 88rpx; border-radius: $r-pill; background: #fff; border: 2rpx solid $gray-200; color: #07A64F; font-size: 27rpx; font-weight: 700; }

.agree { display: flex; align-items: flex-start; gap: 14rpx; margin-top: 40rpx; padding: 0 8rpx; }
.box { width: 34rpx; height: 34rpx; border-radius: 10rpx; background: $gray-200; color: #fff; font-size: 22rpx; text-align: center; line-height: 34rpx; flex-shrink: 0; }
.box--on { background: $mint-500; }
.agree-t { font-size: 23rpx; color: $gray-500; line-height: 1.5; }
.strong { color: $mint-700; }

/* 找回密码 sheet */
.sheet { padding: 20rpx 40rpx calc(40rpx + env(safe-area-inset-bottom)); }
.grab { width: 72rpx; height: 8rpx; border-radius: 4rpx; background: $gray-200; margin: 0 auto 26rpx; }
.s-title { display: block; font-size: 36rpx; font-weight: 700; color: $ink-900; }
.s-sub { display: block; font-size: 25rpx; color: $gray-500; margin: 8rpx 0 22rpx; }
.s-fld { background: $surface-sunk; border-radius: $r-md; height: 92rpx; padding: 0 26rpx; font-size: 28rpx; color: $ink-900; margin-bottom: 16rpx; }
.ph { color: $gray-400; }
.code-row { display: flex; gap: 16rpx; align-items: center; }
.code-fld { flex: 1; margin-bottom: 16rpx; }
.code-btn { flex-shrink: 0; height: 92rpx; line-height: 92rpx; padding: 0 26rpx; margin-bottom: 16rpx; border-radius: $r-md; background: $tint-mint; color: $mint-700; font-size: 25rpx; font-weight: 700; }
</style>
