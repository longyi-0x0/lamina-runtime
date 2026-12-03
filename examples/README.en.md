# Examples

Build the package first so the examples can import `dist`.

```bash
npm run build
npm run dev:h5
npm run dev:react
```

For production example builds, run `npx vite build --config examples/h5/vite.config.js` or `npx vite build --config examples/react/vite.config.js`.

The H5 example uses `lamina-runtime/core` concepts directly with DOM APIs. The React example uses `NavigationProvider`, `Region`, `Layer`, `useRegion` and `useLayer`.
