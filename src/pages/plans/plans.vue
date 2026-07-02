<template>
  <AppPage tab="plan" @record="go('/pages/record/train-start')">
    <view class="nav"><text class="h1">我的计划</text></view>
    <text class="hint">设置训练与饮食计划，一键启用；同一时间各启用一个</text>

    <!-- 分段 -->
    <view class="seg">
      <view :class="['seg-i', seg === 'training' && 'seg-i--on']" @tap="seg = 'training'">训练计划</view>
      <view :class="['seg-i', seg === 'diet' && 'seg-i--on']" @tap="seg = 'diet'">饮食计划</view>
    </view>

    <!-- 启用中 -->
    <view class="active">
      <view class="a-h">
        <text class="a-cap">{{ seg === 'training' ? '当前训练计划' : '当前饮食计划' }}</text>
        <text class="a-badge">启用中</text>
      </view>
      <template v-if="activePlan">
        <text class="a-name">{{ activePlan.name }}</text>
        <text class="a-meta">{{ meta(activePlan) }}</text>
      </template>
      <text v-else class="a-empty">还没有启用{{ seg === 'training' ? '训练' : '饮食' }}计划，从下方选一个开启吧</text>
    </view>

    <!-- 我的计划 -->
    <text class="sec">我的计划</text>
    <view v-if="mine.length" class="list">
      <view v-for="p in mine" :key="p.id" class="card row" :style="rowBorder(p)">
        <view class="r-i" @tap="openPlan(p)">
          <text class="r-name">{{ p.name }}</text>
          <text class="r-meta">{{ meta(p) }}</text>
        </view>
        <view :class="['r-btn', p.id === activeId && 'r-btn--on']" @tap="enable(p)">{{ p.id === activeId ? '启用中' : '启用' }}</view>
      </view>
    </view>
    <view v-else class="card empty">还没有自己的计划，点下方新建，或从系统预设启用/复制。</view>

    <!-- 系统预设 -->
    <text class="sec">系统预设 · 所有人通用</text>
    <view class="list">
      <view v-for="p in presets" :key="p.id" class="card row" :style="rowBorder(p)">
        <view class="r-i" @tap="openPlan(p)">
          <view class="r-name-row">
            <text class="r-name">{{ p.name }}</text>
            <text v-if="p.ownership === 'community'" class="tag-com">社区</text>
          </view>
          <text class="r-meta">{{ meta(p) }}{{ p.author ? ' · ' + p.author : '' }}</text>
        </view>
        <view :class="['r-btn', p.id === activeId && 'r-btn--on']" @tap="enable(p)">{{ p.id === activeId ? '启用中' : '启用' }}</view>
      </view>
    </view>

    <view class="create" @tap="createPlan">＋ 新建{{ seg === 'training' ? '训练' : '饮食' }}计划</view>
  </AppPage>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue'
import AppPage from '@/components/AppPage.vue'
import { api } from '@/api'
import type { TrainingPlan, DietPlan } from '@/api/types'

const seg = ref<'training' | 'diet'>('training')

// 演示数据（真实项目 onLoad 用 api.getMy*Plans / get*Presets 覆盖）
const trainingMine = ref<TrainingPlan[]>([])
const dietMine = ref<DietPlan[]>([])
const trainingPresets = ref<TrainingPlan[]>([
  { id: 't-sys-3', name: '三分化 · 推/拉/腿', split: '三分化', ownership: 'system', days: [ { name: '推', parts: ['胸', '肩', '手臂'] }, { name: '拉', parts: ['背', '手臂'] }, { name: '腿', parts: ['腿', '核心'] } ] },
  { id: 't-sys-5', name: '五分化 · 胸背腿肩臂', split: '五分化', ownership: 'system', days: [ { name: '胸', parts: ['胸'] }, { name: '背', parts: ['背'] }, { name: '腿', parts: ['腿'] }, { name: '肩', parts: ['肩'] }, { name: '手臂', parts: ['手臂'] } ] },
  { id: 't-com-1', name: '阿诺德六分化', split: '自定义', ownership: 'community', author: '社区 · 老铁健身', days: [ { name: '胸背A', parts: ['胸', '背'] }, { name: '肩臂A', parts: ['肩', '手臂'] }, { name: '腿A', parts: ['腿', '核心'] }, { name: '胸背B', parts: ['胸', '背'] }, { name: '肩臂B', parts: ['肩', '手臂'] }, { name: '腿B', parts: ['腿'] } ] }
])
const dietPresets = ref<DietPlan[]>([
  { id: 'd-sys-balance', name: '均衡饮食', mode: '均衡', ownership: 'system', target: { kcal: 1775, carbG: 200, proteinG: 120, fatG: 55 } },
  { id: 'd-sys-carb', name: '碳循环 · 高/中/低', mode: '碳循环', ownership: 'system', cycle: [ { label: '高碳', kcal: 2100, carb: 280, protein: 150, fat: 50, days: ['周一', '周四'] }, { label: '中碳', kcal: 1800, carb: 180, protein: 140, fat: 55, days: ['周二', '周五', '周日'] }, { label: '低碳', kcal: 1500, carb: 90, protein: 150, fat: 60, days: ['周三', '周六'] } ] },
  { id: 'd-sys-168', name: '16+8 轻断食', mode: '16+8', ownership: 'system', eatingWindow: { start: '12:00', end: '20:00' }, target: { kcal: 1700, carbG: 170, proteinG: 130, fatG: 55 } }
])
const activeTraining = ref('t-sys-3')
const activeDiet = ref('d-sys-balance')

const isTrain = computed(() => seg.value === 'training')
const mine = computed<any[]>(() => (isTrain.value ? trainingMine.value : dietMine.value))
const presets = computed<any[]>(() => (isTrain.value ? trainingPresets.value : dietPresets.value))
const activeId = computed(() => (isTrain.value ? activeTraining.value : activeDiet.value))
const activePlan = computed<any>(() => [...mine.value, ...presets.value].find((p) => p.id === activeId.value))

function meta(p: any) {
  if (isTrain.value) {
    const parts = [...new Set(p.days.flatMap((d: any) => d.parts))].join('/')
    return `${p.split} · ${p.days.length} 个训练日 · ${parts}`
  }
  if (p.mode === '碳循环') return `碳循环 · 高${p.cycle[0].kcal}/低${p.cycle[p.cycle.length - 1].kcal} kcal`
  if (p.mode === '16+8') return `16+8 · 进食 ${p.eatingWindow.start}–${p.eatingWindow.end} · ${p.target.kcal} kcal`
  if (p.mode === '自定义') return `自定义餐单 · ${p.meals?.length || 0} 餐`
  return `${p.mode} · ${p.target.kcal} kcal / 碳${p.target.carbG} 蛋${p.target.proteinG} 脂${p.target.fatG}`
}
function rowBorder(p: any) { return p.id === activeId.value ? 'border:3rpx solid #6FD693;' : 'border:3rpx solid transparent;' }

async function enable(p: any) {
  if (isTrain.value) { activeTraining.value = p.id; try { await api.activateTrainingPlan(p.id) } catch {} ; toast('训练计划已启用 💪') }
  else { activeDiet.value = p.id; try { await api.activateDietPlan(p.id) } catch {} ; toast('饮食计划已启用 · 今日目标已更新 🎯') }
}
function openPlan(p: any) {
  const type = isTrain.value ? 'train' : 'diet'
  if (p.ownership !== 'custom') { toast('系统/社区计划只读，点「启用」使用，或复制后编辑'); return }
  uni.navigateTo({ url: `/pages/plans/${type}-plan-edit?id=${p.id}` })
}
function createPlan() {
  const type = isTrain.value ? 'train' : 'diet'
  uni.navigateTo({ url: `/pages/plans/${type}-plan-edit` })
}
function toast(t: string) { uni.showToast({ title: t, icon: 'none' }) }
function go(url: string) { uni.navigateTo({ url }) }
</script>

<style lang="scss" scoped>
.nav { padding: 16rpx 4rpx 8rpx; }
.h1 { font-size: 52rpx; font-weight: 700; color: $ink-900; }
.hint { display: block; font-size: 25rpx; color: $gray-500; margin: 0 4rpx 20rpx; }

.seg { display: flex; background: $surface-sunk; border-radius: $r-pill; padding: 6rpx; margin-bottom: 24rpx; }
.seg-i { flex: 1; text-align: center; line-height: 72rpx; font-size: 28rpx; font-weight: 700; color: $gray-500; border-radius: $r-pill; }
.seg-i--on { background: #fff; color: $mint-700; box-shadow: $shadow-soft; }

.active { border-radius: $r-card; padding: 34rpx; color: #fff; background: linear-gradient(150deg, $mint-300 0%, $mint-600 100%); box-shadow: $shadow-raised; }
.a-h { display: flex; align-items: center; justify-content: space-between; }
.a-cap { font-size: 24rpx; font-weight: 700; letter-spacing: 0.04em; opacity: .92; }
.a-badge { font-size: 21rpx; font-weight: 700; background: rgba(255,255,255,.22); padding: 5rpx 18rpx; border-radius: $r-pill; }
.a-name { display: block; font-size: 44rpx; font-weight: 800; margin-top: 14rpx; }
.a-meta { display: block; font-size: 25rpx; opacity: .92; margin-top: 10rpx; }
.a-empty { display: block; font-size: 28rpx; opacity: .95; margin-top: 16rpx; }

.sec { display: block; font-size: 28rpx; font-weight: 700; color: $ink-800; margin: 32rpx 4rpx 16rpx; }
.list { display: flex; flex-direction: column; gap: 20rpx; }
.card { @include card; }
.row { display: flex; align-items: center; gap: 20rpx; padding: 26rpx 30rpx; }
.r-i { flex: 1; min-width: 0; }
.r-name-row { display: flex; align-items: center; gap: 12rpx; }
.r-name { font-size: 30rpx; font-weight: 700; color: $ink-900; }
.tag-com { font-size: 20rpx; font-weight: 700; color: $mint-700; background: $tint-mint; padding: 3rpx 12rpx; border-radius: $r-pill; }
.r-meta { display: block; font-size: 23rpx; color: $gray-500; margin-top: 4rpx; }
.r-btn { flex-shrink: 0; padding: 14rpx 32rpx; border-radius: $r-pill; background: #fff; box-shadow: $shadow-soft; color: $gray-600; font-size: 26rpx; font-weight: 700; }
.r-btn--on { background: $tint-mint; color: $mint-700; box-shadow: none; }
.empty { padding: 40rpx 30rpx; text-align: center; font-size: 26rpx; color: $gray-500; }

.create { margin-top: 30rpx; height: 100rpx; line-height: 100rpx; text-align: center; border-radius: $r-pill; border: 3rpx dashed $mint-300; background: $tint-mint; color: $mint-700; font-size: 30rpx; font-weight: 700; }
</style>
