<template>
  <AppPage tab="today" :scroll="true" @record="sheet = true">
    <!-- 头部 -->
    <view class="head">
      <view>
        <text class="h1">今日日志</text>
        <text class="date">{{ dateLabel }} · {{ weekday }}</text>
      </view>
      <view class="pill" @tap="go('/pages/history/history')">🗓️ 历史 ›</view>
    </view>

    <!-- ① 饮食：今日摄入进度 -->
    <view class="card diet">
      <view class="diet-top">
        <view class="ring">
          <svg viewBox="0 0 100 100" class="ring-svg">
            <circle cx="50" cy="50" r="44" fill="none" stroke="#EEF1F6" stroke-width="11" />
            <circle cx="50" cy="50" r="44" fill="none" stroke="#FF9F0A" stroke-width="11" stroke-linecap="round"
              :stroke-dasharray="`${pct * 2.76} 276`" transform="rotate(-135 50 50)" />
          </svg>
          <view class="ring-c">
            <text class="num ring-n">{{ pct }}%</text>
            <text class="ring-l">热量进度</text>
            <text class="ring-s">已摄入 {{ kcalIn }} kcal</text>
          </view>
        </view>
        <view class="diet-r">
          <text class="dr-cap">今日还可以吃</text>
          <view class="dr-big"><text class="num dr-v" :style="{ color: remaining < 0 ? 'var(--macro-protein)' : 'var(--ink-900)' }">{{ Math.abs(remaining) }}</text><text class="dr-u">kcal</text></view>
          <view class="dr-tags">
            <text class="tag-blue">今日目标 {{ target }} kcal</text>
            <text class="tag-line" @tap="go('/pages/plans/plans')">自定义目标 ›</text>
          </view>
          <text class="dr-hint">{{ remaining < 0 ? '已超出目标，注意收口 🍃' : kcalIn === 0 ? '今天还没开始，先记一餐看看~' : '保持节奏，继续加油 💪' }}</text>
        </view>
      </view>
      <view class="hr" />
      <!-- 宏量营养 -->
      <view class="macros">
        <view v-for="m in macros" :key="m.key" class="macro">
          <view class="m-h"><text class="m-l">{{ m.label }}</text><text class="m-p">{{ m.pct }}%</text></view>
          <view class="m-track"><view class="m-fill" :style="{ width: Math.min(100, m.pct) + '%', background: m.color }" /></view>
          <text class="m-v">{{ m.cur }}/{{ m.goal }}g</text>
        </view>
      </view>
    </view>

    <!-- ② 训练：与饮食结合 -->
    <view class="card train">
      <view class="train-h">
        <view class="train-t"><text class="tt-emo">🏋️</text><text class="tt-l">今日训练</text></view>
        <view class="train-log" @tap="go('/pages/record/train-start')">记录训练 ›</view>
      </view>
      <template v-if="training.done">
        <view class="train-stats">
          <view class="ts-b"><text class="num ts-v" :style="{ color: 'var(--mint-600)' }">{{ training.volume }}</text><text class="ts-l">训练量 kg</text></view>
          <view class="ts-div" />
          <view class="ts-b"><text class="num ts-v">{{ training.sets }}</text><text class="ts-l">完成组</text></view>
          <view class="ts-div" />
          <view class="ts-b"><text class="num ts-v" :style="{ color: 'var(--macro-cal)' }">{{ training.estKcal }}</text><text class="ts-l">消耗 kcal</text></view>
        </view>
        <text class="train-meta">{{ training.parts }} · {{ training.name }}</text>
      </template>
      <view v-else class="train-empty">
        <text class="te-t">还没有训练记录</text>
        <text class="te-s">吃动结合才有效，动起来打个卡 💪</text>
      </view>
    </view>

    <!-- ③ 餐次卡片 -->
    <text class="sec">今日饮食</text>
    <view class="meals">
      <view v-for="m in meals" :key="m.key" class="card meal">
        <view class="meal-h">
          <view class="meal-l"><text class="meal-emo">{{ m.emoji }}</text><text class="meal-name">{{ m.label }}</text><text class="meal-kcal">{{ m.kcal }} kcal</text></view>
          <view class="meal-add" @tap="recordMeal(m.key)">记录 ›</view>
        </view>
        <view v-if="m.items.length" class="meal-items">
          <view v-for="(it, i) in m.items" :key="i" class="mi">
            <text class="mi-n">{{ it.name }}</text>
            <text class="mi-g">{{ it.grams }}g</text>
            <text class="mi-k">{{ it.kcal }} kcal</text>
          </view>
        </view>
        <text v-else class="meal-empty">还没有记录{{ m.label }}，点右侧“记录”添加。</text>
      </view>
    </view>

    <!-- 一键记录 -->
    <wd-action-sheet v-model="sheet" :actions="recordActions" @select="onRecordPick" cancel-text="取消" />
  </AppPage>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue'
import { onShow } from '@dcloudio/uni-app'
import AppPage from '@/components/AppPage.vue'
import { api } from '@/api'

const today = new Date()
const dateLabel = `${today.getMonth() + 1} 月 ${today.getDate()} 日`
const weekday = '周' + '日一二三四五六'[today.getDay()]

const target = ref(1775)
const macroGoal = { carb: 200, protein: 120, fat: 55 }

// 餐次（演示；onShow 用 api.getJournal 覆盖）
const meals = ref([
  { key: 'breakfast', emoji: '☀️', label: '早餐', kcal: 320, items: [{ name: '燕麦牛奶', grams: 250, kcal: 320 }] },
  { key: 'lunch', emoji: '🌤️', label: '午餐', kcal: 520, items: [{ name: '鸡腿饭', grams: 200, kcal: 520 }] },
  { key: 'dinner', emoji: '🌙', label: '晚餐', kcal: 0, items: [] as Array<{ name: string; grams: number; kcal: number }> },
  { key: 'snack', emoji: '🍎', label: '加餐', kcal: 0, items: [] as Array<{ name: string; grams: number; kcal: number }> }
])
const curMacro = ref({ carb: 120, protein: 78, fat: 40 })
const training = ref({ done: true, volume: 3280, sets: 12, estKcal: 420, parts: '胸 / 三头', name: '推日训练' })

const kcalIn = computed(() => meals.value.reduce((s, m) => s + m.kcal, 0))
const remaining = computed(() => target.value - kcalIn.value)
const pct = computed(() => Math.round((kcalIn.value / target.value) * 100))
const macros = computed(() => [
  { key: 'carb', label: '碳水', color: '#5AC8FA', cur: curMacro.value.carb, goal: macroGoal.carb, pct: Math.round((curMacro.value.carb / macroGoal.carb) * 100) },
  { key: 'protein', label: '蛋白质', color: '#FF375F', cur: curMacro.value.protein, goal: macroGoal.protein, pct: Math.round((curMacro.value.protein / macroGoal.protein) * 100) },
  { key: 'fat', label: '脂肪', color: '#AF52DE', cur: curMacro.value.fat, goal: macroGoal.fat, pct: Math.round((curMacro.value.fat / macroGoal.fat) * 100) }
])


const sheet = ref(false)
const recordActions = [
  { name: '记录饮食', subname: '选择餐次，从食物库添加' },
  { name: '记录训练', subname: '按计划引导，或自定义' }
]
function onRecordPick(e: { index: number }) {
  if (e.index === 0) go('/pages/record/meal-select')
  else go('/pages/record/train-start')
}
function recordMeal(meal: string) { go(`/pages/record/food?meal=${meal}`) }
function go(url: string) { uni.navigateTo({ url }) }

onShow(async () => {
  try {
    const d = api.getJournal ? await api.getJournal(fmt(today)) : null
    if (d && d.summary) {
      const s = d.summary
      target.value = s.target ?? target.value
      if (s.macros) curMacro.value = { carb: s.macros.carbG, protein: s.macros.proteinG, fat: s.macros.fatG }

      // 训练汇总：来自 summary + 训练条目
      const trainItems = (d.items || []).filter((i) => i.kind === 'training')
      training.value = {
        done: trainItems.length > 0,
        volume: s.trainingVolume || 0,
        sets: trainItems.reduce((n, i) => n + (i.training?.sets?.length || 0), 0),
        estKcal: s.estKcalBurn || 0,
        parts: (s.parts || []).join(' / ') || '综合',
        name: trainItems[0]?.title || '今日训练'
      }

      // 饮食按餐次归组
      const byMeal: Record<string, Array<{ name: string; grams: number; kcal: number }>> = { breakfast: [], lunch: [], dinner: [], snack: [] }
      ;(d.items || []).filter((i) => i.kind === 'diet' && i.diet).forEach((i) => {
        const dl = i.diet!
        ;(byMeal[dl.mealType] ||= []).push({ name: dl.foodName, grams: dl.grams, kcal: dl.nutrition.kcal })
      })
      meals.value = meals.value.map((m) => {
        const items = byMeal[m.key] || []
        return { ...m, items, kcal: items.reduce((n, it) => n + it.kcal, 0) }
      })
    }
  } catch { /* 无后端时保留演示数据 */ }
})
function fmt(d: Date) { return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}` }
</script>

<style lang="scss" scoped>
.head { display: flex; align-items: flex-end; justify-content: space-between; margin: 16rpx 4rpx 24rpx; }
.h1 { font-size: 52rpx; font-weight: 700; color: $ink-900; }
.date { display: block; font-size: 26rpx; color: $gray-500; margin-top: 6rpx; }
.pill { background: #fff; box-shadow: $shadow-soft; border-radius: $r-pill; padding: 14rpx 26rpx; font-size: 25rpx; font-weight: 600; color: $gray-600; }

.card { @include card; margin-bottom: 26rpx; }

/* ① 饮食卡 */
.diet { padding: 32rpx; }
.diet-top { display: flex; align-items: center; }
.ring { position: relative; width: 210rpx; height: 210rpx; flex-shrink: 0; }
.ring-svg { width: 100%; height: 100%; }
.ring-c { position: absolute; inset: 0; display: flex; flex-direction: column; align-items: center; justify-content: center; }
.ring-n { font-size: 48rpx; color: $ink-900; }
.ring-l { font-size: 22rpx; color: $gray-500; margin-top: 2rpx; }
.ring-s { font-size: 20rpx; color: $gray-400; margin-top: 6rpx; }
.diet-r { flex: 1; padding-left: 24rpx; }
.dr-cap { font-size: 25rpx; color: $gray-500; }
.dr-big { display: flex; align-items: baseline; gap: 8rpx; margin: 4rpx 0 12rpx; }
.dr-v { font-size: 68rpx; }
.dr-u { font-size: 28rpx; color: $gray-500; font-weight: 600; }
.dr-tags { display: flex; flex-direction: column; gap: 8rpx; align-items: flex-start; }
.tag-blue { font-size: 22rpx; font-weight: 700; color: #2E6FD6; background: $tint-blue; padding: 6rpx 16rpx; border-radius: $r-pill; }
.tag-line { font-size: 22rpx; font-weight: 600; color: $gray-500; }
.dr-hint { display: block; font-size: 24rpx; color: $gray-500; margin-top: 14rpx; }
.hr { height: 1px; background: $hairline; margin: 24rpx 0; }
.macros { display: flex; gap: 24rpx; }
.macro { flex: 1; }
.m-h { display: flex; align-items: baseline; justify-content: space-between; }
.m-l { font-size: 24rpx; font-weight: 700; color: $ink-800; }
.m-p { font-size: 22rpx; color: $gray-500; }
.m-track { height: 10rpx; border-radius: 5rpx; background: $gray-100; margin: 10rpx 0 8rpx; overflow: hidden; }
.m-fill { height: 100%; border-radius: 5rpx; }
.m-v { font-size: 20rpx; color: $gray-400; }

/* ② 训练卡（琥珀调，与饮食绿区分） */
.train { padding: 30rpx 32rpx; border-left: 8rpx solid $macro-cal; background: linear-gradient(100deg, #FCEFD9 0%, #fff 26%); }
.train-h { display: flex; align-items: center; justify-content: space-between; }
.train-t { display: flex; align-items: center; gap: 12rpx; }
.tt-emo { font-size: 36rpx; }
.tt-l { font-size: 32rpx; font-weight: 700; color: $ink-900; }
.train-log { font-size: 25rpx; font-weight: 700; color: #C88A00; }
.train-stats { display: flex; align-items: center; margin-top: 22rpx; }
.ts-b { flex: 1; text-align: center; }
.ts-v { display: block; font-size: 42rpx; }
.ts-l { font-size: 21rpx; color: $gray-500; }
.ts-div { width: 1px; height: 52rpx; background: $hairline; }
.train-meta { display: block; font-size: 23rpx; color: $gray-500; margin-top: 16rpx; }
.train-empty { margin-top: 16rpx; }
.te-t { display: block; font-size: 28rpx; font-weight: 700; color: $ink-800; }
.te-s { display: block; font-size: 24rpx; color: $gray-500; margin-top: 4rpx; }

/* ③ 餐次 */
.sec { display: block; font-size: 30rpx; font-weight: 700; color: $ink-800; margin: 4rpx 4rpx 18rpx; }
.meals { display: flex; flex-direction: column; gap: 22rpx; }
.meal { padding: 26rpx 30rpx; }
.meal-h { display: flex; align-items: center; justify-content: space-between; }
.meal-l { display: flex; align-items: baseline; gap: 12rpx; }
.meal-emo { font-size: 32rpx; }
.meal-name { font-size: 30rpx; font-weight: 700; color: $ink-900; }
.meal-kcal { font-size: 24rpx; color: $gray-500; }
.meal-add { font-size: 25rpx; font-weight: 700; color: $mint-700; }
.meal-items { margin-top: 16rpx; display: flex; flex-direction: column; gap: 10rpx; }
.mi { display: flex; align-items: center; gap: 12rpx; }
.mi-n { flex: 1; font-size: 26rpx; color: $ink-800; font-weight: 600; }
.mi-g { font-size: 22rpx; color: $gray-400; }
.mi-k { font-size: 24rpx; color: $macro-cal; font-weight: 700; }
.meal-empty { display: block; font-size: 24rpx; color: $gray-400; margin-top: 12rpx; }
</style>
