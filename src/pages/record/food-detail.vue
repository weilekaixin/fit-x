<template>
  <AppPage :scroll="true">
    <view class="nav"><text class="back" @tap="back">‹</text></view>

    <view class="head">
      <text class="fname">{{ name }}</text>
      <text class="fdesc">按量记录，营养随克数实时换算</text>
      <text class="chip">{{ grams }}g ≈ 100g 基准</text>
    </view>

    <!-- 选重量 -->
    <view class="card">
      <view class="c-h"><text class="c-t">选择重量</text><text class="c-v num">{{ grams }}<text class="c-u">g</text></text></view>
      <wd-slider v-model="grams" :min="0" :max="300" :step="5" active-color="#34C759" />
    </view>

    <!-- 本次营养 -->
    <view class="card">
      <text class="sec">本次摄入</text>
      <view class="grid">
        <view class="g-b"><text class="g-emo">🌞</text><text class="num g-v" :style="{ color: 'var(--macro-cal)' }">{{ n.kcal }}</text><text class="g-l">千卡</text></view>
        <view class="g-b"><text class="g-emo">🍗</text><text class="num g-v" :style="{ color: 'var(--macro-protein)' }">{{ n.protein }}</text><text class="g-l">蛋白(g)</text></view>
        <view class="g-b"><text class="g-emo">🥑</text><text class="num g-v" :style="{ color: 'var(--macro-fat)' }">{{ n.fat }}</text><text class="g-l">脂肪(g)</text></view>
        <view class="g-b"><text class="g-emo">🍚</text><text class="num g-v" :style="{ color: 'var(--macro-carb)' }">{{ n.carb }}</text><text class="g-l">碳水(g)</text></view>
      </view>
    </view>

    <!-- 餐别 -->
    <view class="card">
      <text class="sec">归入餐别</text>
      <view class="meals">
        <view v-for="m in MEALS" :key="m.key" :class="['meal', meal === m.key && 'meal--on']" @tap="meal = m.key">{{ m.emoji }} {{ m.label }}</view>
      </view>
    </view>

    <view class="foot">
      <wd-button plain custom-class="f-cancel" @click="back">先不加入</wd-button>
      <wd-button type="success" custom-class="f-add" @click="add">加入今日饮食</wd-button>
    </view>
  </AppPage>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue'
import { onLoad } from '@dcloudio/uni-app'
import AppPage from '@/components/AppPage.vue'
import { api } from '@/api'
import type { MealType } from '@/api/types'

const id = ref('')
const name = ref('鸡腿饭')
const grams = ref(100)
// 每 100g 基准（演示）；真实项目 api.getFood(id).nutrition。
const per100 = ref({ kcal: 280, protein: 18, fat: 12, carb: 25 })
const meal = ref<MealType>('lunch')
const MEALS = [
  { key: 'breakfast', emoji: '☀️', label: '早餐' }, { key: 'lunch', emoji: '🌤️', label: '午餐' },
  { key: 'dinner', emoji: '🌙', label: '晚餐' }, { key: 'snack', emoji: '🍏', label: '加餐' }
] as const

const f = (v: number) => Math.round((v * grams.value) / 100)
const n = computed(() => ({ kcal: f(per100.value.kcal), protein: f(per100.value.protein), fat: f(per100.value.fat), carb: f(per100.value.carb) }))

onLoad(async (o) => {
  if (o?.name) name.value = decodeURIComponent(o.name)
  if (o?.meal && ['breakfast', 'lunch', 'dinner', 'snack'].includes(o.meal)) meal.value = o.meal as MealType
  if (o?.kcal) { per100.value = { kcal: +o.kcal, protein: +(o.protein || 0), fat: +(o.fat || 0), carb: +(o.carb || 0) }; if (o?.id) id.value = o.id }
  else if (o?.id) { id.value = o.id; try { const food = await api.getFood(o.id); if (food?.nutrition) per100.value = { kcal: food.nutrition.kcal, protein: food.nutrition.proteinG, fat: food.nutrition.fatG, carb: food.nutrition.carbG } } catch {} }
})

async function add() {
  try { await api.addDietLog({ foodId: id.value || 'demo', grams: grams.value, mealType: meal.value }) } catch { /* demo */ }
  uni.showToast({ title: '已加入今日饮食 🎉', icon: 'none' })
  setTimeout(() => uni.reLaunch({ url: '/pages/today/today' }), 600)
}
function back() { uni.navigateBack() }
</script>

<style lang="scss" scoped>
.nav { padding: 8rpx 0; }
.back { font-size: 52rpx; color: $ink-900; }
.head { padding: 12rpx 4rpx 24rpx; }
.fname { font-size: 60rpx; font-weight: 700; color: $ink-900; letter-spacing: -0.02em; }
.fdesc { display: block; font-size: 27rpx; color: $gray-500; margin: 12rpx 0 16rpx; }
.chip { font-size: 24rpx; font-weight: 700; color: $mint-700; background: $tint-mint; padding: 8rpx 20rpx; border-radius: $r-pill; }

.card { @include card; padding: 30rpx; margin-bottom: 24rpx; }
.c-h { display: flex; align-items: center; justify-content: space-between; margin-bottom: 10rpx; }
.c-t { font-size: 32rpx; font-weight: 700; color: $ink-900; }
.c-v { font-size: 40rpx; color: $mint-600; } .c-u { font-size: 24rpx; color: $gray-500; }
.sec { display: block; font-size: 30rpx; font-weight: 700; color: $ink-900; margin-bottom: 18rpx; }
.grid { display: flex; }
.g-b { flex: 1; text-align: center; }
.g-emo { display: block; font-size: 34rpx; margin-bottom: 6rpx; }
.g-v { display: block; font-size: 44rpx; }
.g-l { font-size: 21rpx; color: $gray-500; }
.meals { display: flex; gap: 16rpx; flex-wrap: wrap; }
.meal { flex: 1; min-width: 150rpx; text-align: center; padding: 20rpx 0; border-radius: $r-md; background: $surface-sunk; color: $gray-600; font-size: 26rpx; font-weight: 700; }
.meal--on { background: $tint-mint; color: $mint-700; box-shadow: inset 0 0 0 2rpx $mint-300; }

.foot { display: flex; gap: 20rpx; padding: 10rpx 0 40rpx; }
:deep(.f-cancel) { flex: 1; }
:deep(.f-add) { flex: 1.4; }
</style>
