<template>
  <AppPage tab="team" @record="go('/pages/record/train-start')">
    <view class="nav"><text class="h1">我的小队</text></view>

    <!-- 创建 / 加入 入口 -->
    <view class="entries">
      <view class="e-btn e-create" @tap="openCreate">＋ 创建小队</view>
      <view class="e-btn e-join" @tap="openJoin">🔑 加入小队</view>
    </view>

    <!-- 当前小队 -->
    <view class="card team">
      <view class="t-top">
        <view class="t-l">
          <view class="t-name-row">
            <text class="t-name">{{ team.name }}</text>
            <text class="badge">进行中</text>
          </view>
          <text class="t-sub">第 {{ team.dayIndex }} 天 · 今日已打卡 {{ team.todayCheckedCount }}/{{ team.memberCount }}</text>
          <view class="code">
            <text class="code-l">小队号</text>
            <text class="num code-v">{{ team.inviteCode }}</text>
            <text class="code-copy" @tap="copyCode(team.inviteCode)">复制</text>
          </view>
        </view>
        <view class="stack">
          <view v-for="(m, i) in members.slice(0, 5)" :key="i" class="ava" :style="{ marginLeft: i ? '-16rpx' : '0', background: avaColor(m.nickname), zIndex: 10 - i }">{{ m.emoji || m.nickname.slice(0, 1) }}</view>
          <view v-if="members.length > 5" class="ava ava-more" :style="{ marginLeft: '-16rpx' }">+{{ members.length - 5 }}</view>
        </view>
      </view>
      <view class="ci-row">
        <text class="ci-tip">把小队号发给好友，输入即可申请入队</text>
        <view :class="['ci-btn', checked && 'ci-btn--done']" @tap="doCheckIn">{{ checked ? '今日已打卡 ✓' : '打卡' }}</view>
      </view>
    </view>

    <!-- 待审批申请（仅队长） -->
    <view v-if="isCaptain && requests.length" class="card reqs">
      <view class="req-h"><text class="req-t">📩 加入申请</text><text class="req-n">{{ requests.length }}</text></view>
      <view v-for="(r, i) in requests" :key="r.id" :class="['req', i && 'req--b']">
        <view class="ava req-ava" :style="{ background: avaColor(r.nickname) }">{{ r.nickname.slice(0, 1) }}</view>
        <view class="req-i"><text class="req-name">{{ r.nickname }}</text><text class="req-time">{{ r.createdAt }} 申请加入</text></view>
        <view class="req-btns">
          <text class="req-no" @tap="review(r, false)">拒绝</text>
          <text class="req-ok" @tap="review(r, true)">通过</text>
        </view>
      </view>
    </view>

    <!-- 本周排行 -->
    <text class="sec">🏆 本周坚持榜</text>
    <view class="card board">
      <view v-for="(m, i) in leaderboard" :key="m.userId" :class="['lb', i && 'lb--b']">
        <text :class="['lb-rank', i < 3 && 'lb-rank--top']">{{ i + 1 }}</text>
        <view class="ava lb-ava" :style="{ background: avaColor(m.nickname) }">{{ m.emoji || m.nickname.slice(0, 1) }}</view>
        <text class="lb-name">{{ m.nickname }}</text>
        <text v-if="!m.todayChecked" class="lb-nudge" @tap="nudge(m)">👋 提醒</text>
        <view class="lb-streak"><text class="num lb-sv">{{ m.streakDays }}</text><text class="lb-sl">天</text></view>
      </view>
    </view>

    <!-- 入队申请（队长可见） -->
    <view v-if="isCaptain && requests.length" class="card reqs">
      <view class="req-h"><text class="req-t">待处理申请</text><text class="req-n">{{ requests.length }}</text></view>
      <view v-for="(r, i) in requests" :key="r.userId" :class="['req', i && 'req--b']">
        <view class="ava req-ava" :style="{ background: avaColor(r.nickname) }">{{ r.nickname.slice(0, 1) }}</view>
        <view class="req-i"><text class="req-name">{{ r.nickname }}</text><text class="req-time">{{ r.time }} 申请加入</text></view>
        <view class="req-btns">
          <text class="req-no" @tap="handleReq(r, false)">拒绝</text>
          <text class="req-ok" @tap="handleReq(r, true)">通过</text>
        </view>
      </view>
    </view>

    <!-- 打卡排行榜 -->
    <text class="sec">坡卡排行榜</text>
    <view class="card board">
      <view v-for="(m, i) in ranked" :key="m.userId" :class="['bd-row', i && 'bd-row--b']">
        <text :class="['rank', i < 3 && 'rank--top']">{{ i + 1 }}</text>
        <view class="ava bd-ava" :style="{ background: avaColor(m.nickname) }">{{ m.emoji || m.nickname.slice(0, 1) }}</view>
        <text class="bd-name">{{ m.nickname }}</text>
        <view class="bd-r"><text class="num bd-streak">{{ m.streakDays }}</text><text class="bd-u">天</text><text v-if="m.todayChecked" class="bd-dot">✓</text></view>
      </view>
    </view>

    <!-- 队内动态 -->
    <text class="sec">队内动态</text>
    <view class="feed">
      <view v-for="it in feed" :key="it.id" class="card f-item">
        <view class="ava f-ava" :style="{ background: avaColor(it.nickname) }">{{ it.emoji || it.nickname.slice(0, 1) }}</view>
        <view class="f-body">
          <view class="f-h">
            <text class="f-name">{{ it.nickname }}</text>
            <text v-if="it.isPr" class="pr">⭐ PR</text>
          </view>
          <text class="f-act">{{ it.text }}</text>
          <text class="f-meta">{{ it.meta }}</text>
        </view>
        <view class="f-like" @tap="toggleLike(it)">
          <text :style="{ color: it.liked ? '#FF375F' : '#AEAEB2' }">{{ it.liked ? '♥' : '♡' }}</text>
          <text class="f-like-n">{{ it.likeCount }}</text>
        </view>
      </view>
    </view>

    <!-- 创建小队 -->
    <wd-popup v-model="sheetCreate" position="bottom" custom-style="border-radius:36rpx 36rpx 0 0;">
      <view class="sheet">
        <view class="grab" />
        <text class="s-title">创建小队</text>
        <text class="s-sub">给小队起个名字，系统会生成 8 位小队号</text>
        <wd-input v-model="newName" placeholder="如：增肌突击队" custom-class="s-fld" />
        <wd-button type="success" block custom-class="s-primary" @click="doCreate">生成小队号并创建</wd-button>
      </view>
    </wd-popup>

    <!-- 创建成功 -->
    <wd-popup v-model="sheetCreated" position="bottom" custom-style="border-radius:36rpx 36rpx 0 0;">
      <view class="sheet">
        <view class="grab" />
        <text class="s-title">小队已创建 🎉</text>
        <text class="s-sub">把这个号码发给队友，等他们申请加入</text>
        <view class="made">
          <text class="made-l">小队号</text>
          <text class="num made-v">{{ madeCode }}</text>
        </view>
        <view class="s-row">
          <wd-button plain custom-class="s-half" @click="copyCode(madeCode)">复制号码</wd-button>
          <wd-button type="success" custom-class="s-half" @click="sheetCreated = false">完成</wd-button>
        </view>
      </view>
    </wd-popup>

    <!-- 加入小队 -->
    <wd-popup v-model="sheetJoin" position="bottom" custom-style="border-radius:36rpx 36rpx 0 0;">
      <view class="sheet">
        <view class="grab" />
        <text class="s-title">加入小队</text>
        <text class="s-sub">输入队长分享的 8 位小队号</text>
        <input class="num join-input" v-model="joinCode" type="number" maxlength="8" placeholder="8 位数字" placeholder-class="ph" />
        <wd-button type="success" block custom-class="s-primary" @click="doJoin">申请加入</wd-button>
      </view>
    </wd-popup>
  </AppPage>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue'
import { onLoad } from '@dcloudio/uni-app'
import AppPage from '@/components/AppPage.vue'
import { api } from '@/api'
import type { Team, TeamMember, TeamFeedItem } from '@/api/types'

const team = ref<Team & { dayIndex: number }>({ id: 't1', name: '增肌突击队', inviteCode: '48213705', memberCount: 6, todayCheckedCount: 4, dayIndex: 12 })
const members = ref<Array<TeamMember & { emoji?: string }>>([
  { userId: '1', nickname: '张三', emoji: '💪', streakDays: 5, todayChecked: true },
  { userId: '2', nickname: '李四', streakDays: 3, todayChecked: true },
  { userId: '3', nickname: '王五', streakDays: 2, todayChecked: false },
  { userId: '4', nickname: '赵六', streakDays: 1, todayChecked: true },
  { userId: '5', nickname: '钱七', streakDays: 4, todayChecked: true },
  { userId: '6', nickname: '孙八', streakDays: 0, todayChecked: false }
])
const feed = ref<Array<TeamFeedItem & { emoji?: string; meta?: string }>>([
  { id: 'f1', type: 'training', userId: '1', nickname: '张三', emoji: '💪', text: '完成了今日训练', meta: '胸 + 三头 · 8650kg', createdAt: '', likeCount: 6, liked: false, isPr: true },
  { id: 'f2', type: 'diet', userId: '2', nickname: '李四', text: '记录了午餐', meta: '鸡胸肉沙拉 · 420 kcal', createdAt: '', likeCount: 2, liked: false },
  { id: 'f3', type: 'checkin', userId: '3', nickname: '王五', text: '打卡有氧 30 分钟', meta: '跑步机 · 320 kcal', createdAt: '', likeCount: 4, liked: true }
])
const checked = ref(false)
const ranked = computed(() => [...members.value].sort((a, b) => b.streakDays - a.streakDays))
const isCaptain = ref(true)
const requests = ref<Array<{ id: string; userId: string; nickname: string; createdAt: string }>>([
  { id: 'r1', userId: '9', nickname: '周九', createdAt: '刚刚' },
  { id: 'r2', userId: '10', nickname: '吴十', createdAt: '5 分钟前' }
])
const leaderboard = ref<Array<TeamMember & { emoji?: string }>>([])

const sheetCreate = ref(false)
const sheetCreated = ref(false)
const sheetJoin = ref(false)
const newName = ref('')
const joinCode = ref('')
const madeCode = ref('')

onLoad(async () => {
  try {
    const mine = await api.getMyTeams()
    if (mine?.length) {
      const t = await api.getTeam(mine[0].id)
      team.value = { ...t.team, dayIndex: t.team.dayIndex || 1 }
      members.value = t.members
      const f = await api.getTeamFeed(mine[0].id)
      feed.value = f.items as any
      try { leaderboard.value = await api.getLeaderboard(mine[0].id) as any } catch {}
      try { requests.value = await api.getJoinRequests(mine[0].id) as any } catch {}
    }
  } catch { /* 保留演示 */ }
  if (!leaderboard.value.length) leaderboard.value = [...members.value].sort((a, b) => b.streakDays - a.streakDays)
})

async function review(r: { id: string; nickname: string }, approve: boolean) {
  requests.value = requests.value.filter((x) => x.id !== r.id)
  try { await api.reviewJoinRequest(team.value.id, r.id, approve) } catch { /* demo */ }
  toast(approve ? `已通过 ${r.nickname} 的加入申请 ✓` : `已拒绝 ${r.nickname}`)
}
async function nudge(m: { userId: string; nickname: string }) {
  try { await api.nudgeMember(team.value.id, m.userId) } catch { /* demo */ }
  toast(`已提醒 ${m.nickname} 打卡 👋`)
}

function openCreate() { newName.value = ''; sheetCreate.value = true }
function openJoin() { joinCode.value = ''; sheetJoin.value = true }

async function doCreate() {
  let code = gen8()
  try { const t = await api.createTeam({ name: newName.value.trim() || '我的小队' }); code = t.inviteCode; team.value = { ...t, dayIndex: 1 } as any }
  catch { team.value = { id: 'new', name: newName.value.trim() || '我的小队', inviteCode: code, memberCount: 1, todayCheckedCount: 1, dayIndex: 1 } }
  madeCode.value = code
  sheetCreate.value = false
  sheetCreated.value = true
}
async function doJoin() {
  if (joinCode.value.length < 8) { toast('请输入 8 位小队号'); return }
  try { await api.joinTeam(joinCode.value) } catch { /* demo */ }
  sheetJoin.value = false
  toast('已向该小队发送加入申请 ✉️')
}
async function doCheckIn() {
  if (checked.value) return
  checked.value = true
  team.value.todayCheckedCount = Math.min(team.value.memberCount, team.value.todayCheckedCount + 1)
  try { await api.checkIn(team.value.id) } catch { /* demo */ }
  toast('打卡成功，坚持就是胜利 💪')
}
async function toggleLike(it: TeamFeedItem) {
  it.liked = !it.liked
  it.likeCount += it.liked ? 1 : -1
  try { await api.likeFeed(team.value.id, it.id, it.liked) } catch { /* demo */ }
}
function copyCode(code: string) { uni.setClipboardData({ data: code, success: () => toast('小队号已复制：' + code) }) }

async function handleReq(r: { userId: string; nickname: string }, ok: boolean) {
  requests.value = requests.value.filter((x) => x.userId !== r.userId)
  if (ok) {
    members.value.push({ userId: r.userId, nickname: r.nickname, streakDays: 0, todayChecked: false } as any)
    team.value.memberCount += 1
  }
  try { await api.reviewJoinRequest?.(team.value.id, r.userId, ok) } catch { /* demo */ }
  toast(ok ? `已通过 ${r.nickname} 的申请` : `已拒绝 ${r.nickname}`)
}
function gen8() { return String(Math.floor(10000000 + Math.random() * 90000000)) }
function toast(t: string) { uni.showToast({ title: t, icon: 'none' }) }
function avaColor(name: string) { const c = ['#34C759', '#5AC8FA', '#FF9F0A', '#AF52DE', '#FF375F', '#5E8BFF']; return c[(name.charCodeAt(0) || 0) % c.length] + '22' }
function go(url: string) { uni.navigateTo({ url }) }
</script>

<style lang="scss" scoped>
.nav { padding: 16rpx 4rpx 20rpx; }
.h1 { font-size: 52rpx; font-weight: 700; color: $ink-900; }

.entries { display: flex; gap: 24rpx; margin-bottom: 26rpx; }
.e-btn { flex: 1; height: 104rpx; line-height: 104rpx; text-align: center; border-radius: $r-pill; font-size: 30rpx; font-weight: 700; }
.e-create { color: #fff; background: linear-gradient(180deg, $mint-300 0%, $mint-500 70%, $mint-600 100%); box-shadow: $shadow-raised; }
.e-join { color: $mint-700; background: #fff; box-shadow: $shadow-soft; }

.card { @include card; }
.team { padding: 34rpx; margin-bottom: 26rpx; }
.t-top { display: flex; align-items: flex-start; justify-content: space-between; }
.t-name-row { display: flex; align-items: center; gap: 14rpx; }
.t-name { font-size: 38rpx; font-weight: 700; color: $ink-900; }
.badge { font-size: 22rpx; font-weight: 700; color: $mint-700; background: $tint-mint; padding: 5rpx 16rpx; border-radius: $r-pill; }
.t-sub { display: block; font-size: 25rpx; color: $gray-500; margin-top: 8rpx; }
.code { display: flex; align-items: center; gap: 14rpx; margin-top: 18rpx; }
.code-l { font-size: 23rpx; color: $gray-500; font-weight: 600; }
.code-v { font-size: 34rpx; letter-spacing: 0.14em; color: $ink-900; }
.code-copy { font-size: 22rpx; font-weight: 700; color: $mint-700; background: $tint-mint; padding: 6rpx 18rpx; border-radius: $r-pill; }
.stack { display: flex; }
.ava { width: 64rpx; height: 64rpx; border-radius: 50%; display: flex; align-items: center; justify-content: center; font-size: 26rpx; font-weight: 700; color: $ink-900; box-shadow: inset 0 0 0 3rpx rgba(255,255,255,.8); }
.ava-more { background: $gray-100 !important; color: $gray-500; font-size: 22rpx; }
.ci-row { display: flex; align-items: center; justify-content: space-between; margin-top: 22rpx; padding-top: 22rpx; border-top: 1px solid $hairline; }
.ci-tip { font-size: 22rpx; color: $gray-400; flex: 1; }
.ci-btn { padding: 14rpx 34rpx; border-radius: $r-pill; background: $mint-500; color: #fff; font-size: 26rpx; font-weight: 700; }
.ci-btn--done { background: $tint-mint; color: $mint-700; }

.sec { display: block; font-size: 30rpx; font-weight: 700; color: $ink-800; margin: 30rpx 4rpx 16rpx; }

/* \u5165\u961f\u7533\u8bf7 */
.reqs { padding: 24rpx 30rpx; margin-bottom: 26rpx; }
.req-h { display: flex; align-items: center; gap: 12rpx; margin-bottom: 8rpx; }
.req-t { font-size: 28rpx; font-weight: 700; color: $ink-900; }
.req-n { font-size: 20rpx; font-weight: 700; color: #fff; background: $macro-protein; min-width: 32rpx; height: 32rpx; line-height: 32rpx; text-align: center; border-radius: 16rpx; padding: 0 8rpx; }
.req { display: flex; align-items: center; gap: 18rpx; padding: 20rpx 0; }
.req--b { border-top: 1px solid $hairline; }
.req-ava { width: 68rpx; height: 68rpx; font-size: 28rpx; flex-shrink: 0; }
.req-i { flex: 1; }
.req-name { display: block; font-size: 28rpx; font-weight: 700; color: $ink-900; }
.req-time { font-size: 22rpx; color: $gray-500; }
.req-btns { display: flex; gap: 14rpx; }
.req-no { font-size: 25rpx; font-weight: 700; color: $gray-500; padding: 12rpx 26rpx; border-radius: $r-pill; background: $surface-sunk; }
.req-ok { font-size: 25rpx; font-weight: 700; color: #fff; padding: 12rpx 26rpx; border-radius: $r-pill; background: $mint-500; }

/* \u6392\u884c\u699c */
.board { padding: 6rpx 30rpx; margin-bottom: 26rpx; }
.bd-row { display: flex; align-items: center; gap: 20rpx; padding: 20rpx 0; }
.bd-row--b { border-top: 1px solid $hairline; }
.rank { width: 40rpx; text-align: center; font-size: 28rpx; font-weight: 800; color: $gray-400; }
.rank--top { color: $mint-600; }
.bd-ava { width: 68rpx; height: 68rpx; font-size: 28rpx; flex-shrink: 0; }
.bd-name { flex: 1; font-size: 28rpx; font-weight: 600; color: $ink-900; }
.bd-r { display: flex; align-items: baseline; gap: 4rpx; }
.bd-streak { font-size: 34rpx; color: $mint-600; }
.bd-u { font-size: 21rpx; color: $gray-500; }
.bd-dot { margin-left: 12rpx; font-size: 22rpx; font-weight: 800; color: #fff; background: $mint-500; width: 32rpx; height: 32rpx; line-height: 32rpx; text-align: center; border-radius: 50%; }

/* 申请审批 */
.reqs { padding: 26rpx 30rpx; margin-bottom: 26rpx; }
.req-h { display: flex; align-items: center; gap: 12rpx; margin-bottom: 8rpx; }
.req-t { font-size: 28rpx; font-weight: 700; color: $ink-900; }
.req-n { font-size: 20rpx; font-weight: 700; color: #fff; background: $macro-protein; min-width: 32rpx; height: 32rpx; line-height: 32rpx; text-align: center; border-radius: 999rpx; padding: 0 8rpx; }
.req { display: flex; align-items: center; gap: 18rpx; padding: 18rpx 0; }
.req--b { border-top: 1px solid $hairline; }
.req-ava { width: 64rpx; height: 64rpx; font-size: 26rpx; }
.req-i { flex: 1; }
.req-name { display: block; font-size: 28rpx; font-weight: 700; color: $ink-900; }
.req-time { font-size: 22rpx; color: $gray-500; }
.req-btns { display: flex; gap: 14rpx; }
.req-no { font-size: 25rpx; font-weight: 700; color: $gray-500; padding: 12rpx 24rpx; border-radius: $r-pill; background: $gray-100; }
.req-ok { font-size: 25rpx; font-weight: 700; color: #fff; padding: 12rpx 26rpx; border-radius: $r-pill; background: $mint-500; }

/* 排行榜 */
.board { padding: 6rpx 28rpx; margin-bottom: 8rpx; }
.lb { display: flex; align-items: center; gap: 18rpx; padding: 20rpx 0; }
.lb--b { border-top: 1px solid $hairline; }
.lb-rank { width: 36rpx; text-align: center; font-size: 28rpx; font-weight: 800; color: $gray-400; @include num; }
.lb-rank--top { color: $macro-cal; }
.lb-ava { width: 64rpx; height: 64rpx; font-size: 26rpx; }
.lb-name { flex: 1; font-size: 28rpx; font-weight: 700; color: $ink-900; }
.lb-nudge { font-size: 22rpx; font-weight: 700; color: $mint-700; background: $tint-mint; padding: 8rpx 18rpx; border-radius: $r-pill; margin-right: 14rpx; }
.lb-streak { display: flex; align-items: baseline; gap: 4rpx; }
.lb-sv { font-size: 34rpx; color: $mint-600; }
.lb-sl { font-size: 20rpx; color: $gray-400; }
.feed { display: flex; flex-direction: column; gap: 22rpx; }
.f-item { padding: 28rpx 30rpx; display: flex; gap: 22rpx; align-items: flex-start; }
.f-ava { width: 76rpx; height: 76rpx; font-size: 30rpx; flex-shrink: 0; }
.f-body { flex: 1; }
.f-h { display: flex; align-items: center; gap: 12rpx; }
.f-name { font-size: 28rpx; font-weight: 700; color: $ink-900; }
.pr { font-size: 20rpx; font-weight: 700; color: #C88A00; background: #FCEFD9; padding: 3rpx 12rpx; border-radius: $r-pill; }
.f-act { display: block; font-size: 26rpx; color: $gray-600; margin-top: 4rpx; }
.f-meta { display: block; font-size: 23rpx; color: $gray-500; margin-top: 2rpx; }
.f-like { display: flex; flex-direction: column; align-items: center; font-size: 34rpx; }
.f-like-n { font-size: 20rpx; color: $gray-400; }

.sheet { padding: 20rpx 40rpx calc(40rpx + env(safe-area-inset-bottom)); }
.grab { width: 72rpx; height: 8rpx; border-radius: 4rpx; background: $gray-200; margin: 0 auto 26rpx; }
.s-title { display: block; font-size: 36rpx; font-weight: 700; color: $ink-900; }
.s-sub { display: block; font-size: 26rpx; color: $gray-500; margin: 8rpx 0 24rpx; }
:deep(.s-fld) { background: $surface-sunk; border-radius: $r-md; margin-bottom: 24rpx; }
:deep(.s-primary) { margin-top: 4rpx; }
.made { text-align: center; background: $tint-mint; border-radius: $r-md; padding: 34rpx 0; margin-bottom: 24rpx; }
.made-l { display: block; font-size: 23rpx; color: $mint-700; font-weight: 700; margin-bottom: 12rpx; }
.made-v { font-size: 68rpx; letter-spacing: 0.16em; color: $mint-700; }
.s-row { display: flex; gap: 20rpx; }
:deep(.s-half) { flex: 1; }
.join-input { text-align: center; font-size: 56rpx; letter-spacing: 0.18em; color: $ink-900; background: $surface-sunk; border-radius: $r-md; height: 120rpx; margin-bottom: 24rpx; }
.ph { color: $gray-400; letter-spacing: normal; }
</style>
