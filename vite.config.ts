import { defineConfig } from 'vite'
import uni from '@dcloudio/vite-plugin-uni'

// 跨端构建：
//   H5(nginx)         → npm run build:h5       产物 dist/build/h5
//   微信小程序          → npm run build:mp-weixin  产物 dist/build/mp-weixin（微信开发者工具导入）
//
// SCSS 变量/mixin 走 uni-app 原生机制：src/uni.scss 会被自动注入到每个组件，
// 无需在此配置 additionalData。CSS 自定义属性(:root --var) 在 App.vue 里全局引入一次。
export default defineConfig({
  plugins: [uni()],
  // H5 部署在 nginx 子路径时改这里（例如 '/fit/'），并同步 nginx location。
  base: './',
  css: {
    preprocessorOptions: {
      scss: {
        // 用新版编译器 API，避免 legacy-js-api 报错
        api: 'modern-compiler',
        // wot-design-uni 内部还在用 @import / 全局函数 / linear-gradient(unquote())
        // 等老写法，新版 Dart Sass 会刷成大片 deprecation。quietDeps 静默来自
        // node_modules 依赖的告警；silenceDeprecations 兜底显式静默这几类。
        quietDeps: true,
        silenceDeprecations: [
          'legacy-js-api',
          'import',
          'global-builtin',
          'color-functions',
          'mixed-decls',
          'slash-div'
        ]
      }
    }
  }
})
