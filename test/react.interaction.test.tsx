// @vitest-environment jsdom
import { act } from "react";
import { createRoot } from "react-dom/client";
import { describe, expect, it } from "vitest";
import { Layer, NavigationProvider, OverlayRegion, Region, useLayer, useOverlay, useRegion } from "../src/react/index.js";

function Home() {
  const region = useRegion();
  return <section data-testid="home"><button onClick={() => region.push("detail", { id: "p-1" })}>detail</button></section>;
}
function Detail() {
  const region = useRegion();
  const layer = useLayer();
  return <section data-testid="detail"><span>{String((layer.params as { id?: string }).id)}</span><button onClick={() => region.pop()}>back</button></section>;
}
function OverlayButton() {
  const overlay = useOverlay();
  return <button onClick={() => overlay.open(Overlay)}>overlay</button>;
}
function Overlay() {
  const overlay = useOverlay();
  const layer = useLayer();
  return <section data-testid="overlay"><span>{layer.visible ? "visible" : "hidden"}</span><button onClick={() => overlay.close(layer.handle)}>close</button></section>;
}

function App() {
  return <NavigationProvider><OverlayButton /><Region id="main"><Layer name="home" default><Home /></Layer><Layer name="detail"><Detail /></Layer></Region><OverlayRegion /></NavigationProvider>;
}

describe("React adapter interaction contract", () => {
  it("keeps covered layers mounted and toggles visibility through the stack", async () => {
    const container = document.createElement("div");
    document.body.appendChild(container);
    const root = createRoot(container);
    await act(async () => root.render(<App />));
    expect(container.querySelector("[data-testid='home']")).toBeTruthy();
    await act(async () => (container.querySelector("[data-testid='home'] button") as HTMLButtonElement).click());
    expect(container.querySelector("[data-testid='home']")).toBeTruthy();
    expect(container.querySelector("[data-testid='detail']")).toBeTruthy();
    expect(container.querySelector("[data-lamina-layer][aria-hidden='false'] [data-testid='detail']")).toBeTruthy();
    await act(async () => (container.querySelector("[data-testid='detail'] button") as HTMLButtonElement).click());
    expect(container.querySelector("[data-testid='detail']")).toBeFalsy();
    await act(async () => root.unmount());
    container.remove();
  });

  it("opens and closes an overlay through the overlay region", async () => {
    const container = document.createElement("div");
    document.body.appendChild(container);
    const root = createRoot(container);
    await act(async () => root.render(<App />));
    await act(async () => (container.querySelector("button") as HTMLButtonElement).click());
    expect(container.querySelector("[data-testid='overlay']")).toBeTruthy();
    await act(async () => (container.querySelector("[data-testid='overlay'] button") as HTMLButtonElement).click());
    expect(container.querySelector("[data-testid='overlay']")).toBeFalsy();
    await act(async () => root.unmount());
    container.remove();
  });
});
