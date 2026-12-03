import { describe, expect, it, vi } from "vitest";
import {
  createHistoryAdapter,
  createNavigation,
  defineLayer,
  NavigationError,
} from "../src/core/index.js";

describe("NavigationRuntime lifecycle and ordering", () => {
  it("notifies subscribers once for a batched attach and exposes immutable snapshots", () => {
    const navigation = createNavigation();
    const region = navigation.createRegion({ id: "main" });
    const layer = navigation.createLayer(defineLayer({ id: "editor", name: "editor", instances: "single" }));
    const listener = vi.fn();
    navigation.subscribe(listener);

    region.attach(layer, { lifetime: "independent" });
    const snapshot = navigation.getSnapshot();
    snapshot.regions.main.stack.push("mutated");

    expect(listener).toHaveBeenCalledTimes(1);
    expect(navigation.getRegionSnapshot("main").stack).toHaveLength(1);
  });

  it("supports top, bottom, before, after, bringToFront, and sendToBack ordering", () => {
    const navigation = createNavigation();
    const region = navigation.createRegion({ id: "main" });
    const definition = defineLayer({ name: "global", instances: "multiple" });
    const first = navigation.createLayer(definition);
    const second = navigation.createLayer(definition);
    const third = navigation.createLayer(definition);

    region.attach(first, { position: "top" });
    region.attach(second, { position: "bottom" });
    region.attach(third, { position: { after: first.id } });
    expect(region.snapshot.stack.map((id) => navigation.getSnapshot().placements[id].layerId)).toEqual([
      second.id, first.id, third.id,
    ]);
    region.sendToBack(third.id);
    expect(region.snapshot.stack[0]).toBe(navigation.getSnapshot().placements[region.snapshot.stack[0]].id);
    region.bringToFront(second.id);
    expect(navigation.getSnapshot().placements[region.snapshot.stack.at(-1)!].layerId).toBe(second.id);
  });

  it("rejects invalid position targets and duplicate local definitions", () => {
    const navigation = createNavigation();
    const region = navigation.createRegion({ id: "main" });
    const definition = { id: "detail", name: "detail", scope: "local" as const, instances: "multiple" as const };
    region.register(definition);
    expect(() => region.register({ ...definition, id: "other" })).toThrowError(
      expect.objectContaining<Partial<NavigationError>>({ code: "DUPLICATE_DEFINITION" }),
    );
    const layer = navigation.createLayer(defineLayer({ name: "editor" }));
    expect(() => region.attach(layer, { position: { before: "missing" } })).toThrowError(
      expect.objectContaining<Partial<NavigationError>>({ code: "INVALID_POSITION" }),
    );
  });

  it("preserves independent layers when a region is destroyed", () => {
    const navigation = createNavigation();
    const region = navigation.createRegion({ id: "main" });
    const definition = defineLayer({ id: "editor", name: "editor", instances: "single" });
    const layer = navigation.createLayer(definition);
    region.attach(layer, { lifetime: "independent" });
    navigation.destroyRegion(region.id);
    expect(layer.snapshot.status).toBe("detached");
    expect(layer.snapshot.attachment).toBeUndefined();
  });

  it("destroys descendant regions and their region-lifetime layers", () => {
    const navigation = createNavigation();
    const main = navigation.createRegion({ id: "main" });
    main.register({ id: "parent", name: "parent", scope: "local", instances: "multiple" });
    const parent = main.push("parent");
    const child = navigation.createRegion({ id: "child", parentLayerId: parent.id });
    child.register({ id: "child-page", name: "child-page", scope: "local", instances: "multiple" });
    const childLayer = child.push("child-page");
    parent.destroy();
    expect(childLayer.snapshot.status).toBe("destroyed");
    expect(() => navigation.getRegion("child")).toThrowError(
      expect.objectContaining<Partial<NavigationError>>({ code: "REGION_NOT_FOUND" }),
    );
  });
});

describe("createHistoryAdapter", () => {
  it("serializes changes and restores without writing during restore", async () => {
    const navigation = createNavigation();
    const region = navigation.createRegion({ id: "main" });
    region.register({ id: "home", name: "home", scope: "local", instances: "multiple" });
    const writes: unknown[] = [];
    let stored: unknown;
    const adapter = createHistoryAdapter(navigation, {
      read: () => stored,
      write: (state) => { stored = state; writes.push(state); },
      serialize: (snapshot) => snapshot.regions.main.stack.length,
      restore: async (state) => {
        if (state === 1 && region.snapshot.stack.length === 0) region.push("home");
      },
    });

    region.push("home");
    expect(stored).toBe(1);
    const writesBeforeRestore = writes.length;
    await adapter.restore();
    expect(writes).toHaveLength(writesBeforeRestore);
    adapter.sync();
    expect(writes).toHaveLength(writesBeforeRestore + 1);
    adapter.dispose();
    region.pop();
    expect(writes).toHaveLength(writesBeforeRestore + 1);
  });
});
