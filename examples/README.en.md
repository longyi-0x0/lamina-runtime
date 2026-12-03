# Examples

Build the package first so the examples can import `dist`.

```bash
pnpm run build
pnpm run dev:h5
pnpm run dev:react
```

For production example builds, run `pnpm exec vite build --config examples/h5/vite.config.js` or `pnpm exec vite build --config examples/react/vite.config.js`.

The H5 example uses `lamina-runtime/core` concepts directly with DOM APIs. The React example uses `NavigationProvider`, `Region`, `Layer`, `useRegion` and `useLayer`.
