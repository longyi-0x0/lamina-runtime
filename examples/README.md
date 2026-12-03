# 示例

先构建项目，示例会从 `dist` 目录加载构建结果。

```bash
pnpm run build
pnpm run dev:h5
pnpm run dev:react
```

H5 示例直接使用 `lamina-runtime/core` 和 DOM API。React 示例使用 `NavigationProvider`、`Region`、`Layer`、`useRegion` 和 `useLayer`。
