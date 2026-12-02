# Lamina

Lamina 是一个面向浏览器的 UI 实例运行时。核心 Runtime 管理 Region、Layer、Placement、生命周期和跨 Region 移动。React 通过独立适配器接入。

## 安装

```bash
npm install lamina-runtime
```

React 项目还需要安装 React 和 React DOM。

```bash
npm install react react-dom
```

## 包入口

```ts
import { createNavigation } from "lamina-runtime/core";
import { NavigationProvider, Region, Layer } from "lamina-runtime/react";
```

## 快速示例

```tsx
<NavigationProvider>
  <Region id="main">
    <Layer name="home" default>
      <HomePage />
    </Layer>
    <Layer name="detail">
      <DetailPage />
    </Layer>
  </Region>
</NavigationProvider>
```

```tsx
const region = useRegion();
region.push("detail", { projectId: "p-1" });
```

普通 Local Layer 每次 push 都会创建新实例。pop 后实例销毁，再次进入会创建新的实例。

## 开发命令

```bash
npm run typecheck
npm test
npm run build
npm run dev:h5
npm run dev:react
```

## 文档

- [完整文档](./docs/README.zh.md)
- [核心 API](./docs/core.zh.md)
- [React API](./docs/react.zh.md)
- [使用方式](./docs/usage.zh.md)
- [示例](./examples/README.zh.md)
