<template>
  <AppPage :scroll="true">
    <view class="nav"><text class="back" @tap="back">‹</text><text class="title">{{ isNew ? '新建训练计划' : '编辑训练计划' }}</text></view>

    <!-- 计划名 + 分化 -->
    <view class="card">
      <text class="lab">计划名称</text>
      <input class="fld" v-model="name" placeholder="如：增肌三分化" placeholder-class="ph" />
      <text class="lab lab-m">训练分化</text>
      <view class="segs">
        <view v-for="s in SPLITS" :key="s" :class="['seg', split === s && 'seg--on']" @tap="applySplit(s)">{{ s }}</view>
      </view>
    </view>

    <!-- 训练日 -->
    <view class="sec-row"><text class="sec">训练日</text><text class="sec-add" @tap="addDay">＋ 加一天</text></view>
    <view class="days">
      <view v-for="(d, di) in days" :key="di" class="card day">
        <view class="d-h">
          <input class="d-name" v-model="d.name" placeholder="训练日名称" placeholder-class="ph" />
          <text v-if="days.length > 1" class="d-del" @tap="removeDay(di)">删除</text>
        </view>
        <text class="d-sub">选择训练部位（点选，可多选）</text>
        <view class="parts">
          <view v-for="p in PARTS" :key="p" :class="['part', d.parts.includes(p) && 'part--on']" @tap="togglePart(d, p)">{{ p }}</view>
        </view>
        <text class="d-preview" v-if="d.parts.length">≈ 带入 {{ estCount(d) }} 个动作（训练时自动从动作库生成）</text>
      </view>
    </view>

    <!-- 上传社区 -->
    <view class="card share">
      <view class="sh-i"><text class="sh-t">分享到社区</text><text class="sh-s">公开后其他人可搜索并复制你的计划</text></view>
      <wd-switch v-model="shareCommunity" active-color="#34C759" size="22px" />
    </view>

    <view class="foot">
      <wd-button plain custom-class="f-cancel" @click="back">取消</wd-button>
      <wd-button type="success" custom-class="f-save" :loading="saving" @click="save">{{ isNew ? '创建并启用' : '保存修改' }}</wd-button>
    </view>
  </AppPage>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue'
import { onLoad } from '@dcloudio/uni-app'
import AppPage from '@/components/AppPage.vue'
import { EXERCISE_LIB } from '@/data/exercises'
import { api } from '@/api'
import type { TrainingPlan, BodyPart } from '@/api/types'

const PARTS: BodyPart[] = ['胸', '背', '腿', '肩', '手臂', '核心', '有氧']
const SPLITS = ['三分化', '五分化', '自定义']
const SPLIT_TEMPLATES: Record<string, Array<{ name: string; parts: BodyPart[] }>> = {
  三分化: [ { name: '推 · Push', parts: ['胸', '肩', '手臂'] }, { name: '拉 · Pull', parts: ['背', '手臂'] }, { name: '腿 · Legs', parts: ['腿', '核心'] } ],
  五分化: [ { name: '胸', parts: ['胸'] }, { name: '背', parts: ['背'] }, { name: '腿', parts: ['腿'] }, { name: '肩', parts: ['肩'] }, { name: '手臂', parts: ['手臂'] } ]
}

const isNew = ref(true)
const planId = ref('')
const name = ref('')
const split = ref('三分化')
const days = ref<Array<{ name: string; parts: BodyPart[] }>>(JSON.parse(JSON.stringify(SPLIT_TEMPLATES['三分化'])))
const shareCommunity = ref(false)
const saving = ref(false)

onLoad(async (o) => {
  if (o?.id) {
    isNew.value = false; planId.value = o.id
    try {
      const mine = await api.getMyTrainingPlans()
      const p = mine.items.find((x) => x.id === o.id)
      if (p) { name.value = p.name; split.value = p.split || '自定义'; days.value = JSON.parse(JSON.stringify(p.days)); shareCommunity.value = p.ownership === 'community' }
    } catch { /* demo */ }
  }
})

function applySplit(s: string) {
  split.value = s
  if (SPLIT_TEMPLATES[s]) days.value = JSON.parse(JSON.stringify(SPLIT_TEMPLATES[s]))
}
function togglePart(d: { parts: BodyPart[] }, p: BodyPart) {
  const i = d.parts.indexOf(p)
  if (i >= 0) d.parts.splice(i, 1); else d.parts.push(p)
  split.value = '自定义'
}
function addDay() { days.value.push({ name: `训练日 ${days.value.length + 1}`, parts: [] }); split.value = '自定义' }
function removeDay(i: number) { days.value.splice(i, 1) }
function estCount(d: { parts: BodyPart[] }) { return d.parts.reduce((n, p) => n + Math.min(2, (EXERCISE_LIB[p] || []).length), 0) || 1 }

async function save() {
  if (!name.value.trim()) { uni.showToast({ title: '请填写计划名称', icon: 'none' }); return }
  if (!days.value.some((d) => d.parts.length)) { uni.showToast({ title: '至少给一个训练日选部位', icon: 'none' }); return }
  saving.value = true
  const plan: TrainingPlan = { id: planId.value || undefined as any, name: name.value.trim(), split: split.value, ownership: 'custom', days: days.value, isCommunity: shareCommunity.value } as any
  try {
    const saved = await api.saveTrainingPlan(plan)
    if (isNew.value && saved?.id) await api.activateTrainingPlan(saved.id)
  } catch { /* demo：无后端直接返回 */ }
  saving.value = false
  uni.showToast({ title: isNew.value ? '已创建并启用 💪' : '已保存', icon: 'none' })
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
.segs { display: flex; gap: 14rpx; }
.seg { flex: 1; text-align: center; line-height: 76rpx; border-radius: $r-md; background: $surface-sunk; color: $gray-600; font-size: 26rpx; font-weight: 700; }
.seg--on { background: $tint-mint; color: $mint-700; box-shadow: inset 0 0 0 2rpx $mint-300; }

.sec-row { display: flex; align-items: center; justify-content: space-between; margin: 6rpx 4rpx 16rpx; }
.sec { font-size: 30rpx; font-weight: 700; color: $ink-800; }
.sec-add { font-size: 26rpx; font-weight: 700; color: $mint-700; }
.days { display: flex; flex-direction: column; gap: 22rpx; }
.day { padding: 26rpx 30rpx; }
.d-h { display: flex; align-items: center; gap: 16rpx; }
.d-name { flex: 1; font-size: 30rpx; font-weight: 700; color: $ink-900; background: $surface-sunk; border-radius: $r-sm; height: 72rpx; padding: 0 20rpx; }
.d-del { font-size: 24rpx; color: $macro-protein; font-weight: 600; }
.d-sub { display: block; font-size: 23rpx; color: $gray-500; margin: 18rpx 0 12rpx; }
.parts { display: flex; flex-wrap: wrap; gap: 14rpx; }
.part { font-size: 25rpx; font-weight: 700; padding: 12rpx 26rpx; border-radius: $r-pill; background: $surface-sunk; color: $gray-600; }
.part--on { background: $mint-500; color: #fff; }
.d-preview { display: block; font-size: 22rpx; color: $mint-700; margin-top: 16rpx; }

.share { display: flex; align-items: center; justify-content: space-between; }
.sh-t { display: block; font-size: 30rpx; font-weight: 700; color: $ink-900; }
.sh-s { display: block; font-size: 23rpx; color: $gray-500; margin-top: 4rpx; }

.foot { display: flex; gap: 20rpx; padding: 10rpx 0 40rpx; }
:deep(.f-cancel) { flex: 1; }
:deep(.f-save) { flex: 1.6; }
</style>
