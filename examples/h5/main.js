import { createNavigation, defineLayer } from "../../dist/core/index.js";

const navigation = createNavigation();
const main = navigation.createRegion({ id: "main", name: "主区域" });
const tools = navigation.createRegion({ id: "tools", name: "工具区域" });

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
  element.innerHTML = `<h3>${title}</h3><p>${body}</p><p class="muted">层 ID：<code>${layerId}</code></p>`;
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
factories.set(home.id, () => surfaceFor(home.id, "首页", "此层由本地区域的 push 操作创建。"));
navigation.subscribe(render);
render();

document.querySelector("#open-detail").addEventListener("click", () => {
  const detail = main.push("detail", { openedAt: Date.now() });
  factories.set(detail.id, () => surfaceFor(detail.id, "详情", "每次 push 都会创建一个新的本地层实例。"));
  render();
});

document.querySelector("#pop").addEventListener("click", () => {
  main.pop();
  render();
});

document.querySelector("#open-editor").addEventListener("click", () => {
  if (!editor) {
    editor = navigation.createLayer(editorDefinition, { file: "src/main.ts" });
    factories.set(editor.id, () => surfaceFor(editor.id, "编辑器", "此独立全局层可以在不同区域之间移动。"));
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
