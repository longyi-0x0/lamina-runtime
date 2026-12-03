import React from "react";
import { createRoot } from "react-dom/client";
import {
  Layer,
  NavigationProvider,
  OverlayRegion,
  Region,
  useLayer,
  useNavigation,
  useOverlay,
  useRegion,
} from "../../dist/react/index.js";

function Home() {
  const region = useRegion();
  return (
    <article data-testid="home-surface">
      <p className="eyebrow">本地 Layer</p>
      <h2>首页</h2>
      <p className="muted">详情 Layer 覆盖后，首页仍会保持挂载。</p>
      <button data-testid="open-detail" onClick={() => region.push("detail", { projectId: "p-1" })}>打开详情</button>
    </article>
  );
}

function Detail() {
  const region = useRegion();
  const navigation = useNavigation();
  const layer = useLayer();
  const projectId = (layer.params as { projectId?: string })?.projectId;
  return (
    <article data-testid="detail-surface">
      <p className="eyebrow">本地 Layer</p>
      <h2>详情</h2>
      <p className="muted">项目：{projectId}</p>
      <button data-testid="close-detail" onClick={() => region.pop()}>返回</button>
      <button data-testid="open-files" onClick={() => navigation.getRegion("detail-content").push("files")}>打开文件</button>
    </article>
  );
}

function Files() {
  const region = useRegion();
  return (
    <section data-testid="files-content">
      <h3>文件</h3>
      <button data-testid="close-files" onClick={() => region.pop()}>返回概览</button>
    </section>
  );
}

function OverlayButton() {
  const overlay = useOverlay();
  return <button data-testid="open-overlay" onClick={() => overlay.open(Overlay)}>打开浮层</button>;
}

function Overlay() {
  const overlay = useOverlay();
  const layer = useLayer();
  return (
    <article data-testid="overlay-surface" className="overlay">
      <h2>浮层</h2>
      <p className="muted">独立浮层 ID：{layer.id}</p>
      <button data-testid="close-overlay" onClick={() => overlay.close(layer)}>关闭浮层</button>
    </article>
  );
}

function App() {
  return (
    <NavigationProvider>
      <main>
        <h1>Lamina React 场景</h1>
        <p className="muted">通过 React 声明体验本地导航和基于 Portal 的浮层区域。</p>
        <div className="toolbar"><OverlayButton /></div>
        <section className="region-panel">
          <h2>主区域</h2>
          <Region id="main">
            <Layer name="home" default><Home /></Layer>
            <Layer name="detail"><Detail /></Layer>
          </Region>
          <Region id="detail-content">
            <Layer name="overview" default><section data-testid="detail-content"><h3>项目概览</h3></section></Layer>
            <Layer name="files"><Files /></Layer>
          </Region>
        </section>
        <OverlayRegion />
      </main>
    </NavigationProvider>
  );
}

createRoot(document.getElementById("root")!).render(<App />);
