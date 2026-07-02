<script setup lang="ts">
import { onLaunch } from '@dcloudio/uni-app'
import { useUserStore } from '@/store/user'

// 全站入口：校验登录态。未登录 → 跳登录页；已登录 → 保底进首页。
onLaunch(() => {
  const user = useUserStore()
  user.restore() // 从 storage 恢复 token
  const pages = getCurrentPages()
  const path = pages.length ? pages[pages.length - 1].route : ''
  if (!user.token && path !== 'pages/login/login') {
    uni.reLaunch({ url: '/pages/login/login' })
  }
})
</script>

<style>
/* 全局主题变量 */
@import './styles/theme.css';

/* H5 上加载品牌 web 字体；小程序无法加载外链字体，自动回退到系统 CJK。 */
/* #ifdef H5 */
@import url('https://fonts.googleapis.com/css2?family=Noto+Sans+SC:wght@400;500;700;900&family=Nunito:wght@600;700;800;900&display=swap');
/* #endif */

page {
  font-family: 'Noto Sans SC', -apple-system, 'PingFang SC', 'Microsoft YaHei', sans-serif;
  color: var(--ink-900);
  background: #F3F5F9;
}

/* 大号圆润数字工具类（模板里用 class="num"） */
.num {
  font-family: 'Nunito', -apple-system, sans-serif;
  font-weight: 800;
  letter-spacing: -0.02em;
  font-variant-numeric: tabular-nums;
}

/* H5 宽屏：给页面外层灰底，让居中窄列更像 App */
/* #ifdef H5 */
uni-app,
body {
  background: #E7ECF3;
}
/* #endif */
</style>
