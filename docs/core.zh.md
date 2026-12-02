# 核心 API

核心 API 不依赖 React，适合原生 H5 和其他视图层适配器。

## 创建 Runtime

```ts
createNavigation(): NavigationRuntime
```

## Definition API

```ts
defineLayer({
  id?: string,
  name: string,
  component?: unknown,
  instances?: "single" | "multiple",
}): LayerDefinition
```

`single` 表示整个 Runtime 只有一个实例。把实例 attach 到新 Region 时会移动它。`multiple` 表示每次 `createLayer` 创建独立实例。

## NavigationRuntime

```ts
createRegion(options?: { id?: string; name?: string; parentLayerId?: string }): RegionController
getRegion(id: RegionId): RegionController
registerDefinition(definition: LayerDefinition, regionId?: RegionId): LayerDefinition
syncLocalDefinitions(regionId: RegionId, definitions: LayerDefinition[]): void
createLayer(definition: LayerDefinition, params?: unknown): LayerHandle
push(regionId: RegionId, name: string, params?: unknown): LayerHandle
pop(regionId: RegionId): LayerHandle | undefined
remove(regionId: RegionId, layerId: LayerId): void
attach(layerId: LayerId, regionId: RegionId, options?: AttachOptions): void
moveLayer(layerId: LayerId, targetRegionId: RegionId, options?: { position?: LayerPosition }): void
destroyLayer(layerId: LayerId): void
destroyRegion(regionId: RegionId): void
bringToFront(regionId: RegionId, layerId: LayerId): void
sendToBack(regionId: RegionId, layerId: LayerId): void
getLayer(layerId: LayerId): LayerSnapshot
getLayerDefinition(layerId: LayerId): LayerDefinition
getLocalDefinition(regionId: RegionId, name: string): LayerDefinition | undefined
getRegionSnapshot(regionId: RegionId): RegionSnapshot
getSnapshot(): NavigationSnapshot
subscribe(listener: () => void): () => void
registerDefaultLayer(regionId: RegionId, name: string, params?: unknown): void
```

`push` 每次创建新的 Local Layer 实例。`pop` 移除栈顶 Placement。`moveLayer` 保留实例身份、组件状态和子 Region。`destroyLayer` 明确销毁实例。

## RegionController

```ts
interface RegionController {
  readonly id: RegionId;
  readonly snapshot: RegionSnapshot;
  register(definition: LayerDefinition): LayerDefinition;
  push(name: string, params?: unknown): LayerHandle;
  pop(): LayerHandle | undefined;
  remove(layerId: LayerId): void;
  attach(layer: LayerHandle | LayerId, options?: AttachOptions): void;
  bringToFront(layerId: LayerId): void;
  sendToBack(layerId: LayerId): void;
}
```

## LayerHandle

```ts
interface LayerHandle {
  readonly id: LayerId;
  readonly snapshot: LayerSnapshot;
  attach(region: RegionController, options?: AttachOptions): void;
  destroy(): void;
}
```

## AttachOptions 和位置

```ts
interface AttachOptions {
  lifetime?: "region" | "independent";
  position?: LayerPosition;
}

type LayerPosition =
  | "top"
  | "bottom"
  | { before: LayerId }
  | { after: LayerId };
```

默认移动到目标 Region 栈顶。`region` 生命周期在移除 Placement 时销毁实例。`independent` 生命周期会把实例转为 Detached。

## History Adapter

```ts
createHistoryAdapter(runtime, {
  read: () => State,
  write: (state: State) => void,
  serialize: (snapshot: NavigationSnapshot) => State,
  restore: (state: State) => void | Promise<void>,
}): HistoryAdapter
```

History Adapter 不规定 pathname 格式。应用负责解析地址、序列化 Runtime 状态和恢复 Layer。

```ts
interface HistoryAdapter {
  restore(): void | Promise<void>;
  sync(): void;
  dispose(): void;
}
```

## 状态类型

```ts
type LayerInstances = "single" | "multiple";
type LayerLifetime = "region" | "independent";
```

Runtime 快照包含 `RegionSnapshot`、`LayerSnapshot`、`PlacementSnapshot` 和 `NavigationSnapshot`。React 本地 state 不属于快照。

## NavigationError

非法操作会抛出 `NavigationError`。错误码包括：

```text
REGION_NOT_FOUND
DEFINITION_NOT_FOUND
DUPLICATE_DEFINITION
LAYER_NOT_FOUND
LAYER_DESTROYED
LOCAL_LAYER_MOVE
LAYER_ALREADY_ATTACHED
INVALID_POSITION
INVALID_OPERATION
```
