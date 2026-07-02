<template>
  <AppPage :scroll="true">
    <view class="nav"><text class="back" @tap="back">‹</text><text class="title">选择食物</text><text class="meal-tag">{{ mealLabel }}</text></view>

    <view class="search">
      <text class="s-ico">🔍</text>
      <input v-model="q" class="s-input" placeholder="搜索食物名称 / 品牌" placeholder-class="ph" confirm-type="search" />
    </view>

    <view class="quick" @tap="manualAdd">
      <text class="q-emo">🍱</text>
      <view class="q-i"><text class="q-t">手动添加</text><text class="q-s">创建自定义食物</text></view>
      <text class="q-arr">›</text>
    </view>

    <text class="sec">{{ q.trim() ? '搜索结果' : '我的常用食物' }}</text>
    <view class="list">
      <view v-for="f in shown" :key="f.id" class="card food" @tap="openFood(f)">
        <text class="f-emo">{{ f.emoji }}</text>
        <view class="f-i"><text class="f-n">{{ f.name }}</text><text class="f-m">{{ f.meta }}</text></view>
        <text class="f-arr">›</text>
      </view>
      <view v-if="searching" class="empty">搜索中…</view>
      <view v-else-if="!shown.length" class="empty">没有找到「{{ q }}」，试试手动添加</view>
    </view>

    <!-- 手动创建自定义食物 -->
    <wd-popup v-model="showAdd" position="bottom" custom-style="border-radius:36rpx 36rpx 0 0;">
      <view class="sheet">
        <view class="grab" />
        <text class="s-title">创建自定义食物</text>
        <text class="s-sub">按每 100g 填写营养，保存后可反复使用</text>
        <input class="s-fld" v-model="nf.name" placeholder="食物名称" placeholder-class="ph" />
        <view class="nf-grid">
          <view class="nf-c"><text class="nf-l">热量</text><input class="nf-in num" type="number" v-model="nf.kcal" /><text class="nf-u">kcal</text></view>
          <view class="nf-c"><text class="nf-l">碳水</text><input class="nf-in num" type="number" v-model="nf.carb" /><text class="nf-u">g</text></view>
          <view class="nf-c"><text class="nf-l">蛋白</text><input class="nf-in num" type="number" v-model="nf.protein" /><text class="nf-u">g</text></view>
          <view class="nf-c"><text class="nf-l">脂肪</text><input class="nf-in num" type="number" v-model="nf.fat" /><text class="nf-u">g</text></view>
        </view>
        <wd-button type="success" block custom-class="s-primary" @click="saveFood">保存并选择</wd-button>
      </view>
    </wd-popup>
  </AppPage>
</template>

<script setup lang="ts">
import { ref, computed, watch } from 'vue'
import { onLoad } from '@dcloudio/uni-app'
import AppPage from '@/components/AppPage.vue'
import { api } from '@/api'
import type { Food } from '@/api/types'

type FoodRow = { id: string; emoji: string; name: string; meta: string }

const meal = ref('lunch')
const MEAL_LABELS: Record<string, string> = { breakfast: '早餐', lunch: '午餐', dinner: '晚餐', snack: '加餐' }
const mealLabel = computed(() => MEAL_LABELS[meal.value] || '午餐')
const q = ref('')

// 分类 → emoji（后端 Food.category 映射到列表小图标）
const EMOJI_BY_CAT: Record<string, string> = { 主食: '🍚', 蛋白: '🍗', 蔬菜: '🥦', 水果: '🍎', 饮品: '🥤', 零食: '🍪', 坚果: '🥜', 蛋奶: '🥛' }
function toRow(f: Food): FoodRow {
  const n = (f.nutrition || {}) as any
  const cat = f.category || ''
  return { id: f.id, emoji: EMOJI_BY_CAT[cat] || '🍽️', name: f.name, meta: `${n.kcal ?? '?'} kcal / 100g${cat ? ' · ' + cat : ''}` }
}

// 常用食物：onLoad 用 api.getMyFoods() 覆盖；无后端时保留下方演示数据。
const myFoods = ref<FoodRow[]>([
  { id: 'f1', emoji: '🍗', name: '鸡腿饭', meta: '280 kcal / 100g · 碳水主食' },
  { id: 'f2', emoji: '🥣', name: '燕麦', meta: '380 kcal / 100g · 主食' },
  { id: 'f3', emoji: '🍚', name: '米饭', meta: '116 kcal / 100g · 主食' },
  { id: 'f4', emoji: '🥦', name: '西兰花', meta: '34 kcal / 100g · 蔬菜' },
  { id: 'f5', emoji: '🍗', name: '鸡胸肉', meta: '165 kcal / 100g · 蛋白' }
])
const results = ref<FoodRow[]>([])   // 远端搜索结果
const searching = ref(false)
// 有搜索词 → 展示搜索结果；否则展示常用
const shown = computed(() => (q.value.trim() ? results.value : myFoods.value))

const showAdd = ref(false)
const nf = ref({ name: '', kcal: 200, carb: 20, protein: 10, fat: 8 })

async function loadMine() {
  try {
    const res: any = await api.getMyFoods()
    const list = (res?.foods || res || []) as Food[]
    if (Array.isArray(list) && list.length) myFoods.value = list.map(toRow)
  } catch { /* 无后端：保留演示数据 */ }
}

let timer: ReturnType<typeof setTimeout> | null = null
watch(q, (val) => {
  const kw = val.trim()
  if (timer) clearTimeout(timer)
  if (!kw) { results.value = []; searching.value = false; return }
  searching.value = true
  timer = setTimeout(() => runSearch(kw), 300)
})
async function runSearch(kw: string) {
  // 输入可能已变，仅当仍匹配当前关键词才写结果
  try {
    const res: any = await api.searchFoods({ q: kw, limit: 20 })
    const list = (res?.items || res || []) as Food[]
    if (q.value.trim() === kw) results.value = Array.isArray(list) ? list.map(toRow) : []
  } catch {
    // 无后端兜底：对常用食物本地过滤
    if (q.value.trim() === kw) results.value = myFoods.value.filter((f) => f.name.includes(kw))
  } finally {
    if (q.value.trim() === kw) searching.value = false
  }
}

function openFood(f: { id: string; name: string }) {
  uni.navigateTo({ url: `/pages/record/food-detail?id=${f.id}&name=${encodeURIComponent(f.name)}&meal=${meal.value}` })
}
onLoad((o) => { if (o?.meal) meal.value = o.meal; loadMine() })
function manualAdd() { showAdd.value = true }
async function saveFood() {
  if (!nf.value.name.trim()) { uni.showToast({ title: '请填写食物名称', icon: 'none' }); return }
  let id = 'custom-' + Date.now()
  try {
    const created: any = await api.createFood?.({ name: nf.value.name, nutrition: { kcal: +nf.value.kcal, carbG: +nf.value.carb, proteinG: +nf.value.protein, fatG: +nf.value.fat } } as any)
    if (created?.id) id = created.id
  } catch { /* demo */ }
  showAdd.value = false
  uni.navigateTo({ url: `/pages/record/food-detail?id=${id}&name=${encodeURIComponent(nf.value.name)}&meal=${meal.value}&kcal=${nf.value.kcal}&carb=${nf.value.carb}&protein=${nf.value.protein}&fat=${nf.value.fat}` })
}
function back() { uni.navigateBack() }
</script>

<style lang="scss" scoped>
.nav { display: flex; align-items: center; gap: 10rpx; padding: 8rpx 0 20rpx; }
.back { font-size: 52rpx; color: $ink-900; } .title { font-size: 42rpx; font-weight: 700; color: $ink-900; }
.meal-tag { margin-left: auto; font-size: 24rpx; font-weight: 700; color: $mint-700; background: $tint-mint; padding: 6rpx 20rpx; border-radius: $r-pill; }

.search { display: flex; align-items: center; gap: 14rpx; background: #fff; border-radius: $r-pill; padding: 20rpx 30rpx; box-shadow: $shadow-soft; }
.s-ico { font-size: 30rpx; }
.s-input { flex: 1; font-size: 28rpx; color: $ink-900; }
.ph { color: $gray-400; }

.quick { display: flex; align-items: center; gap: 22rpx; margin-top: 24rpx; padding: 26rpx 30rpx; border-radius: $r-md; background: #FCEFD9; }
.q-emo { font-size: 44rpx; }
.q-i { flex: 1; } .q-t { display: block; font-size: 30rpx; font-weight: 700; color: $ink-900; } .q-s { font-size: 23rpx; color: $gray-500; }
.q-arr { font-size: 36rpx; color: #D9A441; }

.sec { display: block; font-size: 28rpx; font-weight: 700; color: $ink-800; margin: 32rpx 4rpx 16rpx; }
.list { display: flex; flex-direction: column; gap: 20rpx; }
.card { @include card; }
.food { display: flex; align-items: center; gap: 24rpx; padding: 26rpx 30rpx; }
.f-emo { font-size: 44rpx; }
.f-i { flex: 1; } .f-n { display: block; font-size: 30rpx; font-weight: 700; color: $ink-900; } .f-m { font-size: 23rpx; color: $gray-500; margin-top: 2rpx; }
.f-arr { font-size: 36rpx; color: $gray-300; }
.empty { text-align: center; color: $gray-500; font-size: 26rpx; padding: 30rpx 0; }

.sheet { padding: 20rpx 40rpx calc(40rpx + env(safe-area-inset-bottom)); }
.grab { width: 72rpx; height: 8rpx; border-radius: 4rpx; background: $gray-200; margin: 0 auto 26rpx; }
.s-title { display: block; font-size: 36rpx; font-weight: 700; color: $ink-900; }
.s-sub { display: block; font-size: 25rpx; color: $gray-500; margin: 8rpx 0 22rpx; }
.s-fld { background: $surface-sunk; border-radius: $r-md; height: 92rpx; padding: 0 26rpx; font-size: 28rpx; color: $ink-900; margin-bottom: 18rpx; }
.nf-grid { display: flex; gap: 16rpx; margin-bottom: 18rpx; }
.nf-c { flex: 1; background: $surface-sunk; border-radius: $r-md; padding: 16rpx 0; text-align: center; }
.nf-l { display: block; font-size: 21rpx; color: $gray-500; }
.nf-in { text-align: center; font-size: 34rpx; color: $ink-900; height: 48rpx; }
.nf-u { font-size: 20rpx; color: $gray-400; }
:deep(.s-primary) { margin-top: 4rpx; }
</style>
