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
      <h2>Home</h2>
      <p className="muted">This page is declared with JSX and lives in the main Region stack.</p>
      <button onClick={() => region.push("detail", { projectId: "p-1" })}>Open detail</button>
    </article>
  );
}

function Detail() {
  const region = useRegion();
  const layer = useLayer();
  return (
    <article>
      <h2>Detail</h2>
      <p className="muted">Project: {String((layer.params as { projectId?: string })?.projectId)}</p>
      <button onClick={() => region.pop()}>Back</button>
    </article>
  );
}

function App() {
  return (
    <NavigationProvider>
      <main>
        <h1>Lamina React</h1>
        <p className="muted">Covered Layers remain mounted while the top Layer receives interaction.</p>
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
