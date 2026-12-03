import React from "react";
import { createRoot } from "react-dom/client";
import {
  Layer,
  NavigationProvider,
  OverlayRegion,
  Region,
  useLayer,
  useRegion,
} from "../../dist/react/index.js";

function Home() {
  const region = useRegion();
  return (
    <article>
      <h2>首页</h2>
      <p className="muted">此页面通过 JSX 声明，并位于主区域的导航栈中。</p>
      <button onClick={() => region.push("detail", { projectId: "p-1" })}>打开详情</button>
    </article>
  );
}

function Detail() {
  const region = useRegion();
  const layer = useLayer();
  return (
    <article>
      <h2>详情</h2>
      <p className="muted">项目：{String((layer.params as { projectId?: string })?.projectId)}</p>
      <button onClick={() => region.pop()}>返回</button>
    </article>
  );
}

function App() {
  return (
    <NavigationProvider>
      <main>
        <h1>Lamina React</h1>
        <p className="muted">被覆盖的层仍保持挂载，只有栈顶层接收交互。</p>
        <Region id="main">
          <Layer name="home" default>
            <Home />
          </Layer>
          <Layer name="detail">
            <Detail />
          </Layer>
        </Region>
        <OverlayRegion />
      </main>
    </NavigationProvider>
  );
}

createRoot(document.getElementById("root")!).render(<App />);
