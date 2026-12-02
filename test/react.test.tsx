// @vitest-environment jsdom
import { act } from "react";
import { createRoot } from "react-dom/client";
import { describe, expect, it } from "vitest";
import {
  Layer,
  NavigationProvider,
  Region,
  useLayer,
  useRegion,
} from "../src/react/index.js";

function Home() {
  const region = useRegion();
  return (
    <button onClick={() => region.push("detail")} data-testid="open-detail">
      open
    </button>
  );
}

function Detail() {
  const layer = useLayer();
  const region = useRegion();
  return (
    <button onClick={() => region.pop()} data-testid="close-detail">
      {String(layer.params ?? "detail")}
    </button>
  );
}

describe("React adapter", () => {
  it("renders a default layer and preserves the previous layer while covered", async () => {
    const container = document.createElement("div");
    document.body.appendChild(container);
    const root = createRoot(container);

    await act(async () => {
      root.render(
        <NavigationProvider>
          <Region id="main">
            <Layer name="home" default>
              <Home />
            </Layer>
            <Layer name="detail">
              <Detail />
            </Layer>
          </Region>
        </NavigationProvider>,
      );
    });

    const openButton = container.querySelector("[data-testid='open-detail']") as HTMLButtonElement;
    expect(openButton).toBeTruthy();
    await act(async () => openButton.click());
    expect(container.querySelector("[data-testid='close-detail']")).toBeTruthy();
    expect(container.querySelector("[data-testid='open-detail']")).toBeTruthy();

    await act(async () =>
      (container.querySelector("[data-testid='close-detail']") as HTMLButtonElement).click(),
    );
    expect(container.querySelector("[data-testid='close-detail']")).toBeFalsy();
    expect(container.querySelector("[data-testid='open-detail']")).toBeTruthy();

    await act(async () => root.unmount());
    container.remove();
  });
});
