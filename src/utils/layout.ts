/* ============================================================
 * 跨端布局 / 响应式工具
 *  - 小程序 & 手机 H5：内容满宽，rpx 自动按屏宽缩放
 *  - Pad / PC(H5)：AppPage 把内容收成居中窄列（见 uni.scss 的 app-shell mixin）
 *  - 提供状态栏高度、安全区、是否宽屏，供组件精确避让刘海/胶囊
 * ============================================================ */

export interface LayoutInfo {
  windowWidth: number
  windowHeight: number
  statusBarHeight: number
  safeBottom: number
  isWide: boolean       // ≥768：Pad/PC
  platform: string
}

export function getLayout(): LayoutInfo {
  // uni.getWindowInfo 新 API；兜底 getSystemInfoSync
  const info: any = (uni as any).getWindowInfo ? (uni as any).getWindowInfo() : uni.getSystemInfoSync()
  const sys: any = uni.getSystemInfoSync()
  const safeBottom = (info.safeAreaInsets && info.safeAreaInsets.bottom) || 0
  return {
    windowWidth: info.windowWidth,
    windowHeight: info.windowHeight,
    statusBarHeight: info.statusBarHeight || 0,
    safeBottom,
    isWide: info.windowWidth >= 768,
    platform: sys.platform
  }
}

/** 微信小程序右上角胶囊按钮区域（用于顶部导航避让）。非 mp 返回 0。 */
export function getMenuButtonBottom(): number {
  // #ifdef MP-WEIXIN
  try {
    const rect = uni.getMenuButtonBoundingClientRect()
    return rect.bottom
  } catch { return 0 }
  // #endif
  // #ifndef MP-WEIXIN
  return 0
  // #endif
}
