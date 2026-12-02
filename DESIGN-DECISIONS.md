# Lamina 设计决策

本文档把 Region / Layer 架构书中的待决问题收敛为第一版开发者契约。Lamina 的核心运行时面向 H5，React 通过独立适配器接入。

## 1. 开发者心智模型

- `Region` 是一个界面导航空间。
- `Layer` 是一个界面实例。
- `Region` 内部维护从底到顶的 Layer 栈。
- 栈顶 Layer 当前可见并接收常规交互。
- 被遮挡的 Layer 继续挂载，组件状态继续保留。
- Local Layer 适合页面路径，Global Layer 适合编辑器、终端和工具窗口。

## 2. 实例策略

### Local Layer

Local Layer 默认采用 `transient` 语义。

```text
push("detail") -> 创建新实例
pop()          -> 销毁当前实例
再次 push      -> 创建另一个新实例
```

因此，`/a/b/c` 返回 `/a/b` 时，`c` 被卸载。之后再次进入 `/a/b/c` 会得到新的实例。Runtime 可以在内部做资源优化，但开发者观察到的实例身份和本地状态必须符合上述语义。

### Global Layer

Global Layer 由 Definition 配置实例策略。

```ts
defineLayer({
  name: "editor",
  component: EditorView,
  instances: "single" | "multiple",
});
```

- `single` 表示 Definition 只有一个实例。把它 attach 到新 Region 时，源 Region 中的放置关系原子移除，实例移动到目标 Region。
- `multiple` 表示每次 `createLayer` 都创建独立实例。每个实例有独立参数、状态和移动关系。

第一版不引入 Spring 风格的多级 scope。需要按业务键复用时，应用可以自己维护实例句柄。后续再增加 `keyed` 策略。

## 3. 生命周期

```ts
region.attach(layer, {
  lifetime: "region" | "independent",
});
```

- Local Layer 始终由 Region 管理，离开栈时销毁。
- Global Layer 默认使用 `region`，离开栈时销毁。
- `independent` 实例离开用户 Region 后进入 Runtime 内部的 Detached Surface。它保留 React 挂载和组件状态，之后可以重新 attach。
- Detached Surface 是内部实现，不作为开发者需要管理的公共 Region。
- 第一版不自动暂停 Effect、计时器和网络请求。应用可以根据 `attached` 或 `visible` 状态主动暂停业务工作。
- 显式 `destroyLayer` 永远销毁实例及其子树。

## 4. 声明式和命令式 API

普通页面采用简单的 JSX 声明。

```tsx
<Region name="main">
  <Layer name="home" default>
    <HomePage />
  </Layer>
  <Layer name="detail">
    <DetailPage />
  </Layer>
</Region>
```

复杂界面采用命令式 API。

```ts
const editor = navigation.createLayer(EditorDefinition, {
  file: "src/main.ts",
});

rightRegion.attach(editor, {
  lifetime: "independent",
});
```

`push` 默认只查找当前 Region 的直接 Definition。它不会隐式穿越后代 Region。

## 5. 跨 Region 移动

```ts
navigation.moveLayer(layer, targetRegion, {
  position: "top",
});
```

默认移动到目标 Region 栈顶，因为移动后的界面通常需要立即显示。第一版同时支持以下位置形式。

```ts
{ position: "top" }
{ position: "bottom" }
{ position: { before: anotherLayerId } }
{ position: { after: anotherLayerId } }
```

移动是一次原子操作，实例身份、组件状态、子 Region 和后代 Layer 都保留。

## 6. Overlay

Runtime 提供一个内部注册的 Overlay Region。它位于普通布局的顶层，并按用途提供多个内部通道。

- `dialog` 维护模态窗口栈。
- `popover` 维护锚定浮层。
- `toast` 维护通知队列。

应用优先使用封装后的 API。

```ts
dialog.open(EditDialog, params);
popover.open(anchor, Menu, params);
toast.show({ message: "Saved" });
```

这些 API 最终仍然创建和管理 Layer。开发者不需要手动创建 Overlay Region，也不需要直接操作内部通道。

## 7. URL 和 History

`@lamina/core` 不依赖 URL。第一版提供轻量的官方 History Adapter，路径解析和序列化规则由应用提供。

```ts
createHistoryAdapter({
  read: () => parseLocation(location),
  write: (state) => updateLocation(state),
});
```

浏览器 Back / Forward 由 Adapter 恢复 Runtime 状态。恢复 Local Layer 时按应用提供的路径重新创建实例，因此不会隐式恢复已销毁实例的 React 本地 state。

## 8. 快照

第一版不提供完整持久化恢复系统。Runtime 提供只读状态订阅和开发者可调用的结构化状态读取能力，便于 History Adapter 和调试工具使用。

快照只表达 Definition、Instance、Placement、Region 栈和参数。React 本地 state 不属于核心快照。

## 9. 默认交互规则

- 每个 Region 只有栈顶 Layer 接收常规键盘和指针事件。
- 被遮挡 Layer 继续挂载，但渲染层将其标记为不可交互，并设置适当的 `inert` 或无障碍隐藏状态。
- Region 可以为空。`default` 只在 Region 首次初始化时生效。
- 动画可以暂时同时渲染旧 Layer 和新 Layer，但逻辑栈顶立即切换，交互焦点只属于新栈顶。

## 10. Runtime 约束

- 每个 Instance 同时最多有一个用户可见 Placement。
- `topLayerId` 和 `visible` 都是派生状态，不作为独立权威数据保存。
- 所有变更在一个 Runtime transaction 中提交，并在提交后统一通知订阅者。
- 非法操作返回稳定错误类型，例如未知 Definition、已销毁 Instance、重复 attach、移动 Local Layer 和目标 Region 不存在。
- Region 与 Definition 使用稳定运行时 ID。`name` 只用于局部查找，不作为全局身份。

