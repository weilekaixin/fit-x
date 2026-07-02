<template>
  <AppPage :scroll="true">
    <view class="nav"><text class="back" @tap="back">‹</text><text class="title">提醒设置</text></view>
    <text class="hint">按时提醒记录饮食、训练与小队打卡，养成习惯。</text>

    <view class="card">
      <view v-for="(r, i) in reminders" :key="r.key" :class="['row', i && 'row--b']">
        <view class="r-i">
          <text class="r-t">{{ r.label }}</text>
          <text class="r-s">{{ r.on ? r.time : '已关闭' }}</text>
        </view>
        <view v-if="r.on" class="time" @tap="pick(r)">{{ r.time }} ›</view>
        <wd-switch v-model="r.on" active-color="#34C759" size="22px" />
      </view>
    </view>

    <view class="card note">
      <text class="n-t">💡 小程序提醒说明</text>
      <text class="n-s">小程序通过「订阅消息」推送提醒，首次开启会请求授权；每次订阅为一次性，App 会在你打开时自动补订阅。</text>
    </view>

    <wd-button type="success" block custom-class="save" @click="save">保存设置</wd-button>

    <wd-datetime-picker-view v-if="false" />
    <wd-popup v-model="showPick" position="bottom" custom-style="border-radius:36rpx 36rpx 0 0;">
      <view class="sheet">
        <view class="grab" />
        <text class="s-title">选择提醒时间</text>
        <view class="picker-row">
          <picker mode="time" :value="picking.time" @change="onTime">
            <view class="picker-val num">{{ picking.time }}</view>
          </picker>
        </view>
        <wd-button type="success" block custom-class="s-primary" @click="showPick = false">完成</wd-button>
      </view>
    </wd-popup>
  </AppPage>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import AppPage from '@/components/AppPage.vue'

const reminders = ref([
  { key: 'breakfast', label: '早餐记录', time: '08:30', on: true },
  { key: 'lunch', label: '午餐记录', time: '12:30', on: true },
  { key: 'dinner', label: '晚餐记录', time: '19:00', on: true },
  { key: 'train', label: '训练提醒', time: '18:00', on: true },
  { key: 'checkin', label: '小队打卡', time: '21:00', on: false }
])
const showPick = ref(false)
const picking = ref<any>({ time: '08:30' })

function pick(r: any) { picking.value = r; showPick.value = true }
function onTime(e: any) { if (picking.value) picking.value.time = e.detail.value }
function save() {
  // 真实项目：requestSubscribeMessage 拿授权后，把 reminders 存到后端 / 本地
  uni.setStorageSync('fit_reminders', reminders.value)
  uni.showToast({ title: '提醒设置已保存', icon: 'none' })
  setTimeout(() => uni.navigateBack(), 500)
}
function back() { uni.navigateBack() }
</script>

<style lang="scss" scoped>
.nav { display: flex; align-items: center; gap: 10rpx; padding: 8rpx 0 12rpx; }
.back { font-size: 52rpx; color: $ink-900; } .title { font-size: 42rpx; font-weight: 700; color: $ink-900; }
.hint { display: block; font-size: 24rpx; color: $gray-500; margin: 0 4rpx 22rpx; }
.card { @include card; padding: 6rpx 30rpx; margin-bottom: 24rpx; }
.row { display: flex; align-items: center; gap: 20rpx; padding: 26rpx 0; }
.row--b { border-top: 1px solid $hairline; }
.r-i { flex: 1; }
.r-t { display: block; font-size: 30rpx; font-weight: 700; color: $ink-900; }
.r-s { display: block; font-size: 23rpx; color: $gray-500; margin-top: 4rpx; }
.time { font-size: 26rpx; font-weight: 700; color: $mint-700; }
.note { padding: 26rpx 30rpx; }
.n-t { display: block; font-size: 27rpx; font-weight: 700; color: $ink-800; }
.n-s { display: block; font-size: 23rpx; color: $gray-500; margin-top: 8rpx; line-height: 1.6; }
:deep(.save) { margin-top: 8rpx; }
.sheet { padding: 20rpx 40rpx calc(40rpx + env(safe-area-inset-bottom)); }
.grab { width: 72rpx; height: 8rpx; border-radius: 4rpx; background: $gray-200; margin: 0 auto 26rpx; }
.s-title { display: block; font-size: 36rpx; font-weight: 700; color: $ink-900; text-align: center; }
.picker-row { display: flex; justify-content: center; padding: 40rpx 0; }
.picker-val { font-size: 72rpx; color: $ink-900; }
:deep(.s-primary) { margin-top: 8rpx; }
</style>
