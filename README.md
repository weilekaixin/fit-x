# Fit uni-app（Vue3 + TS）跨端工程

健身饮食记录 App 的前端工程。**一套代码**编译到：

- **微信小程序**（`mp-weixin`）
- **H5**：部署到 nginx，自适应 **PC / Pad / 手机**

> 设计稿与组件规范在仓库根的设计系统里（`templates/fit-miniapp/` 交互稿、`tokens/` 设计变量、`components/` 组件、`api/` 接口契约）。本工程把设计稿落成真实可跑代码。接口对接看 [`对接文档.md`](./对接文档.md)。

---

## 技术栈

| 关注点 | 选型 | 为什么 |
|---|---|---|
| 框架 | uni-app + **Vue3 `<script setup>` + TypeScript** | 一套代码跨小程序/H5/App |
| UI 组件库 | **wot-design-uni** | Vue3+TS、跨端(mp+H5+App)、可用 CSS 变量换肤，已对齐品牌色 |
| 图表 | **qiun-data-charts（uCharts）** | canvas 渲染，是**小程序里能可靠工作**的图表方案（echarts 在小程序需额外 canvas 适配，不选） |
| 状态 | **pinia** | Vue3 官方推荐，轻量 |
| 样式 | SCSS + 设计 tokens（`uni.scss` 变量 + `styles/theme.css` CSS 变量） | rpx 自适配；换肤只改一处 |

---

## 目录

```
uniapp/
├─ src/
│  ├─ api/                # 接口层：index.ts(所有端点) + types.ts(领域类型)
│  ├─ components/         # AppPage(页面外壳/响应式) + TabBar(自定义抬起中心键)
│  ├─ data/               # exercises.ts 动作库兜底 + buildWorkout
│  ├─ pages/              # login / today / plans / team / me / record/* / history
│  ├─ store/              # pinia：user.ts
│  ├─ styles/theme.css    # 运行期 CSS 变量（换肤 + wot 主题覆盖）
│  ├─ utils/              # request.ts(统一请求) + layout.ts(响应式/安全区)
│  ├─ uni.scss            # 全局 SCSS 变量 & mixin（自动注入每个组件）
│  ├─ App.vue / main.ts / manifest.json / pages.json / env.d.ts
├─ package.json / tsconfig.json / vite.config.ts
```

已完整实现的页面：**login**（微信授权 + 账号密码，微信可绑定非必须）、**today**（今日日志 + uCharts 热量环/宏量柱 + 饮食绿/训练琥珀区分）、**record/train-start**（按计划/自定义）、**record/guided**（逐组引导 + **每组完成即自动保存**）。
`plans / team / me / food / food-detail / history` 为占位页，已接好路由、tab、api 引用与设计稿指引，按 `templates/fit-miniapp` 对应屏补全即可。

---

## 安装

```bash
cd uniapp
npm install
# wot-design-uni 已在 dependencies；npm install 即装好

# qiun-data-charts（uCharts）来自 DCloud 插件市场，以 uni_modules 安装：
# 1) 打开 https://ext.dcloud.net.cn/plugin?id=271 → 选「使用 HBuilderX 导入插件」或下载
# 2) 把 qiun-data-charts 放到 src/uni_modules/qiun-data-charts/
#    （easycom 规则已在 pages.json 配好：^qiun-(.*)）
```

> 用 HBuilderX 开发也可：直接导入本目录，插件市场里装 qiun-data-charts 到 uni_modules。

---

## 运行 / 构建

```bash
# H5 开发
npm run dev:h5
# H5 生产（产物 dist/build/h5）
npm run build:h5

# 微信小程序开发（产物 dist/dev/mp-weixin，用微信开发者工具打开）
npm run dev:mp-weixin
# 微信小程序生产
npm run build:mp-weixin

# 类型检查
npm run type-check
```

---

## 部署

### H5 → nginx

`manifest.json` 的 h5 用 **hash 路由**（无需重写规则）：

```nginx
server {
  listen 80;
  server_name fit.example.com;
  root /var/www/fit/h5;        # 把 dist/build/h5 传到这里
  index index.html;

  location / { try_files $uri $uri/ /index.html; }

  # 反代后端，避免跨域（前端 BASE_URL 可写成 '/api'）
  location /api/ { proxy_pass http://127.0.0.1:8080/; }
}
```

- 部署到**子路径**（如 `/fit/`）：改 `vite.config.ts` 的 `base` 和 `manifest.json` h5.router.base 为 `'/fit/'`，nginx `location /fit/`。
- **PC/Pad 适配**：`AppPage` 在 H5 宽屏自动把内容收成居中窄列（`uni.scss` 的 `app-shell`，`$app-max-width` 可调），手机满宽；无需为大屏单独写页面。

### 微信小程序

1. `npm run build:mp-weixin` → 微信开发者工具「导入」`dist/build/mp-weixin`。
2. `manifest.json` → `mp-weixin.appid` 填你的小程序 appid。
3. 小程序后台「开发管理 → 服务器域名」把后端网关加入 **request 合法域名**（须 https）。
4. 上传 → 提交审核。

---

## 跨端注意

- **单位用 rpx**（750 设计宽自适配）；`manifest.transformPx:false` 避免二次换算。
- **web 字体**只在 H5 生效（`App.vue` 里按 `#ifdef H5` 加载 Nunito/Noto Sans SC）；小程序回退系统 CJK —— 属预期，见根目录字体说明。
- **原生能力差异**用条件编译 `#ifdef MP-WEIXIN / H5 / APP-PLUS` 包裹（如胶囊避让、`uni.login`）。
- **图表**：qiun-data-charts 用 `:canvas2d="true"`，小程序端性能更好。
