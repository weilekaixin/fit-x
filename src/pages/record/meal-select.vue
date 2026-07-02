<template>
  <AppPage :scroll="true">
    <view class="nav"><text class="back" @tap="back">‹</text><text class="title">记录饮食</text></view>

    <!-- 今日热量小结 -->
    <view class="card sum">
      <view class="sum-l">
        <text class="sum-cap">今日已摄入</text>
        <view class="sum-big"><text class="num sum-v">{{ kcalIn }}</text><text class="sum-u">/ {{ target }} kcal</text></view>
      </view>
      <view class="sum-track"><view class="sum-fill" :style="{ width: Math.min(100, pct) + '%' }" /></view>
      <text class="sum-hint">{{ remaining >= 0 ? `还可以吃 ${remaining} kcal` : `已超出 ${-remaining} kcal，注意收口 🍃` }}</text>
    </view>

    <text class="sec">选择餐别</text>
    <view class="meals">
      <view v-for="m in meals" :key="m.key" class="card meal" @tap="pick(m.key)">
        <view class="m-emo" :style="{ background: m.bg }">{{ m.emoji }}</view>
        <view class="m-i">
          <view class="m-h"><text class="m-name">{{ m.label }}</text><text class="m-kcal">{{ m.kcal }} kcal</text></view>
          <text class="m-sub">{{ m.window }}</text>
          <view v-if="m.items.length" class="m-tags">
            <text v-for="(it, i) in m.items.slice(0, 3)" :key="i" class="m-tag">{{ it }}</text>
            <text v-if="m.items.length > 3" class="m-tag">+{{ m.items.length - 3 }}</text>
          </view>
          <text v-else class="m-empty">还没有记录，点此添加食物</text>
        </view>
        <text class="m-arr">›</text>
      </view>
    </view>

    <text class="tip">💡 选择餐别后进入食物库，按克数自动换算热量与碳/蛋/脂</text>
  </AppPage>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue'
import { onShow } from '@dcloudio/uni-app'
import AppPage from '@/components/AppPage.vue'
import { api } from '@/api'

const target = ref(1775)
const meals = ref([
  { key: 'breakfast', emoji: '☀️', label: '早餐', window: '建议 06:00–10:00', bg: '#FCEFD9', kcal: 320, items: ['燕麦牛奶'] },
  { key: 'lunch', emoji: '🌤️', label: '午餐', window: '建议 11:00–14:00', bg: '#E3F1FF', kcal: 520, items: ['鸡腿饭'] },
  { key: 'dinner', emoji: '🌙', label: '晚餐', window: '建议 17:00–20:00', bg: '#EDE4FB', kcal: 0, items: [] as string[] },
  { key: 'snack', emoji: '🍎', label: '加餐', window: '两餐之间', bg: '#E7F7EC', kcal: 0, items: [] as string[] }
])

const kcalIn = computed(() => meals.value.reduce((s, m) => s + m.kcal, 0))
const remaining = computed(() => target.value - kcalIn.value)
const pct = computed(() => Math.round((kcalIn.value / target.value) * 100))

onShow(async () => {
  try {
    const d = api.getJournal ? await api.getJournal(fmt(new Date())) : null
    if (d?.summary) {
      target.value = d.summary.target ?? target.value
      const byMeal: Record<string, string[]> = { breakfast: [], lunch: [], dinner: [], snack: [] }
      const kcal: Record<string, number> = { breakfast: 0, lunch: 0, dinner: 0, snack: 0 }
      ;(d.items || []).filter((i: any) => i.kind === 'diet' && i.diet).forEach((i: any) => {
        byMeal[i.diet.mealType]?.push(i.diet.foodName); kcal[i.diet.mealType] += i.diet.nutrition.kcal
      })
      meals.value = meals.value.map((m) => ({ ...m, items: byMeal[m.key] || [], kcal: kcal[m.key] || 0 }))
    }
  } catch { /* demo */ }
})

function pick(meal: string) { uni.navigateTo({ url: `/pages/record/food?meal=${meal}` }) }
function back() { uni.navigateBack() }
function fmt(d: Date) { return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}` }
</script>

<style lang="scss" scoped>
.nav { display: flex; align-items: center; gap: 10rpx; padding: 8rpx 0 16rpx; }
.back { font-size: 52rpx; color: $ink-900; } .title { font-size: 42rpx; font-weight: 700; color: $ink-900; }

.card { @include card; }
.sum { padding: 30rpx 32rpx; }
.sum-l { display: flex; align-items: baseline; justify-content: space-between; }
.sum-cap { font-size: 26rpx; color: $gray-500; }
.sum-big { display: flex; align-items: baseline; gap: 8rpx; }
.sum-v { font-size: 52rpx; color: $ink-900; } .sum-u { font-size: 24rpx; color: $gray-500; font-weight: 600; }
.sum-track { height: 14rpx; border-radius: 7rpx; background: $gray-100; overflow: hidden; margin: 18rpx 0 12rpx; }
.sum-fill { height: 100%; border-radius: 7rpx; background: linear-gradient(90deg, $macro-cal, #FFB84D); }
.sum-hint { font-size: 24rpx; color: $gray-500; }

.sec { display: block; font-size: 30rpx; font-weight: 700; color: $ink-800; margin: 30rpx 4rpx 18rpx; }
.meals { display: flex; flex-direction: column; gap: 22rpx; }
.meal { display: flex; align-items: center; gap: 24rpx; padding: 28rpx 30rpx; }
.m-emo { width: 96rpx; height: 96rpx; border-radius: $r-md; display: flex; align-items: center; justify-content: center; font-size: 46rpx; flex-shrink: 0; }
.m-i { flex: 1; min-width: 0; }
.m-h { display: flex; align-items: baseline; gap: 14rpx; }
.m-name { font-size: 32rpx; font-weight: 700; color: $ink-900; }
.m-kcal { font-size: 24rpx; color: $macro-cal; font-weight: 700; }
.m-sub { display: block; font-size: 22rpx; color: $gray-400; margin-top: 4rpx; }
.m-tags { display: flex; gap: 10rpx; flex-wrap: wrap; margin-top: 12rpx; }
.m-tag { font-size: 21rpx; color: $gray-600; background: $surface-sunk; padding: 5rpx 16rpx; border-radius: $r-pill; }
.m-empty { display: block; font-size: 23rpx; color: $gray-400; margin-top: 10rpx; }
.m-arr { font-size: 40rpx; color: $gray-300; }
.tip { display: block; font-size: 23rpx; color: $gray-400; margin: 26rpx 8rpx; line-height: 1.6; }
</style>
