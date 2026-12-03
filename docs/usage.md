# 开发者使用方式

## 普通页面

```tsx
<Region id="main">
  <Layer name="home" default>
    <Home />
  </Layer>
  <Layer name="project">
    <Project />
  </Layer>
</Region>
```

```tsx
const region = useRegion();
region.push("project", { projectId: "p-1" });
```

Local Layer 每次 push 创建新的实例。pop 后实例销毁，再次进入会创建新的实例。

## 可移动界面

```ts
const Editor = defineLayer({
  name: "editor",
  component: EditorView,
  instances: "multiple",
});

const editor = navigation.createLayer(Editor, { file: "src/main.ts" });
leftRegion.attach(editor, { lifetime: "independent" });
navigation.moveLayer(editor.id, rightRegion.id);
```

## 单实例界面

```ts
const Inspector = defineLayer({
  name: "inspector",
  component: InspectorView,
  instances: "single",
});
```

同一个 Single Definition 只有一个实例。把它 attach 到另一个 Region 时，原 Region 中的放置关系消失。

## 递归 Region

```tsx
<Layer name="project">
  <ProjectPage />
  <Region id="project-content">
    <Layer name="overview" default>
      <Overview />
    </Layer>
    <Layer name="files">
      <Files />
    </Layer>
  </Region>
</Layer>
```

父 Layer 被遮挡时，子 Region 仍然挂载但不可见。父 Layer 销毁时，普通后代递归销毁，Independent Global Layer 转为 Detached。

## 示例

```bash
pnpm run build
pnpm run dev:h5
pnpm run dev:react
```
