import { describe, expect, it } from "vitest";
import {
  createNavigation,
  defineLayer,
  NavigationError,
} from "../src/core/index.js";

describe("NavigationRuntime", () => {
  it("creates a fresh local instance for every push and destroys it on pop", () => {
    const navigation = createNavigation();
    const region = navigation.createRegion({ id: "main" });
    region.register({
      id: "local:main:detail",
      name: "detail",
      scope: "local",
      instances: "multiple",
    });

    const first = region.push("detail", { id: 1 });
    expect(first.snapshot.status).toBe("attached");
    region.pop();
    expect(first.snapshot.status).toBe("destroyed");

    const second = region.push("detail", { id: 1 });
    expect(second.id).not.toBe(first.id);
    expect(second.snapshot.status).toBe("attached");
  });

  it("moves a singleton and removes it from the source region", () => {
    const navigation = createNavigation();
    const left = navigation.createRegion({ id: "left" });
    const right = navigation.createRegion({ id: "right" });
    const editor = defineLayer({
      id: "editor",
      name: "editor",
      instances: "single",
    });
    const instance = navigation.createLayer(editor, { file: "main.ts" });

    left.attach(instance, { lifetime: "independent" });
    right.attach(instance);

    expect(left.snapshot.stack).toHaveLength(0);
    expect(right.snapshot.stack).toHaveLength(1);
    expect(instance.snapshot.status).toBe("attached");
    expect(instance.snapshot.attachment?.regionId).toBe("right");
  });

  it("detaches independent layers without destroying them", () => {
    const navigation = createNavigation();
    const region = navigation.createRegion({ id: "main" });
    const definition = defineLayer({ name: "editor", instances: "multiple" });
    const instance = navigation.createLayer(definition, { file: "main.ts" });
    region.attach(instance, { lifetime: "independent" });

    region.pop();

    expect(instance.snapshot.status).toBe("detached");
    instance.attach(region);
    expect(instance.snapshot.status).toBe("attached");
  });

  it("rejects moving local layers", () => {
    const navigation = createNavigation();
    const left = navigation.createRegion({ id: "left" });
    const right = navigation.createRegion({ id: "right" });
    left.register({ id: "local", name: "local", scope: "local", instances: "multiple" });
    const local = left.push("local");

    expect(() => navigation.moveLayer(local.id, right.id)).toThrowError(
      expect.objectContaining<Partial<NavigationError>>({ code: "LOCAL_LAYER_MOVE" }),
    );
  });
});
