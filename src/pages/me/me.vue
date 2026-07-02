<template>
  <AppPage tab="me" @record="go('/pages/record/train-start')">
    <view class="nav"><text class="h1">我的</text></view>

    <!-- hero -->
    <view class="hero">
      <view class="avatar">💪</view>
      <view class="hero-i">
        <view class="hero-row">
          <text class="hero-name">{{ profile.nickname }}</text>
          <text class="vip">💎 会员</text>
        </view>
        <text class="hero-sub">{{ teamName }} · 已坚持 {{ stats.streak }} 天</text>
      </view>
      <view class="edit" @tap="goEdit">✎</view>
    </view>

    <!-- 统计 -->
    <view class="card stats">
      <view class="s-b"><text class="num s-v" :style="{ color: 'var(--mint-600)' }">{{ stats.streak }}</text><text class="s-l">连续打卡</text></view>
      <view class="s-div" />
      <view class="s-b"><text class="num s-v">{{ stats.trainings }}</text><text class="s-l">累计训练</text></view>
      <view class="s-div" />
      <view class="s-b"><text class="num s-v">{{ stats.records }}</text><text class="s-l">累计记录</text></view>
    </view>

    <!-- 体重目标 -->
    <view class="sec-row">
      <text class="sec">体重目标</text>
      <text class="lost">🔥 已减 {{ lost }} kg</text>
    </view>
    <view class="card goal">
      <view class="ring">
        <svg viewBox="0 0 100 100" class="ring-svg">
          <circle cx="50" cy="50" r="44" fill="none" stroke="#EEF1F6" stroke-width="12" />
          <circle cx="50" cy="50" r="44" fill="none" stroke="#34C759" stroke-width="12" stroke-linecap="round"
            :stroke-dasharray="`${pct * 2.76} 276`" transform="rotate(-135 50 50)" />
        </svg>
        <text class="num ring-n">{{ pct }}%</text>
      </view>
      <view class="goal-i">
        <view class="goal-cur"><text class="num goal-v">{{ curW }}</text><text class="goal-u">kg</text></view>
        <text class="goal-sub">起始 {{ startW }}kg · 目标 {{ goalW }}kg</text>
        <text class="goal-chip">每日目标 {{ dietTarget }} kcal</text>
      </view>
    </view>

    <!-- 设置 -->
    <text class="sec sec-m">设置</text>
    <view class="card settings">
      <view v-for="(it, i) in SETTINGS" :key="it.title" :class="['set-row', i && 'set-row--b']" @tap="onSetting(it)">
        <text class="set-emo">{{ it.emoji }}</text>
        <view class="set-i">
          <text class="set-t">{{ it.title }}</text>
          <text class="set-s">{{ it.sub }}</text>
        </view>
        <text class="set-arr">›</text>
      </view>
    </view>

    <wd-button plain block custom-class="logout" @click="logout">退出登录</wd-button>
    <text class="ver">Fit · 健身饮食记录 · v1.0.0</text>
  </AppPage>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue'
import { onLoad } from '@dcloudio/uni-app'
import AppPage from '@/components/AppPage.vue'
import { useUserStore } from '@/store/user'
import { api } from '@/api'

const user = useUserStore()
const profile = ref({ nickname: '李健身' })
const teamName = ref('增肌突击队')
const stats = ref({ streak: 12, trainings: 86, records: 340 })
const dietTarget = ref(1775)

const startW = 78, goalW = 68
const curW = ref(72.5)
const lost = computed(() => +(startW - curW.value).toFixed(1))
const pct = computed(() => Math.round(((startW - curW.value) / (startW - goalW)) * 100))

const SETTINGS = computed(() => [
  { key: 'plan', emoji: '🎯', title: '目标与计划', sub: '训练 / 饮食计划' },
  { key: 'profile', emoji: '👤', title: '个人资料', sub: '身高 176 · 体重 72.5kg · 男 · 28 岁' },
  { key: 'remind', emoji: '⏰', title: '提醒设置', sub: '记录与打卡提醒 · 每日 20:00' },
  { key: 'bind', emoji: '🔗', title: '绑定与同步', sub: '微信 / 账号密码 / 微信运动' },
  { key: 'privacy', emoji: '🛡️', title: '数据与隐私', sub: '导出记录 · 账号管理' },
  { key: 'about', emoji: 'ℹ️', title: '关于 Fit', sub: '版本 v1.0.0' }
])

onLoad(async () => {
  try {
    const p = await api.getProfile()
    if (p) { profile.value = p as any; if (p.weightKg) curW.value = p.weightKg; if (p.target?.kcal) dietTarget.value = p.target.kcal }
  } catch { /* demo */ }
})

function onSetting(it: { key: string }) {
  if (it.key === 'plan') { go('/pages/plans/plans'); return }
  const routes: Record<string, string> = {
    profile: '/pages/me/profile-edit',
    remind: '/pages/me/reminder',
    bind: '/pages/me/bind'
  }
  if (routes[it.key]) uni.navigateTo({ url: routes[it.key] })
  else if (it.key === 'privacy') showPrivacy()
  else about()
}
function showPrivacy() {
  uni.showActionSheet({ itemList: ['导出我的记录', '清除本地缓存', '注销账号'], success: (e) => {
    if (e.tapIndex === 1) { try { uni.removeStorageSync('fit_reminders') } catch {} ; toast('本地缓存已清除') }
    else toast('该功能需后端支持，演示中省略')
  } })
}
function about() { uni.showModal({ title: 'Fit · 健身饮食记录', content: '版本 v1.0.0\n吃动结合，和队友一起坚持。', showCancel: false }) }
function goEdit() { uni.navigateTo({ url: '/pages/me/profile-edit' }) }
function logout() { user.logout(); uni.reLaunch({ url: '/pages/login/login' }) }
function toast(t: string) { uni.showToast({ title: t, icon: 'none' }) }
function go(url: string) { uni.reLaunch({ url }) }
</script>

<style lang="scss" scoped>
.nav { padding: 16rpx 4rpx 20rpx; }
.h1 { font-size: 52rpx; font-weight: 700; color: $ink-900; }

.hero { display: flex; align-items: center; gap: 26rpx; border-radius: $r-card; padding: 34rpx; color: #fff; background: linear-gradient(150deg, $mint-300 0%, $mint-600 100%); box-shadow: $shadow-raised; }
.avatar { width: 108rpx; height: 108rpx; border-radius: 50%; background: rgba(255,255,255,.25); display: flex; align-items: center; justify-content: center; font-size: 52rpx; flex-shrink: 0; }
.hero-i { flex: 1; }
.hero-row { display: flex; align-items: center; gap: 14rpx; }
.hero-name { font-size: 40rpx; font-weight: 800; }
.vip { font-size: 21rpx; font-weight: 700; background: rgba(255,255,255,.22); padding: 5rpx 16rpx; border-radius: $r-pill; }
.hero-sub { display: block; font-size: 24rpx; opacity: .92; margin-top: 8rpx; }
.edit { width: 64rpx; height: 64rpx; border-radius: 50%; background: rgba(255,255,255,.2); display: flex; align-items: center; justify-content: center; font-size: 30rpx; flex-shrink: 0; }

.card { @include card; }
.stats { display: flex; align-items: center; padding: 30rpx 10rpx; margin-top: 24rpx; }
.s-b { flex: 1; text-align: center; }
.s-v { display: block; font-size: 46rpx; color: $ink-900; }
.s-l { font-size: 23rpx; color: $gray-500; }
.s-div { width: 1px; height: 60rpx; background: $hairline; }

.sec-row { display: flex; align-items: center; justify-content: space-between; margin: 36rpx 4rpx 20rpx; }
.sec { font-size: 30rpx; font-weight: 700; color: $ink-800; }
.sec-m { display: block; margin: 36rpx 4rpx 20rpx; }
.lost { font-size: 24rpx; font-weight: 700; color: $mint-700; background: $tint-mint; padding: 8rpx 20rpx; border-radius: $r-pill; }
.goal { display: flex; align-items: center; gap: 30rpx; padding: 34rpx; }
.ring { position: relative; width: 170rpx; height: 170rpx; flex-shrink: 0; }
.ring-svg { width: 100%; height: 100%; }
.ring-n { position: absolute; inset: 0; display: flex; align-items: center; justify-content: center; font-size: 40rpx; color: $ink-900; }
.goal-i { flex: 1; }
.goal-cur { display: flex; align-items: baseline; gap: 8rpx; }
.goal-v { font-size: 60rpx; color: $ink-900; }
.goal-u { font-size: 26rpx; color: $gray-500; font-weight: 600; }
.goal-sub { display: block; font-size: 23rpx; color: $gray-500; margin: 6rpx 0 14rpx; }
.goal-chip { font-size: 23rpx; font-weight: 600; color: #2E6FD6; background: $tint-blue; padding: 8rpx 18rpx; border-radius: $r-pill; }

.settings { padding: 4rpx 30rpx; }
.set-row { display: flex; align-items: center; gap: 22rpx; padding: 26rpx 0; }
.set-row--b { border-top: 1px solid $hairline; }
.set-emo { font-size: 42rpx; }
.set-i { flex: 1; }
.set-t { display: block; font-size: 30rpx; font-weight: 700; color: $ink-900; }
.set-s { display: block; font-size: 23rpx; color: $gray-500; margin-top: 4rpx; }
.set-arr { font-size: 36rpx; color: $gray-300; }

:deep(.logout) { margin-top: 28rpx; color: $macro-protein !important; border-color: $gray-200 !important; }
.ver { display: block; text-align: center; font-size: 22rpx; color: $gray-400; margin-top: 28rpx; }
</style>
