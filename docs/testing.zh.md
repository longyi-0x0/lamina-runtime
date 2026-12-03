# 测试体系

Lamina 的测试按状态机、适配器和真实浏览器分层。每层验证不同风险，不用浏览器测试替代所有单元测试，也不用人工检查替代可重复的交互回归。

## 自动化层级

| 层级 | 工具 | 关注点 | 入口 |
| --- | --- | --- | --- |
| Core contract | Vitest | Region、Layer、Placement、生命周期、排序、错误、history adapter | `test/core.test.ts`、`test/core.lifecycle.test.ts` |
| React adapter | Vitest + jsdom | JSX 声明、参数、覆盖挂载、OverlayRegion、DOM 可见性 | `test/react.test.tsx`、`test/react.interaction.test.tsx` |
| Browser E2E | Playwright + Chromium | H5 和 React 示例的真实点击、移动视口、跨 Region、多实例、排序、销毁重建、半透明浮层和嵌套导航流程 | `e2e/h5.spec.ts`、`e2e/react.spec.ts` |
| Human / device | 测试执行表 | 真机、微信容器、系统返回、弱网、视觉、字体和兼容性 | 发布前执行 |

## 人工执行表

| 编号 | 环境 | 前置条件 | 操作 | 预期结果 | 实际结果 | 通过 | 备注 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| H5-001 | iPhone Safari | H5 首页已打开 | 点击打开详情，再点击返回 | 详情和首页切换正常，没有白屏 |  |  |  |
| H5-002 | Android Chrome | H5 首页已打开 | 连续打开两个详情，再连续返回 | 每次返回只弹出最上层实例 |  |  |  |
| H5-003 | 微信内置浏览器 | H5 首页已打开 | 点击打开编辑器，再点击将编辑器移至主区 | 编辑器从工具区移到主区，布局不溢出 |  |  |  |
| H5-004 | iPhone 横屏 | H5 首页已打开 | 打开 Detail 和 Editor | 文本、按钮和 Region 不发生横向滚动 |  |  |  |
| H5-005 | Android 弱网 | 网络限速后打开页面 | 快速重复点击主要操作 | 页面不白屏，不出现重复或无法关闭的 Layer |  |  |  |
| H5-006 | iOS 系统返回 | Detail 已打开 | 使用系统返回手势 | 返回行为符合产品约定，页面状态不丢失 |  |  |  |

## 本地运行

```bash
pnpm run typecheck
pnpm test
pnpm exec playwright install chromium
pnpm run test:e2e
```

`pnpm run test:all` 会连续执行 Vitest 和 Playwright 回归。Playwright 首次安装浏览器后即可运行。
