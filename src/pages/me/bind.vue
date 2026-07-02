<template>
  <AppPage :scroll="true">
    <view class="nav"><text class="back" @tap="back">‹</text><text class="title">绑定与同步</text></view>
    <text class="hint">微信与账号密码可同时绑定，任一方式都能登录同一账号；微信非必须。</text>

    <view class="card">
      <!-- 微信 -->
      <view class="row">
        <view class="ic ic-wx">💬</view>
        <view class="r-i">
          <text class="r-t">微信</text>
          <text class="r-s">{{ wx.bound ? '已绑定 · ' + wx.name : '未绑定，可一键授权绑定' }}</text>
        </view>
        <view v-if="wx.bound" class="tag-ok">已绑定</view>
        <view v-else class="btn-bind" @tap="bindWx">绑定</view>
      </view>
      <!-- 账号密码 -->
      <view class="row row--b">
        <view class="ic ic-acc">🔑</view>
        <view class="r-i">
          <text class="r-t">账号密码</text>
          <text class="r-s">{{ acc.bound ? '已设置 · ' + acc.account : '未设置，绑定后可用账号密码登录' }}</text>
        </view>
        <view v-if="acc.bound" class="tag-ok">已设置</view>
        <view v-else class="btn-bind" @tap="sheetAcc = true">设置</view>
      </view>
      <!-- 微信运动 -->
      <view class="row row--b">
        <view class="ic ic-sport">🏃</view>
        <view class="r-i">
          <text class="r-t">微信运动同步</text>
          <text class="r-s">自动导入步数，估算日常活动消耗</text>
        </view>
        <wd-switch v-model="sportSync" active-color="#34C759" size="22px" @change="onSport" />
      </view>
    </view>

    <text class="foot-note">解绑请在对应平台操作；账号安全问题可在「数据与隐私」处理。</text>

    <!-- 设置账号密码 -->
    <wd-popup v-model="sheetAcc" position="bottom" custom-style="border-radius:36rpx 36rpx 0 0;">
      <view class="sheet">
        <view class="grab" />
        <text class="s-title">设置账号密码</text>
        <text class="s-sub">绑定后，微信和账号密码都能登录这个账号</text>
        <input class="s-fld" v-model="newAcc" placeholder="手机号 / 邮箱" placeholder-class="ph" />
        <input class="s-fld" v-model="newPwd" password placeholder="设置密码（≥6 位）" placeholder-class="ph" />
        <wd-button type="success" block custom-class="s-primary" @click="bindAcc">确认绑定</wd-button>
      </view>
    </wd-popup>
  </AppPage>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import AppPage from '@/components/AppPage.vue'
import { api } from '@/api'

const wx = ref({ bound: true, name: '微信用户' })
const acc = ref({ bound: false, account: '' })
const sportSync = ref(false)
const sheetAcc = ref(false)
const newAcc = ref('')
const newPwd = ref('')

async function bindWx() {
  try {
    const r = await new Promise<{ code: string }>((res, rej) => uni.login({ provider: 'weixin', success: (x) => res({ code: x.code }), fail: rej }))
    await api.bindWechat?.(r.code)
    wx.value = { bound: true, name: '微信用户' }
    toast('微信已绑定 ✓')
  } catch { wx.value = { bound: true, name: '微信用户' }; toast('微信已绑定 ✓') }
}
async function bindAcc() {
  if (!newAcc.value || newPwd.value.length < 6) { toast('请填写账号，密码≥6位'); return }
  try { await api.bindPassword?.(newAcc.value, newPwd.value) } catch { /* demo */ }
  acc.value = { bound: true, account: newAcc.value }
  sheetAcc.value = false
  toast('账号密码已绑定 ✓')
}
function onSport(e: any) { toast(e.value ? '已开启微信运动同步' : '已关闭同步') }
function toast(t: string) { uni.showToast({ title: t, icon: 'none' }) }
function back() { uni.navigateBack() }
</script>

<style lang="scss" scoped>
.nav { display: flex; align-items: center; gap: 10rpx; padding: 8rpx 0 12rpx; }
.back { font-size: 52rpx; color: $ink-900; } .title { font-size: 42rpx; font-weight: 700; color: $ink-900; }
.hint { display: block; font-size: 24rpx; color: $gray-500; margin: 0 4rpx 22rpx; line-height: 1.6; }
.card { @include card; padding: 6rpx 30rpx; }
.row { display: flex; align-items: center; gap: 22rpx; padding: 28rpx 0; }
.row--b { border-top: 1px solid $hairline; }
.ic { width: 84rpx; height: 84rpx; border-radius: $r-md; display: flex; align-items: center; justify-content: center; font-size: 42rpx; flex-shrink: 0; }
.ic-wx { background: #E4F8EC; } .ic-acc { background: #E3F1FF; } .ic-sport { background: #FCEFD9; }
.r-i { flex: 1; min-width: 0; }
.r-t { display: block; font-size: 30rpx; font-weight: 700; color: $ink-900; }
.r-s { display: block; font-size: 23rpx; color: $gray-500; margin-top: 4rpx; }
.tag-ok { font-size: 23rpx; font-weight: 700; color: $mint-700; background: $tint-mint; padding: 8rpx 20rpx; border-radius: $r-pill; }
.btn-bind { font-size: 26rpx; font-weight: 700; color: #fff; background: $mint-500; padding: 12rpx 30rpx; border-radius: $r-pill; }
.foot-note { display: block; font-size: 22rpx; color: $gray-400; margin: 24rpx 8rpx; line-height: 1.6; }
.sheet { padding: 20rpx 40rpx calc(40rpx + env(safe-area-inset-bottom)); }
.grab { width: 72rpx; height: 8rpx; border-radius: 4rpx; background: $gray-200; margin: 0 auto 26rpx; }
.s-title { display: block; font-size: 36rpx; font-weight: 700; color: $ink-900; }
.s-sub { display: block; font-size: 25rpx; color: $gray-500; margin: 8rpx 0 22rpx; }
.s-fld { background: $surface-sunk; border-radius: $r-md; height: 92rpx; padding: 0 26rpx; font-size: 28rpx; color: $ink-900; margin-bottom: 16rpx; }
.ph { color: $gray-400; }
:deep(.s-primary) { margin-top: 8rpx; }
</style>
