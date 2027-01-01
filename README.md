# 小红圈 · 响应式网页原型

这是「小红圈」的网页版交互原型：把原来的 390×800 单文件手机壳原型，拆成响应式网页。手机浏览器打开贴边全屏，桌面浏览器居中显示 480px 宽。**它是原型，不是上线产品**，没有后端、真实登录和真实支付。

## 怎么打开

- 直接双击 `index.html`，用 Edge / Chrome 打开即可。
- 或在 `web/` 目录起任意静态服务器，再访问 `index.html`。
- 推荐手机宽度 390–430px 查看；桌面宽屏会自动居中。

## 目录与职责

```
web/
  index.html          页面骨架 + 顶栏/底栏/所有弹层 DOM + CSS/JS 引用
  css/base.css        重置、主题变量、响应式外壳、顶栏、底栏、弹层通用、按钮
  css/home.css        首页三页签、搜索、类别页、瀑布流、任务卡、区域/地址/排序
  css/detail.css      详情弹层、规格/加价项、图片查看层
  css/chat.css        聊天页、意向单/订单卡、气泡、修改意向/下单/确认/评价
  css/task.css        任务整页详情、报价弹层、报价列表、确认接受报价、任务对话补充样式、Toast
  css/publish.css     发布服务（清洁/其它/租赁）、发布二手物品、表单控件
  css/user.css        人物主页：公开人物页 #userpage、私有「我的」页 #mepage、发布者入口可点样式
  js/data.js          假数据：DATA/CITYSUBS/APP_CONFIG/ADDR 等（约 99KB，很大）
  js/users.js         人物资料：USERS（按 seller 名索引，public / private 分离）+ ME 当前用户假数据
  js/rules.js         纯规则：距离、搜索解析、规格文案、算价、下单校验
  js/store.js         全局状态与数据访问：页签/关键词/筛选/地址/chatStore
  js/ui.js            $ / $$ / esc() / openSheet / closeSheets 等小工具
  js/home.js          首页：三页签、搜索、类别、瀑布流、区域、地址、排序、滑动/下拉/回退
  js/detail.js        详情：按卡片标题查数据、照片、动态规格、价格、预约入口
  js/booking.js       预约对话：聊天、意向单、修改意向、下单、确认、评价、状态机
  js/task.js          任务流程：任务详情整页（TaskFlow）、报价弹层、报价列表、确认接受报价（7% 平台费）、接单后任务对话（报价意向单）、完工→确认→评价；状态按任务标题存在任务对象上并同步 localStorage
  js/publish.js       发布：清洁 4 类型、其它服务、房屋租赁、二手物品
  js/people.js        人物主页：公开页 #userpage（publicView 白名单）、私有「我的」页 #mepage（只从「我的」进入，关闭清空）、[data-user] 入口委托、未知卖家兜底
  js/app.js           启动：initData → 各模块 init → Home.render → 全局关闭
  images/             4 张类别图（清洁/搬家/机场/生活管家）
```

## 哪些是假数据 / 占位

- 商品、任务、二手、suburb、坐标、热门区域全部是 `js/data.js` 里的假数据，刷新即回到初始状态。
- 支付是 Mock：下单只改页面状态，不扣款、不生成真实订单。
- 没有登录/注册、没有后端接口、没有数据库，刷新后聊天和发布内容会丢失。
- 照片是类别图或「照片 1/2/3」占位，没有真实上传。
- 详情里的服务者评分/单量、评价标签、消息通知都是演示用。
- 底部「我的」tab 已是私有个人主页原型（不再是占位弹层）：显示 `js/users.js` 中 `ME` 的私有假数据，并按 `seller === '我'` 汇总我的发布；「我的评价」「账号设置」「退出登录」仍是占位提示。

## 改哪类东西，读哪个文件

- 首页、搜索、类别页、区域/地址、排序、下拉刷新：`js/home.js` + `css/home.css`。
- 详情弹层、规格/加价项、图片查看：`js/detail.js` + `css/detail.css`。
- 预约聊天、意向单/订单、下单/确认/评价：`js/booking.js` + `css/chat.css`。
- 任务详情整页、报价、报价列表、接受报价（任务金额 + 7% 平台费 + 总价）、接单后的任务对话（报价意向单）、完工/确认/评价、任务卡状态：`js/task.js` + `css/task.css`（任务卡入口与渲染在 `js/home.js`；任务对话复用 `css/chat.css` 的类名）。
- 发布服务/二手物品、发布表单和照片格：`js/publish.js` + `css/publish.css`。
- 价格公式、规格标签、搜索解析、下单校验：`js/rules.js`（保持纯函数，不碰 DOM）。
- 假数据与地区/坐标：`js/data.js`；文件很大，建议只改需要的数组项。
- 顶栏、底栏、通用弹层、主题色变量、响应式外壳：`css/base.css` + `index.html`。
- 公开人物页、私有「我的」页、公开/私有字段分离、发布者/服务者入口、底部「我的」tab：`js/users.js` + `js/people.js` + `css/user.css`（「我的」现在打开私有个人主页 `#mepage`，不再是占位弹层）。

## 以后转正式 Web 产品

**能沿用：**
- `js/rules.js` 里的纯规则和算价公式（建议原样迁到正式前端/共享层）。
- 页面结构、字段定义、交互流程和预约状态机：`intent → agreed → ordered → done → confirmed → reviewed`。
- 现有信息架构与原型里已验证过的业务分支，可作为产品和接口设计的对照。

**要重写：**
- 假数据 `js/data.js`、内存 `Store` 和 `chatStore` → 换成真实 API / 数据库 / 登录态。
- Mock 支付 → 接真实支付（如 Stripe）与订单服务。
- 无持久化的聊天、发布、评价 → 接后端存储与实时消息。
- 图片占位 → 真实上传、审核、裁剪与 CDN。
- 现在的单页 DOM/全局脚本 → 正式路由、组件化、权限、错误处理与可访问性。
- 不要把原型 UI 直接当上线视觉；正式版应基于设计规范重做组件与响应式细节。

## 桌面宽屏

电脑 ≥1024px 时 `css/desktop.css` 生效：`.app` 1200px 居中、类别图标 9 列、商品 4 列、任务 2 列、弹层 / 聊天 / 发布页限宽居中。`<1024px` 手机和平板维持原样（手机贴边全屏）。改宽屏布局只改 `css/desktop.css`。

## 手机安全区

- `index.html` 的 viewport 已加 `viewport-fit=cover`，页面可以延伸到状态栏 / 挖孔和系统导航条区域。
- `css/safe-area.css`（在 `desktop.css` 之后加载）用 `env(safe-area-inset-*)` 定义 `--safe-top` / `--safe-bottom`（以及 `--safe-left` / `--safe-right`），给顶栏、底部悬浮导航、整页（聊天 / 发布）、弹层、图片查看层、下拉提示和底部渐隐留出状态栏与系统导航条的位置。
- 手机浏览器普通状态（`env=0`，如地址栏可见时）不影响布局；添加到主屏幕 / 全屏时生效，由系统提供实际安全区数值。
## Oil UI 可读性优化（2026-12-30）
- 文字颜色加深：`--red #B93C30`、`--muted #6E665C`、`--text-3 #6B6358`、`--faint #6E665C`（对比度 ≥4.5:1）。
- 全站字号 ≥11px；正文/类别/辅助文字字重降到 500；标题与价格保持粗体。
- 手机输入框字号 16px（防 iOS 聚焦放大）；`.seg .s` 和 `#publish` 支持 Tab 聚焦与 Enter/Space。
- `imgview-img` 用 1×1 透明占位图，避免空 src 告警。
- 用 C:/Users/28162/.dsh/skills/oil-ui/scripts/shoot.mjs 复检：issues=0；仅保留「白卡」「圆角分组」两项小红主题风格提示。
