# 示例与测试场景

示例是可执行的场景实验室，也作为浏览器测试的测试夹具。

```bash
pnpm run build
pnpm run dev:h5
pnpm run dev:react
```

H5 场景展示本地区域中的详情栈、可在区域之间移动的单例全局编辑器、多个独立终端、底部插入、置顶、销毁和重建、半透明 Sheet 浮层、重置行为、事件日志和 JSON 导航快照。React 场景展示 JSX 声明、被覆盖后继续挂载的 Layer、浮层区域，以及详情页中的嵌套导航区域。

使用 `pnpm run test:all` 运行完整验证。Vitest 覆盖运行时和适配器契约，Playwright 使用 Chromium 驱动两个示例，并覆盖桌面和移动视口。首次运行前执行 `pnpm exec playwright install chromium` 安装浏览器。
