<template>
  <AppPage :scroll="true">
    <view class="nav"><text class="back" @tap="back">‹</text><text class="title">记录训练</text></view>

    <!-- 按计划：选训练日 → 引导 -->
    <view v-if="plan" class="plan">
      <text class="p-cap">按计划训练 · 引导模式</text>
      <text class="p-name">{{ plan.name }}</text>
      <view class="days">
        <view v-for="(d, i) in plan.days" :key="i" :class="['day', i === dayIdx && 'day--on']" @tap="dayIdx = i">{{ d.name }}</view>
      </view>
    </view>

    <view v-if="plan" class="card">
      <view class="c-h">
        <text class="c-t">{{ plan.days[dayIdx].name }} · 今日动作</text>
        <text class="c-s">{{ preview.length }} 个 · 来自动作库</text>
      </view>
      <view v-for="(e, i) in preview" :key="i" class="row">
        <text class="r-i">{{ i + 1 }}</text>
        <text class="r-n">{{ e.name }}</text>
        <text class="r-m">{{ e.sets }}组 × {{ e.reps }}{{ e.unit || '次' }}{{ e.weight ? ' · ' + e.weight + 'kg' : '' }}</text>
      </view>
      <wd-button type="success" block custom-class="start" @click="startPlan">开始引导训练 →</wd-button>
      <text class="tip">逐组引导，完成即自动保存到云端，中途断开不丢记录</text>
    </view>

    <!-- 自定义 -->
    <view class="card custom">
      <text class="cu-t">✏️ 自定义训练</text>
      <text class="cu-s">自由选择动作、录入组数与重量</text>
      <wd-button plain block custom-class="cu-btn" @click="startCustom">自由记录</wd-button>
    </view>
  </AppPage>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue'
import { onLoad } from '@dcloudio/uni-app'
import AppPage from '@/components/AppPage.vue'
import { buildWorkout } from '@/data/exercises'
import { api } from '@/api'
import type { TrainingPlan } from '@/api/types'

// 演示计划；有后端时用启用中的训练计划覆盖。
const plan = ref<TrainingPlan | null>({
  id: 't-sys-3', name: '三分化 · 推/拉/腿', split: '三分化', ownership: 'system',
  days: [ { name: '推 · Push', parts: ['胸', '肩', '手臂'] }, { name: '拉 · Pull', parts: ['背', '手臂'] }, { name: '腿 · Legs', parts: ['腿', '核心'] } ]
})
const dayIdx = ref(0)
const preview = computed(() => plan.value ? buildWorkout(plan.value.days[dayIdx.value].parts) : [])

onLoad(async () => {
  try {
    const mine = await api.getMyTrainingPlans()
    const active = mine.items.find((p) => p.id === mine.activeTrainingPlanId)
    if (active) plan.value = active
  } catch { /* 保留演示 */ }
})

function startPlan() {
  const parts = plan.value!.days[dayIdx.value].parts.join(',')
  uni.navigateTo({ url: `/pages/record/guided?parts=${encodeURIComponent(parts)}&name=${encodeURIComponent(plan.value!.name)}` })
}
function startCustom() {
  uni.navigateTo({ url: `/pages/record/guided?parts=${encodeURIComponent('胸')}&name=${encodeURIComponent('自定义训练')}` })
}
function back() { uni.navigateBack() }
</script>

<style lang="scss" scoped>
.nav { display: flex; align-items: center; gap: 10rpx; padding: 8rpx 0 4rpx; }
.back { font-size: 52rpx; color: $ink-900; line-height: 1; }
.title { font-size: 42rpx; font-weight: 700; color: $ink-900; }

.plan { border-radius: $r-card; padding: 34rpx; margin: 24rpx 0 26rpx; color: #fff; background: linear-gradient(150deg, $mint-300 0%, $mint-600 100%); box-shadow: $shadow-raised; }
.p-cap { font-size: 24rpx; font-weight: 700; opacity: 0.92; }
.p-name { display: block; font-size: 42rpx; font-weight: 800; margin-top: 10rpx; }
.days { display: flex; flex-wrap: wrap; gap: 14rpx; margin-top: 24rpx; }
.day { font-size: 25rpx; font-weight: 700; padding: 12rpx 26rpx; border-radius: $r-pill; background: rgba(255,255,255,.2); color: #fff; }
.day--on { background: #fff; color: $mint-700; }

.card { @include card; padding: 30rpx; margin-bottom: 26rpx; }
.c-h { display: flex; align-items: center; justify-content: space-between; margin-bottom: 12rpx; }
.c-t { font-size: 28rpx; font-weight: 700; color: $ink-900; }
.c-s { font-size: 23rpx; color: $gray-500; }
.row { display: flex; align-items: center; gap: 18rpx; padding: 18rpx 0; border-top: 1px solid $hairline; }
.row:first-of-type { border-top: none; }
.r-i { width: 40rpx; font-size: 24rpx; font-weight: 700; color: $gray-400; }
.r-n { flex: 1; font-size: 28rpx; font-weight: 600; color: $ink-900; }
.r-m { font-size: 23rpx; color: $gray-500; }
:deep(.start) { margin-top: 20rpx; }
.tip { display: block; text-align: center; font-size: 22rpx; color: $gray-400; margin-top: 16rpx; }
.custom { display: flex; flex-direction: column; }
.cu-t { font-size: 30rpx; font-weight: 700; color: $ink-900; }
.cu-s { font-size: 24rpx; color: $gray-500; margin: 6rpx 0 18rpx; }
</style>
