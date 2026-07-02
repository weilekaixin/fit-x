<template>
  <AppPage :scroll="true">
    <view class="nav"><text class="back" @tap="back">‹</text><text class="title">历史记录</text></view>
    <text class="hint">按天回顾你的饮食与训练 · 最近 7 天</text>

    <view class="days">
      <view v-for="d in days" :key="d.date" class="day">
        <view class="d-head">
          <view class="d-l"><text class="d-date">{{ d.date }}</text><text class="d-wk">{{ d.weekday }}</text></view>
          <view class="d-badges">
            <text class="bd bd-cal">{{ d.kcal }} kcal</text>
            <text v-if="d.volume > 0" class="bd bd-vol">{{ d.volume }} kg</text>
            <text v-else class="bd bd-gray">{{ d.parts }}</text>
          </view>
        </view>
        <view class="card d-card">
          <view v-for="(e, i) in d.entries" :key="i" :class="['ent', i && 'ent--b']">
            <text class="e-time">{{ e.time }}</text>
            <text class="e-emo">{{ e.emoji }}</text>
            <view class="e-i">
              <view class="e-h"><text class="e-t">{{ e.title }}</text><text class="e-tag">{{ e.tag }}</text></view>
              <text v-if="e.detail" class="e-d">{{ e.detail }}</text>
            </view>
            <view class="e-v"><text class="num e-vn" :style="{ color: e.kind === 'diet' ? 'var(--macro-cal)' : 'var(--mint-600)' }">{{ e.value }}</text><text class="e-vu">{{ e.unit }}</text></view>
          </view>
        </view>
      </view>
    </view>
    <text class="foot">仅展示最近 7 天 · 更早记录可在「我的」查看</text>
  </AppPage>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { onLoad } from '@dcloudio/uni-app'
import AppPage from '@/components/AppPage.vue'
import { api } from '@/api'

// 演示数据；真实项目 api.getHistory(7)。
const days = ref([
  {
    date: '6 月 29 日', weekday: '周日', kcal: 1680, volume: 9200, parts: '背 · 二头',
    entries: [
      { time: '08:10', kind: 'diet', emoji: '☀️', title: '早餐', tag: '全麦三明治', value: 360, unit: 'kcal' },
      { time: '10:00', kind: 'training', emoji: '🏋️', title: '硬拉', tag: '背', detail: '5 组 · 100kg × 5', value: 2500, unit: 'kg' },
      { time: '12:40', kind: 'diet', emoji: '🌤️', title: '午餐', tag: '牛肉拌饭', value: 640, unit: 'kcal' }
    ]
  },
  {
    date: '6 月 28 日', weekday: '周六', kcal: 1520, volume: 0, parts: '仅饮食',
    entries: [
      { time: '09:00', kind: 'diet', emoji: '☀️', title: '早餐', tag: '燕麦', value: 300, unit: 'kcal' },
      { time: '13:00', kind: 'diet', emoji: '🌤️', title: '午餐', tag: '鸡胸沙拉', value: 420, unit: 'kcal' }
    ]
  }
])

onLoad(async () => {
  try {
    const h = await api.getHistory(7)
    if (h?.days?.length) {
      days.value = h.days.map((d: any) => ({
        date: d.date, weekday: d.weekday, kcal: d.summary.kcalIn, volume: d.summary.trainingVolume,
        parts: d.summary.parts?.join(' · ') || '仅饮食',
        entries: (d.items || []).map((it: any) => ({
          time: (it.recordedAt || '').slice(11, 16), kind: it.kind, emoji: it.kind === 'diet' ? '🍽️' : '🏋️',
          title: it.title, tag: '', detail: '', value: it.kind === 'diet' ? it.diet?.nutrition?.kcal : it.training?.totalVolume, unit: it.kind === 'diet' ? 'kcal' : 'kg'
        }))
      }))
    }
  } catch { /* demo */ }
})
function back() { uni.navigateBack() }
</script>

<style lang="scss" scoped>
.nav { display: flex; align-items: center; gap: 10rpx; padding: 8rpx 0 8rpx; }
.back { font-size: 52rpx; color: $ink-900; } .title { font-size: 42rpx; font-weight: 700; color: $ink-900; }
.hint { display: block; font-size: 25rpx; color: $gray-500; margin: 0 4rpx 20rpx; }

.days { display: flex; flex-direction: column; gap: 32rpx; }
.d-head { display: flex; align-items: center; justify-content: space-between; margin: 0 4rpx 16rpx; }
.d-l { display: flex; align-items: baseline; gap: 14rpx; }
.d-date { font-size: 32rpx; font-weight: 700; color: $ink-900; }
.d-wk { font-size: 24rpx; color: $gray-500; }
.d-badges { display: flex; gap: 10rpx; }
.bd { font-size: 22rpx; font-weight: 700; padding: 6rpx 16rpx; border-radius: $r-pill; }
.bd-cal { color: #C88A00; background: #FCEFD9; }
.bd-vol { color: $mint-700; background: $tint-mint; }
.bd-gray { color: $gray-500; background: $gray-100; }

.card { @include card; }
.d-card { padding: 10rpx 26rpx; }
.ent { display: flex; align-items: center; gap: 18rpx; padding: 22rpx 0; }
.ent--b { border-top: 1px solid $hairline; }
.e-time { font-size: 21rpx; color: $gray-400; width: 72rpx; }
.e-emo { font-size: 34rpx; }
.e-i { flex: 1; }
.e-h { display: flex; align-items: baseline; gap: 10rpx; }
.e-t { font-size: 28rpx; font-weight: 700; color: $ink-900; }
.e-tag { font-size: 22rpx; color: $gray-500; }
.e-d { display: block; font-size: 22rpx; color: $gray-500; margin-top: 2rpx; }
.e-v { display: flex; align-items: baseline; gap: 4rpx; }
.e-vn { font-size: 34rpx; }
.e-vu { font-size: 20rpx; color: $gray-400; }
.foot { display: block; text-align: center; font-size: 22rpx; color: $gray-400; margin: 24rpx 0; }
</style>
