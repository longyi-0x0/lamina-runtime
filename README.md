# Lamina

Lamina is a browser-first UI instance runtime. It manages Region navigation spaces, Layer instances, Layer lifetimes and movement between Regions. The core package has no React dependency. React support is provided by `lamina-runtime/react`.

## Install

```bash
npm install lamina-runtime react react-dom
```

## Core runtime

```ts
import { createNavigation, defineLayer } from "lamina-runtime/core";

const navigation = createNavigation();
const main = navigation.createRegion({ id: "main" });

main.register({
  id: "local:main:home",
  name: "home",
  scope: "local",
  instances: "multiple",
});

const home = main.push("home");

const Editor = defineLayer({
  name: "editor",
  instances: "single",
});
const editor = navigation.createLayer(Editor, { file: "src/main.ts" });
editor.attach(main, { lifetime: "independent" });
```

Local `push` creates a new Layer instance. Popping a local Layer destroys it. A singleton Global Layer moves when it is attached to a different Region. A multiple-instance Global Layer creates independent instances through `createLayer`.

## React adapter

```tsx
import {
  Layer,
  NavigationProvider,
  Region,
  useRegion,
} from "lamina-runtime/react";

function Home() {
  const region = useRegion();
  return <button onClick={() => region.push("detail")}>Open detail</button>;
}

export function App() {
  return (
    <NavigationProvider>
      <Region id="main">
        <Layer name="home" default>
          <Home />
        </Layer>
        <Layer name="detail">
          <div>Detail</div>
        </Layer>
      </Region>
    </NavigationProvider>
  );
}
```

The adapter keeps covered Layer components mounted. Only the top Layer in a Region is visible and interactive. `useLayer()` provides the current instance ID, parameters, visibility and a handle for the current Layer.

## Overlay

Mount one `OverlayRegion` near the root of the application. Overlay content can then be opened imperatively from any component.

```tsx
import { OverlayRegion, useOverlay } from "lamina-runtime/react";

function App() {
  return (
    <NavigationProvider>
      <Region id="main">...</Region>
      <OverlayRegion />
    </NavigationProvider>
  );
}

function OpenDialogButton() {
  const overlay = useOverlay();
  return <button onClick={() => overlay.open(EditDialog, { id: "p-1" })}>Edit</button>;
}
```

## History adapter

The core does not prescribe a URL shape. The adapter connects application-specific parsing and serialization to the Runtime.

```ts
  const history = createHistoryAdapter(navigation, {
  read: () => parseLocation(window.location),
  write: (state) => writeLocation(state),
  serialize: (snapshot) => serializeNavigation(snapshot),
  restore: (state) => restoreNavigation(navigation, state),
});
```

## Development

```bash
npm install
npm run typecheck
npm test
npm run build
```

The package is currently an initial `0.1.0` implementation. The public API may still evolve before the first stable release.

## Documentation

- [中文文档](./README.zh.md)
- [中文 API 文档](./docs/README.zh.md)
