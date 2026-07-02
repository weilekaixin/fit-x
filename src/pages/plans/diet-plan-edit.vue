<template>
  <AppPage :scroll="true">
    <view class="nav"><text class="back" @tap="back">‹</text><text class="title">{{ isNew ? '新建饮食计划' : '编辑饮食计划' }}</text></view>

    <view class="card">
      <text class="lab">计划名称</text>
      <input class="fld" v-model="name" placeholder="如：减脂碳循环" placeholder-class="ph" />
      <text class="lab lab-m">饮食模式</text>
      <view class="segs">
        <view v-for="m in MODES" :key="m" :class="['seg', mode === m && 'seg--on']" @tap="mode = m">{{ m }}</view>
      </view>
    </view>

    <!-- 均衡 / 16+8：单套目标 -->
    <view v-if="mode === '均衡' || mode === '16+8'" class="card">
      <text class="sec">每日目标</text>
      <Stepper label="热量" unit="kcal" :step="50" v-model="target.kcal" />
      <Stepper label="碳水" unit="g" :step="5" v-model="target.carbG" />
      <Stepper label="蛋白质" unit="g" :step="5" v-model="target.proteinG" />
      <Stepper label="脂肪" unit="g" :step="5" v-model="target.fatG" />
      <template v-if="mode === '16+8'">
        <text class="lab lab-m">进食窗口</text>
        <view class="window">
          <input class="w-fld" v-model="win.start" placeholder="12:00" placeholder-class="ph" />
          <text class="w-sep">至</text>
          <input class="w-fld" v-model="win.end" placeholder="20:00" placeholder-class="ph" />
        </view>
      </template>
    </view>

    <!-- 碳循环：高/中/低 三日型 -->
    <view v-else-if="mode === '碳循环'" class="cycle">
      <view v-for="(c, i) in cycle" :key="i" class="card cyc">
        <view class="cyc-h"><text class="cyc-t" :style="{ color: cycColor(i) }">{{ c.label }}</text></view>
        <Stepper label="热量" unit="kcal" :step="50" v-model="c.kcal" />
        <Stepper label="碳水" unit="g" :step="10" v-model="c.carb" />
        <Stepper label="蛋白" unit="g" :step="5" v-model="c.protein" />
        <Stepper label="脂肪" unit="g" :step="5" v-model="c.fat" />
        <text class="cyc-days">适用：{{ c.days.join('、') }}</text>
      </view>
    </view>

    <!-- 自定义：按餐 -->
    <view v-else class="cycle">
      <view class="sec-row"><text class="sec">自定义餐单</text><text class="sec-add" @tap="addMeal">＋ 加一餐</text></view>
      <view v-for="(ml, i) in customMeals" :key="i" class="card">
        <view class="cyc-h"><input class="ml-name" v-model="ml.name" placeholder="餐名，如 早餐" placeholder-class="ph" /><text v-if="customMeals.length > 1" class="d-del" @tap="customMeals.splice(i, 1)">删除</text></view>
        <Stepper label="热量" unit="kcal" :step="50" v-model="ml.kcal" />
      </view>
    </view>

    <view class="card share">
      <view class="sh-i"><text class="sh-t">分享到社区</text><text class="sh-s">公开后其他人可搜索并复制</text></view>
      <wd-switch v-model="shareCommunity" active-color="#34C759" size="22px" />
    </view>

    <view class="foot">
      <wd-button plain custom-class="f-cancel" @click="back">取消</wd-button>
      <wd-button type="success" custom-class="f-save" :loading="saving" @click="save">{{ isNew ? '创建并启用' : '保存修改' }}</wd-button>
    </view>
  </AppPage>
</template>

<script setup lang="ts">
import { ref, h } from 'vue'
import { onLoad } from '@dcloudio/uni-app'
import AppPage from '@/components/AppPage.vue'
import { api } from '@/api'
import type { DietPlan } from '@/api/types'

// 轻量 stepper（内联函数式组件，避免额外文件）
const Stepper = (props: any, { emit }: any) => h('view', { class: 'stp' }, [
  h('text', { class: 'stp-l' }, props.label),
  h('view', { class: 'stp-c' }, [
    h('view', { class: 'stp-b', onClick: () => emit('update:modelValue', Math.max(0, props.modelValue - props.step)) }, '−'),
    h('text', { class: 'stp-v num' }, `${props.modelValue}`),
    h('text', { class: 'stp-u' }, props.unit),
    h('view', { class: 'stp-b stp-plus', onClick: () => emit('update:modelValue', props.modelValue + props.step) }, '＋')
  ])
])
;(Stepper as any).props = ['label', 'unit', 'step', 'modelValue']

const MODES = ['均衡', '碳循环', '16+8', '自定义']
const isNew = ref(true)
const planId = ref('')
const name = ref('')
const mode = ref('均衡')
const target = ref({ kcal: 1775, carbG: 200, proteinG: 120, fatG: 55 })
const win = ref({ start: '12:00', end: '20:00' })
const cycle = ref([
  { label: '高碳日', kcal: 2100, carb: 280, protein: 150, fat: 50, days: ['周一', '周四'] },
  { label: '中碳日', kcal: 1800, carb: 180, protein: 140, fat: 55, days: ['周二', '周五', '周日'] },
  { label: '低碳日', kcal: 1500, carb: 90, protein: 150, fat: 60, days: ['周三', '周六'] }
])
const customMeals = ref([{ name: '早餐', kcal: 400 }, { name: '午餐', kcal: 600 }, { name: '晚餐', kcal: 500 }])
const shareCommunity = ref(false)
const saving = ref(false)

onLoad(async (o) => {
  if (o?.id) {
    isNew.value = false; planId.value = o.id
    try {
      const mine = await api.getMyDietPlans()
      const p: any = mine.items.find((x) => x.id === o.id)
      if (p) {
        name.value = p.name; mode.value = p.mode; shareCommunity.value = p.ownership === 'community'
        if (p.target) target.value = p.target
        if (p.eatingWindow) win.value = p.eatingWindow
        if (p.cycle) cycle.value = p.cycle
        if (p.meals) customMeals.value = p.meals
      }
    } catch { /* demo */ }
  }
})

function cycColor(i: number) { return ['#FF9F0A', '#34C759', '#5AC8FA'][i] || '#34C759' }
function addMeal() { customMeals.value.push({ name: `第 ${customMeals.value.length + 1} 餐`, kcal: 300 }) }

async function save() {
  if (!name.value.trim()) { uni.showToast({ title: '请填写计划名称', icon: 'none' }); return }
  saving.value = true
  const plan: any = { id: planId.value || undefined, name: name.value.trim(), mode: mode.value, ownership: 'custom', isCommunity: shareCommunity.value }
  if (mode.value === '碳循环') plan.cycle = cycle.value
  else if (mode.value === '自定义') { plan.meals = customMeals.value; plan.target = { kcal: customMeals.value.reduce((s, m) => s + m.kcal, 0), carbG: 0, proteinG: 0, fatG: 0 } }
  else { plan.target = target.value; if (mode.value === '16+8') plan.eatingWindow = win.value }
  try {
    const saved = await api.saveDietPlan(plan as DietPlan)
    if (isNew.value && saved?.id) await api.activateDietPlan(saved.id)
  } catch { /* demo */ }
  saving.value = false
  uni.showToast({ title: isNew.value ? '已创建并启用 🎯' : '已保存', icon: 'none' })
  setTimeout(() => uni.navigateBack(), 500)
}
function back() { uni.navigateBack() }
</script>

<style lang="scss" scoped>
.nav { display: flex; align-items: center; gap: 10rpx; padding: 8rpx 0 16rpx; }
.back { font-size: 52rpx; color: $ink-900; } .title { font-size: 42rpx; font-weight: 700; color: $ink-900; }

.card { @include card; padding: 30rpx; margin-bottom: 24rpx; }
.lab { display: block; font-size: 26rpx; font-weight: 700; color: $ink-800; margin-bottom: 12rpx; }
.lab-m { margin-top: 26rpx; }
.fld { background: $surface-sunk; border-radius: $r-md; height: 84rpx; padding: 0 24rpx; font-size: 28rpx; color: $ink-900; }
.ph { color: $gray-400; }
.segs { display: flex; gap: 12rpx; }
.seg { flex: 1; text-align: center; line-height: 74rpx; border-radius: $r-md; background: $surface-sunk; color: $gray-600; font-size: 25rpx; font-weight: 700; }
.seg--on { background: $tint-mint; color: $mint-700; box-shadow: inset 0 0 0 2rpx $mint-300; }
.sec { display: block; font-size: 30rpx; font-weight: 700; color: $ink-900; margin-bottom: 8rpx; }
.sec-row { display: flex; align-items: center; justify-content: space-between; margin: 6rpx 4rpx 16rpx; }
.sec-add { font-size: 26rpx; font-weight: 700; color: $mint-700; }

/* stepper */
:deep(.stp) { display: flex; align-items: center; justify-content: space-between; padding: 18rpx 0; border-top: 1px solid $hairline; }
:deep(.stp:first-of-type) { border-top: none; }
:deep(.stp-l) { font-size: 28rpx; font-weight: 600; color: $ink-800; }
:deep(.stp-c) { display: flex; align-items: center; gap: 18rpx; }
:deep(.stp-b) { width: 60rpx; height: 60rpx; line-height: 56rpx; text-align: center; border-radius: 50%; background: $surface-sunk; color: $gray-600; font-size: 34rpx; }
:deep(.stp-plus) { background: $mint-500; color: #fff; }
:deep(.stp-v) { min-width: 96rpx; text-align: center; font-size: 34rpx; color: $ink-900; }
:deep(.stp-u) { font-size: 22rpx; color: $gray-500; margin-left: -10rpx; }

.window { display: flex; align-items: center; gap: 18rpx; }
.w-fld { flex: 1; text-align: center; background: $surface-sunk; border-radius: $r-md; height: 84rpx; font-size: 30rpx; font-weight: 700; color: $ink-900; }
.w-sep { font-size: 24rpx; color: $gray-500; }

.cycle { display: flex; flex-direction: column; }
.cyc { padding: 24rpx 30rpx; }
.cyc-h { display: flex; align-items: center; justify-content: space-between; margin-bottom: 6rpx; }
.cyc-t { font-size: 30rpx; font-weight: 800; }
.cyc-days { display: block; font-size: 22rpx; color: $gray-500; margin-top: 12rpx; }
.ml-name { flex: 1; font-size: 30rpx; font-weight: 700; color: $ink-900; background: $surface-sunk; border-radius: $r-sm; height: 72rpx; padding: 0 20rpx; }
.d-del { font-size: 24rpx; color: $macro-protein; font-weight: 600; }

.share { display: flex; align-items: center; justify-content: space-between; }
.sh-t { display: block; font-size: 30rpx; font-weight: 700; color: $ink-900; }
.sh-s { display: block; font-size: 23rpx; color: $gray-500; margin-top: 4rpx; }

.foot { display: flex; gap: 20rpx; padding: 10rpx 0 40rpx; }
:deep(.f-cancel) { flex: 1; }
:deep(.f-save) { flex: 1.6; }
</style>
