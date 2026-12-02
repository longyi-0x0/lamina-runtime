import { createNavigation, defineLayer } from "../../dist/core/index.js";

const navigation = createNavigation();
const main = navigation.createRegion({ id: "main", name: "Main" });
const tools = navigation.createRegion({ id: "tools", name: "Tools" });

main.register({ id: "home", name: "home", scope: "local", instances: "multiple" });
main.register({ id: "detail", name: "detail", scope: "local", instances: "multiple" });

const editorDefinition = defineLayer({
  id: "editor",
  name: "editor",
  instances: "single",
});

const factories = new Map();
const surfaces = new Map();
let editor;

function surfaceFor(layerId, title, body) {
  const element = document.createElement("article");
  element.dataset.layer = layerId;
  element.innerHTML = `<h3>${title}</h3><p>${body}</p><p class="muted">Layer id: <code>${layerId}</code></p>`;
  return element;
}

function render() {
  const snapshot = navigation.getSnapshot();
  for (const regionId of ["main", "tools"]) {
    const region = snapshot.regions[regionId];
    const host = document.querySelector(`[data-region="${regionId}"]`);
    if (!region || !host) continue;
    const activePlacement = region.stack.at(-1);
    for (const placementId of region.stack) {
      const placement = snapshot.placements[placementId];
      const layer = snapshot.layers[placement.layerId];
      let element = surfaces.get(layer.id);
      if (!element) {
        const factory = factories.get(layer.id);
        if (!factory) continue;
        element = factory();
        surfaces.set(layer.id, element);
      }
      element.hidden = placementId !== activePlacement;
      if (element.parentElement !== host) host.appendChild(element);
    }
  }
  document.querySelector("#status").textContent = JSON.stringify(snapshot, null, 2);
}

const home = main.push("home");
factories.set(home.id, () => surfaceFor(home.id, "Home", "This Layer is created by a local push."));
navigation.subscribe(render);
render();

document.querySelector("#open-detail").addEventListener("click", () => {
  const detail = main.push("detail", { openedAt: Date.now() });
  factories.set(detail.id, () => surfaceFor(detail.id, "Detail", "Push creates a fresh local Layer instance."));
  render();
});

document.querySelector("#pop").addEventListener("click", () => {
  main.pop();
  render();
});

document.querySelector("#open-editor").addEventListener("click", () => {
  if (!editor) {
    editor = navigation.createLayer(editorDefinition, { file: "src/main.ts" });
    factories.set(editor.id, () => surfaceFor(editor.id, "Editor", "This independent Global Layer can move between Regions."));
  }
  if (!editor.snapshot.attachment) {
    tools.attach(editor, { lifetime: "independent" });
  }
  render();
});

document.querySelector("#move-editor").addEventListener("click", () => {
  if (!editor) return;
  navigation.moveLayer(editor.id, main.id);
  render();
});
