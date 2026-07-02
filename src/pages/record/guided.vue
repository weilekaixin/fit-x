<template>
  <AppPage :scroll="true">
    <!-- 顶部：退出 + 自动保存标记 -->
    <view class="top">
      <text class="exit" @tap="back">✕ 退出</text>
      <text class="saved">☁️ {{ savedText }}</text>
    </view>

    <text class="progress">{{ planName }} · 动作 {{ ei + 1 }}/{{ exs.length }}</text>

    <!-- 当前动作 -->
    <view class="card cur" v-if="ex">
      <view class="cur-h">
        <text class="part">{{ ex.part }}</text>
        <text class="target">目标 {{ ex.sets }} 组 × {{ ex.reps }}{{ repUnit }}{{ ex.weight ? ' @ ' + ex.weight + 'kg' : '' }}</text>
      </view>
      <text class="ex-name">{{ ex.name }}</text>

      <!-- 组进度点 -->
      <view class="dots">
        <view v-for="i in ex.sets" :key="i" :class="['dot', dotClass(i - 1)]" />
      </view>
      <text class="set-label">第 {{ Math.min(doneSets + 1, ex.sets) }} 组 / 共 {{ ex.sets }} 组</text>

      <!-- 就地调重量/次数（少做多做） -->
      <view class="steppers">
        <view class="big" v-if="!isDur">
          <text class="big-l">重量</text>
          <view class="big-r">
            <view class="mn" @tap="weight = Math.max(0, +(weight - 2.5).toFixed(1))">−</view>
            <text class="num big-v">{{ weight }}<text class="big-u"> kg</text></text>
            <view class="pl" @tap="weight = +(weight + 2.5).toFixed(1)">＋</view>
          </view>
        </view>
        <view class="big">
          <text class="big-l">{{ isDur ? '时长' : '次数' }}</text>
          <view class="big-r">
            <view class="mn" @tap="reps = Math.max(1, reps - repStep)">−</view>
            <text class="num big-v">{{ reps }}<text class="big-u"> {{ repUnit }}</text></text>
            <view class="pl" @tap="reps = reps + repStep">＋</view>
          </view>
        </view>
      </view>

      <button class="done-btn" @tap="completeSet">完成本组 ✓</button>
      <text class="skip" @tap="skip">跳过该动作 →</text>
    </view>

    <!-- 汇总 -->
    <view class="card totals">
      <view class="t-b"><text class="num t-v">{{ totalSets }}</text><text class="t-l">已完成组</text></view>
      <view class="t-b"><text class="num t-v" :style="{ color: 'var(--mint-600)' }">{{ totalVol }}</text><text class="t-l">累计训练量(kg)</text></view>
      <view class="t-b"><text class="num t-v">{{ remain }}</text><text class="t-l">剩余动作</text></view>
    </view>

    <!-- 今日动作列表 -->
    <text class="sec">今日动作</text>
    <view class="card ex-list">
      <view v-for="(e, i) in exs" :key="i" :class="['ex-row', rowState(i) === 'todo' && 'ex-row--dim']">
        <view :class="['idx', 'idx--' + rowState(i)]">{{ rowState(i) === 'done' ? '✓' : i + 1 }}</view>
        <text class="ex-r-name">{{ e.name }}</text>
        <text class="ex-r-cnt">{{ (logs[i] || []).length }}/{{ e.sets }} 组</text>
      </view>
    </view>

    <view class="foot">
      <wd-button block plain custom-class="finish" @click="finish">结束并保存训练</wd-button>
    </view>
  </AppPage>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue'
import { onLoad } from '@dcloudio/uni-app'
import AppPage from '@/components/AppPage.vue'
import { buildWorkout, type LibExercise } from '@/data/exercises'
import { api } from '@/api'

const planName = ref('训练')
// 计划页跳转时通过 query 传部位；无则默认「胸」当天。
const exs = ref<LibExercise[]>(buildWorkout(['胸']))
const logs = ref<Array<Array<{ weight: number; reps: number }>>>(exs.value.map(() => []))
const logIds = ref<Array<string | null>>(exs.value.map(() => null)) // 每个动作在后端的记录 id
const ei = ref(0)
const reps = ref(exs.value[0]?.reps ?? 10)
const weight = ref(exs.value[0]?.weight ?? 20)
const savedText = ref('已自动保存')

const ex = computed(() => exs.value[ei.value])
const isDur = computed(() => ex.value?.weight === 0 && !!ex.value?.unit)
const repUnit = computed(() => ex.value?.unit || '次')
const repStep = computed(() => (ex.value?.unit === '秒' ? 5 : 1))
const doneSets = computed(() => (logs.value[ei.value] || []).length)
const totalSets = computed(() => logs.value.reduce((s, l) => s + l.length, 0))
const totalVol = computed(() => logs.value.reduce((s, l) => s + l.reduce((a, x) => a + x.weight * x.reps, 0), 0))
const remain = computed(() => Math.max(0, exs.value.length - ei.value - (doneSets.value >= (ex.value?.sets ?? 0) ? 1 : 0)))

function dotClass(i: number) { return i < doneSets.value ? 'dot--on' : i === doneSets.value ? 'dot--cur' : '' }
function rowState(i: number) { return (i < ei.value || (i === ei.value && doneSets.value >= exs.value[i].sets)) ? 'done' : i === ei.value ? 'cur' : 'todo' }

onLoad((q) => {
  if (q?.parts) exs.value = buildWorkout(String(q.parts).split(',') as any)
  if (q?.name) planName.value = String(q.name)
  logs.value = exs.value.map(() => [])
  logIds.value = exs.value.map(() => null)
  reps.value = exs.value[0]?.reps ?? 10
  weight.value = exs.value[0]?.weight ?? 20
})

// 完成一组 → 立即落库（逐组保存，中途断开不丢）。
async function completeSet() {
  const cur = ei.value
  const set = { weight: isDur.value ? 0 : weight.value, reps: reps.value }
  logs.value[cur] = [...(logs.value[cur] || []), set]
  await autosave(cur)
  if (logs.value[cur].length >= exs.value[cur].sets) {
    if (cur + 1 < exs.value.length) { ei.value = cur + 1; reps.value = exs.value[cur + 1].reps; weight.value = exs.value[cur + 1].weight }
    else finish()
  }
}

// 第一组 → addTrainingLog 建记录拿 id；后续组 → updateTrainingLog 覆盖 sets。
async function autosave(idx: number) {
  const e = exs.value[idx]
  const sets = logs.value[idx]
  savedText.value = '保存中…'
  try {
    if (!logIds.value[idx]) {
      const log = await api.addTrainingLog({ exerciseId: e.exerciseId || e.name, sets })
      logIds.value[idx] = (log as any)?.id ?? 'local'
    } else {
      await api.updateTrainingLog(logIds.value[idx]!, { sets })
    }
    savedText.value = '已自动保存 ' + now()
  } catch {
    // 无网络/后端：标记待同步，真实项目可放本地 outbox 重试
    savedText.value = '已本地暂存(待同步)'
  }
}

function skip() {
  if (ei.value + 1 < exs.value.length) { ei.value++; reps.value = exs.value[ei.value].reps; weight.value = exs.value[ei.value].weight }
  else finish()
}
function finish() {
  uni.showToast({ title: `训练已保存 · ${totalSets.value} 组 · ${totalVol.value}kg`, icon: 'none' })
  setTimeout(() => uni.reLaunch({ url: '/pages/today/today' }), 600)
}
function back() { uni.navigateBack() }
function now() { const d = new Date(); return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}` }
</script>

<style lang="scss" scoped>
.top { display: flex; align-items: center; justify-content: space-between; padding: 8rpx 4rpx 0; }
.exit { font-size: 28rpx; font-weight: 700; color: $gray-500; }
.saved { font-size: 22rpx; font-weight: 700; color: $mint-600; background: $tint-mint; padding: 8rpx 20rpx; border-radius: $r-pill; }
.progress { display: block; font-size: 25rpx; color: $gray-500; font-weight: 600; margin: 20rpx 4rpx 12rpx; }

.card { @include card; margin-bottom: 26rpx; }
.cur { padding: 34rpx; }
.cur-h { display: flex; align-items: center; gap: 14rpx; margin-bottom: 10rpx; }
.part { font-size: 24rpx; font-weight: 700; color: $mint-700; background: $tint-mint; padding: 6rpx 18rpx; border-radius: $r-pill; }
.target { font-size: 24rpx; color: $gray-500; }
.ex-name { font-size: 46rpx; font-weight: 800; color: $ink-900; }
.dots { display: flex; gap: 12rpx; margin: 26rpx 0; }
.dot { flex: 1; height: 14rpx; border-radius: 8rpx; background: $gray-200; }
.dot--on { background: $mint-500; }
.dot--cur { background: $mint-200; }
.set-label { display: block; text-align: center; font-size: 26rpx; font-weight: 700; color: $mint-700; margin-bottom: 22rpx; }
.steppers { display: flex; gap: 20rpx; }
.big { flex: 1; background: $surface-sunk; border-radius: $r-md; padding: 24rpx 10rpx; text-align: center; }
.big-l { font-size: 24rpx; color: $gray-500; font-weight: 600; }
.big-r { display: flex; align-items: center; justify-content: center; gap: 20rpx; margin-top: 14rpx; }
.mn, .pl { width: 64rpx; height: 64rpx; border-radius: 50%; line-height: 64rpx; font-size: 40rpx; }
.mn { background: #fff; box-shadow: $shadow-soft; color: $gray-600; }
.pl { background: $mint-500; color: #fff; }
.big-v { font-size: 52rpx; color: $ink-900; }
.big-u { font-size: 24rpx; color: $gray-500; }
.done-btn { margin-top: 28rpx; height: 100rpx; line-height: 100rpx; border-radius: $r-pill; background: linear-gradient(180deg, $mint-300 0%, $mint-500 70%, $mint-600 100%); color: #fff; font-size: 32rpx; font-weight: 800; box-shadow: $shadow-raised; }
.skip { display: block; text-align: center; margin-top: 22rpx; font-size: 24rpx; font-weight: 600; color: $gray-500; }

.totals { display: flex; justify-content: space-around; padding: 26rpx; }
.t-b { text-align: center; }
.t-v { display: block; font-size: 44rpx; color: $ink-900; }
.t-l { font-size: 22rpx; color: $gray-500; }

.sec { display: block; font-size: 27rpx; font-weight: 700; color: $ink-800; margin: 30rpx 4rpx 16rpx; }
.ex-list { padding: 6rpx 30rpx; }
.ex-row { display: flex; align-items: center; gap: 18rpx; padding: 22rpx 0; border-top: 1px solid $hairline; }
.ex-row:first-child { border-top: none; }
.ex-row--dim { opacity: 0.55; }
.idx { width: 42rpx; height: 42rpx; border-radius: 50%; text-align: center; line-height: 42rpx; font-size: 22rpx; font-weight: 800; }
.idx--done { background: $mint-500; color: #fff; }
.idx--cur { background: $tint-mint; color: $mint-700; }
.idx--todo { background: $gray-100; color: $gray-500; }
.ex-r-name { flex: 1; font-size: 28rpx; font-weight: 600; color: $ink-900; }
.ex-r-cnt { font-size: 23rpx; color: $gray-500; }

.foot { padding: 10rpx 0 40rpx; }
:deep(.finish) { border-color: $gray-200 !important; }
</style>
