<!-- ============================================================
  自定义底部 TabBar —— 5 项，中间「一键记录」为抬起的薄荷胶囊。
  原生 tabBar 无法做抬起中心键，故自定义。跨端一致。
  切 tab 用 reLaunch（4 个 tab 页各自 <AppPage :tab>）。
============================================================ -->
<template>
  <view class="tabbar">
    <view
      v-for="it in items"
      :key="it.key"
      :class="['item', it.center && 'item--center']"
      @tap="onTap(it)"
    >
      <template v-if="it.center">
        <view class="capsule">
          <text class="cap-ico">＋</text>
          <text class="cap-label">{{ it.label }}</text>
        </view>
      </template>
      <template v-else>
        <text class="ico" :style="{ color: active === it.key ? mint : rest }">{{ it.ico }}</text>
        <text class="label" :style="{ color: active === it.key ? mint : rest }">{{ it.label }}</text>
      </template>
    </view>
  </view>
</template>

<script setup lang="ts">
const props = defineProps<{ active: string }>()
const emit = defineEmits<{ (e: 'record'): void }>()

const mint = '#34C759'
const rest = '#AEAEB2'

// 图标用 emoji 占位；接入真实项目可换成 iconfont / wd-icon。
const items = [
  { key: 'today', label: '今日', ico: '🏠', route: '/pages/today/today' },
  { key: 'plan', label: '计划', ico: '📋', route: '/pages/plans/plans' },
  { key: 'record', label: '一键记录', ico: '＋', center: true },
  { key: 'team', label: '小队', ico: '👥', route: '/pages/team/team' },
  { key: 'me', label: '我的', ico: '🙂', route: '/pages/me/me' }
] as Array<{ key: string; label: string; ico: string; center?: boolean; route?: string }>

function onTap(it: { key: string; center?: boolean; route?: string }) {
  if (it.center) { emit('record'); return }
  if (it.key === props.active || !it.route) return
  uni.reLaunch({ url: it.route })
}
</script>

<style lang="scss" scoped>
.tabbar {
  position: absolute;
  left: 0; right: 0; bottom: 0;
  height: 140rpx;
  padding-bottom: env(safe-area-inset-bottom);
  display: flex;
  align-items: flex-start;
  justify-content: space-around;
  padding-top: 20rpx;
  background: rgba(255, 255, 255, 0.94);
  backdrop-filter: blur(20px);
  box-shadow: 0 -4rpx 40rpx rgba(15, 30, 60, 0.06);
}
.item { display: flex; flex-direction: column; align-items: center; gap: 6rpx; width: 110rpx; }
.ico { font-size: 40rpx; line-height: 1; }
.label { font-size: 22rpx; }
.item--center { margin-top: -44rpx; }
.capsule {
  display: flex; align-items: center; gap: 8rpx;
  height: 108rpx; padding: 0 40rpx 0 32rpx;
  border-radius: $r-pill;
  background: linear-gradient(180deg, $mint-300 0%, $mint-500 70%, $mint-600 100%);
  box-shadow: $shadow-raised;
}
.cap-ico { color: #fff; font-size: 40rpx; }
.cap-label { color: #fff; font-size: 28rpx; font-weight: 700; }
</style>
