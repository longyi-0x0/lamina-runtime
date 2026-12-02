# React API

React API 位于 `lamina-runtime/react`。

## NavigationProvider

```tsx
<NavigationProvider navigation={navigation?}>
  {children}
</NavigationProvider>
```

传入 `navigation` 时使用指定 Runtime。省略时创建新的 Runtime。

## Region

```tsx
<Region id="main" name="Main">
  <Layer name="home" default>
    <HomePage />
  </Layer>
  <Layer name="detail">
    <DetailPage />
  </Layer>
</Region>
```

Props：

```ts
interface RegionProps {
  id?: string;
  name?: string;
  children?: ReactNode;
  className?: string;
  style?: CSSProperties;
}
```

## Layer

```tsx
<Layer name="detail" default={false}>
  <DetailPage />
</Layer>
```

`Layer` 是 Local Definition 的声明。进入它需要调用 `useRegion().push(name, params)`。

## Hooks

```ts
useNavigation(): NavigationRuntime
useRegion(): RegionController
useLayer(): LayerHookValue
useOverlay(): OverlayController
```

`useLayer` 返回：

```ts
interface LayerHookValue {
  id: LayerId;
  handle: LayerHandle;
  params: unknown;
  visible: boolean;
  attached: boolean;
}
```

组件可以通过 `useLayer().params` 获取当前实例参数。

## OverlayRegion

```tsx
<NavigationProvider>
  <Region id="main">...</Region>
  <OverlayRegion />
</NavigationProvider>
```

Overlay Region 的内部 ID 是 `__lamina_overlay__`。

## useOverlay

```tsx
function OpenDialogButton() {
  const overlay = useOverlay();
  const handle = overlay.open(EditDialog, { projectId: "p-1" });

  return <button onClick={() => overlay.close(handle)}>Close</button>;
}
```

```ts
interface OverlayController {
  open(
    component: ComponentType<any>,
    params?: unknown,
    options?: { lifetime?: "region" | "independent" },
  ): LayerHandle;
  close(layer: LayerHandle | LayerId): void;
}
```

调用前需要在 Provider 内挂载 `OverlayRegion`。

## React 生命周期语义

- 被遮挡的 Layer 保持挂载。
- 当前栈顶 Layer 接收常规交互。
- 跨 Region 移动会保留组件身份和本地 state。
- Independent Layer Detached 时进入内部屏幕外 Surface。
- 显式销毁后才卸载组件树。
