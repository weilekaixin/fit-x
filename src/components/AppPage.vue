<!-- ============================================================
  AppPage —— 所有页面的外壳
  · 顶部天空渐变、底部安全区避让
  · H5 宽屏(PC/Pad)自动收成居中窄列；手机/小程序满宽
  · 顶部预留状态栏高度（小程序/App 刘海避让）
  · props.tab 传入时底部渲染自定义 TabBar
  用法：
    <AppPage tab="today"> ...页面内容... </AppPage>
============================================================ -->
<template>
  <view class="app-shell">
    <!-- 状态栏占位（小程序/App）。H5 不需要。 -->
    <!-- #ifndef H5 -->
    <view :style="{ height: statusBarHeight + 'px' }" />
    <!-- #endif -->

    <scroll-view v-if="scroll" scroll-y class="scroll" :style="{ paddingBottom: tab ? '0' : bottomPad }">
      <view :class="tab ? 'body body--tab' : 'body'">
        <slot />
      </view>
    </scroll-view>
    <view v-else class="body" :style="{ paddingBottom: tab ? '0' : bottomPad }">
      <slot />
    </view>

    <TabBar v-if="tab" :active="tab" @record="$emit('record')" />
  </view>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { getLayout } from '@/utils/layout'
import TabBar from './TabBar.vue'

defineProps<{ tab?: string; scroll?: boolean }>()
defineEmits<{ (e: 'record'): void }>()

const layout = getLayout()
const statusBarHeight = layout.statusBarHeight
const bottomPad = computed(() => `calc(40rpx + env(safe-area-inset-bottom))`)
</script>

<style lang="scss" scoped>
.app-shell {
  @include app-shell;
  display: flex;
  flex-direction: column;
  height: 100vh;
  overflow: hidden;
}
.scroll { flex: 1; height: 0; }
.body { padding: 8rpx 40rpx 0; }
.body--tab { padding-bottom: 200rpx; } /* 给 TabBar 让位 */
</style>
