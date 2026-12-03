# 示例

先构建 npm 包，示例会从 `dist` 目录加载构建结果。

```bash
npm run build
npm run dev:h5
npm run dev:react
```

H5 示例直接使用 `lamina-runtime/core` 和 DOM API。React 示例使用 `NavigationProvider`、`Region`、`Layer`、`useRegion` 和 `useLayer`。
