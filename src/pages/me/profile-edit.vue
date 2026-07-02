<template>
  <AppPage :scroll="true">
    <view class="nav"><text class="back" @tap="back">‹</text><text class="title">个人资料</text></view>

    <view class="card">
      <view class="ava-row">
        <view class="ava">💪</view>
        <text class="ava-tip" @tap="tip('更换头像：演示')">更换头像</text>
      </view>
      <Field label="昵称"><input class="fld" v-model="form.nickname" placeholder="你的昵称" placeholder-class="ph" /></Field>
      <Field label="性别">
        <view class="genders">
          <view v-for="g in ['男','女']" :key="g" :class="['g', form.gender === g && 'g--on']" @tap="form.gender = g">{{ g }}</view>
        </view>
      </Field>
      <Field label="年龄"><view class="unit-fld"><input class="fld fld-r" type="number" v-model="form.age" /><text class="u">岁</text></view></Field>
      <Field label="身高"><view class="unit-fld"><input class="fld fld-r" type="number" v-model="form.heightCm" /><text class="u">cm</text></view></Field>
      <Field label="当前体重"><view class="unit-fld"><input class="fld fld-r" type="digit" v-model="form.weightKg" /><text class="u">kg</text></view></Field>
      <Field label="目标体重"><view class="unit-fld"><input class="fld fld-r" type="digit" v-model="form.goalWeightKg" /><text class="u">kg</text></view></Field>
    </view>

    <view class="card">
      <view class="tgt-h"><text class="sec">每日热量目标</text><text class="tgt-auto" @tap="autoCalc">按 TDEE 估算</text></view>
      <view class="unit-fld"><input class="fld fld-r big" type="number" v-model="form.targetKcal" /><text class="u">kcal</text></view>
      <text class="tgt-note">启用饮食计划后，当日目标以计划为准</text>
    </view>

    <view class="foot">
      <wd-button plain custom-class="f-cancel" @click="back">取消</wd-button>
      <wd-button type="success" custom-class="f-save" :loading="saving" @click="save">保存</wd-button>
    </view>
  </AppPage>
</template>

<script setup lang="ts">
import { ref, h } from 'vue'
import { onLoad } from '@dcloudio/uni-app'
import AppPage from '@/components/AppPage.vue'
import { api } from '@/api'

const Field = (props: any, { slots }: any) => h('view', { class: 'field' }, [h('text', { class: 'f-lab' }, props.label), slots.default?.()])
;(Field as any).props = ['label']

const form = ref({ nickname: '李健身', gender: '男', age: 28, heightCm: 176, weightKg: 72.5, goalWeightKg: 68, targetKcal: 1775 })
const saving = ref(false)

onLoad(async () => {
  try {
    const p: any = await api.getProfile()
    if (p) form.value = { nickname: p.nickname, gender: p.gender || '男', age: p.age || 28, heightCm: p.heightCm || 176, weightKg: p.weightKg || 72.5, goalWeightKg: p.goalWeightKg || 68, targetKcal: p.target?.kcal || 1775 }
  } catch { /* demo */ }
})

function autoCalc() {
  // Mifflin-St Jeor + 轻度活动 1.375
  const w = +form.value.weightKg, hc = +form.value.heightCm, a = +form.value.age
  const bmr = form.value.gender === '男' ? 10 * w + 6.25 * hc - 5 * a + 5 : 10 * w + 6.25 * hc - 5 * a - 161
  form.value.targetKcal = Math.round(bmr * 1.375)
  uni.showToast({ title: `已估算 ${form.value.targetKcal} kcal`, icon: 'none' })
}
async function save() {
  saving.value = true
  try { await api.updateProfile?.({ ...form.value, target: { kcal: +form.value.targetKcal } } as any) } catch { /* demo */ }
  saving.value = false
  uni.showToast({ title: '资料已保存', icon: 'none' })
  setTimeout(() => uni.navigateBack(), 500)
}
function tip(t: string) { uni.showToast({ title: t, icon: 'none' }) }
function back() { uni.navigateBack() }
</script>

<style lang="scss" scoped>
.nav { display: flex; align-items: center; gap: 10rpx; padding: 8rpx 0 16rpx; }
.back { font-size: 52rpx; color: $ink-900; } .title { font-size: 42rpx; font-weight: 700; color: $ink-900; }
.card { @include card; padding: 12rpx 30rpx; margin-bottom: 24rpx; }
.ava-row { display: flex; align-items: center; gap: 24rpx; padding: 24rpx 0; border-bottom: 1px solid $hairline; }
.ava { width: 108rpx; height: 108rpx; border-radius: 50%; background: linear-gradient(150deg, $mint-300, $mint-600); display: flex; align-items: center; justify-content: center; font-size: 50rpx; }
.ava-tip { font-size: 26rpx; font-weight: 700; color: $mint-700; }
:deep(.field) { display: flex; align-items: center; justify-content: space-between; padding: 26rpx 0; border-top: 1px solid $hairline; }
:deep(.field:nth-child(2)) { border-top: none; }
:deep(.f-lab) { font-size: 28rpx; font-weight: 600; color: $ink-800; }
.fld { text-align: right; font-size: 28rpx; color: $ink-900; min-width: 200rpx; }
.fld-r { text-align: right; }
.unit-fld { display: flex; align-items: baseline; gap: 8rpx; }
.u { font-size: 24rpx; color: $gray-500; }
.big { font-size: 44rpx; font-weight: 700; }
.genders { display: flex; gap: 14rpx; }
.g { width: 96rpx; text-align: center; line-height: 60rpx; border-radius: $r-pill; background: $surface-sunk; color: $gray-600; font-size: 26rpx; font-weight: 700; }
.g--on { background: $mint-500; color: #fff; }
.tgt-h { display: flex; align-items: center; justify-content: space-between; padding: 20rpx 0 12rpx; }
.sec { font-size: 30rpx; font-weight: 700; color: $ink-900; }
.tgt-auto { font-size: 25rpx; font-weight: 700; color: $mint-700; }
.tgt-note { display: block; font-size: 22rpx; color: $gray-400; padding: 8rpx 0 20rpx; }
.foot { display: flex; gap: 20rpx; padding: 10rpx 0 40rpx; }
:deep(.f-cancel) { flex: 1; } :deep(.f-save) { flex: 1.6; }
</style>
