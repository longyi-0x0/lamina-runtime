# Lamina 文档

## 文档导航

- [核心 API](./core.md)
- [React API](./react.md)
- [开发者使用方式](./usage.md)
- [H5 与 React 示例](../examples/README.md)

## 核心模型

- `Region` 是独立的界面导航空间。
- `Layer` 是界面实例。
- `Placement` 表示 Layer 在 Region 栈中的放置关系。
- 栈顶 Layer 当前可见并接收常规交互。
- 被遮挡的 Layer 继续挂载并保留组件状态。
- Local Layer 适合普通页面。
- Global Layer 适合编辑器、终端和工具窗口。

## 包入口

```ts
import { createNavigation, defineLayer } from "lamina-runtime/core";
import { NavigationProvider, Region, Layer } from "lamina-runtime/react";
```

- [测试体系](./testing.zh.md)
