import { createNavigation, defineLayer } from "../../dist/core/index.js";

const navigation = createNavigation();
const main = navigation.createRegion({ id: "main", name: "主区域" });
const tools = navigation.createRegion({ id: "tools", name: "工具区域" });
const overlay = navigation.createRegion({ id: "overlay", name: "浮层区域" });

main.register({ id: "home", name: "home", scope: "local", instances: "multiple" });
main.register({ id: "detail", name: "detail", scope: "local", instances: "multiple" });

const editorDefinition = defineLayer({ id: "editor", name: "editor", instances: "single" });
const terminalDefinition = defineLayer({ id: "terminal", name: "terminal", instances: "multiple" });
const sheetDefinition = defineLayer({ id: "sheet", name: "sheet", instances: "multiple" });
const factories = new Map();
const surfaces = new Map();
const events = [];
let editor;
const terminals = [];
let homeLayer;
let detailCount = 0;

function record(event, data = {}) {
  events.unshift({ event, ...data });
  events.splice(8);
}

function surfaceFor(layerId, title, body, actions = [], testId) {
  const element = document.createElement("article");
  element.dataset.layer = layerId;
  element.dataset.testid = testId ?? `${title.toLowerCase()}-surface`;
  element.innerHTML = `<div class="surface-heading"><span class="eyebrow">Layer</span><h3>${title}</h3></div><p>${body}</p><p class="muted">Layer ID：<code>${layerId}</code></p>`;
  for (const action of actions) {
    const button = document.createElement("button");
    button.type = "button";
    button.dataset.testid = action.testId;
    button.textContent = action.label;
    button.addEventListener("click", action.onClick);
    element.appendChild(button);
  }
  return element;
}

function render() {
  const snapshot = navigation.getSnapshot();
  for (const regionId of ["main", "tools", "overlay"]) {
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
      if (!element) continue;
      element.hidden = placementId !== activePlacement;
      element.dataset.active = String(placementId === activePlacement);
      element.setAttribute("aria-hidden", String(placementId !== activePlacement));
      if (element.parentElement !== host) host.appendChild(element);
    }
  }
  for (const [layerId, element] of surfaces) {
    if (!snapshot.layers[layerId] || snapshot.layers[layerId].status === "destroyed") {
      element.remove();
      surfaces.delete(layerId);
    }
  }
  document.querySelector("#status").textContent = JSON.stringify(snapshot, null, 2);
  document.querySelector("#event-log").textContent = events.length
    ? events.map((item) => `${item.event}${item.layerId ? ` · ${item.layerId}` : ""}`).join("\n")
    : "暂无事件";
  document.querySelector("#main-stack").textContent = String(snapshot.regions.main?.stack.length ?? 0);
  document.querySelector("#tools-stack").textContent = String(snapshot.regions.tools?.stack.length ?? 0);
}

function openSheet() {
  const sheet = navigation.createLayer(sheetDefinition, { openedAt: Date.now() });
  factories.set(sheet.id, () => {
    const element = surfaceFor(sheet.id, "半透明弹窗", "主区域仍然保持可见，浮层 Region 接收当前交互。", [
      { label: "关闭弹窗", testId: "close-sheet", onClick: () => sheet.destroy() },
    ], "sheet-surface");
    element.classList.add("overlay-surface");
    const content = element.querySelector(".surface-heading");
    const body = document.createElement("div");
    body.className = "overlay-sheet";
    while (element.firstChild) body.appendChild(element.firstChild);
    element.appendChild(body);
    return element;
  });
  overlay.attach(sheet, { lifetime: "region" });
  record("打开半透明弹窗", { layerId: sheet.id });
  render();
}

function createHome() {
  const layer = main.push("home");
  homeLayer = layer;
  factories.set(layer.id, () => surfaceFor(layer.id, "首页", "默认本地 Layer 已挂载到主区域。", [
    { label: "打开详情", testId: "surface-open-detail", onClick: openDetail },
  ], "home-surface"));
  record("打开首页", { layerId: layer.id });
}

function openTerminal() {
  const terminal = navigation.createLayer(terminalDefinition, { session: terminals.length + 1 });
  terminals.push(terminal);
  factories.set(terminal.id, () => surfaceFor(terminal.id, "终端", `独立终端实例 ${terminals.length} 可以移动到其他区域。`, [
    { label: "移至主区底部", testId: "surface-move-terminal", onClick: moveTerminal },
  ], "terminal-surface"));
  tools.attach(terminal, { lifetime: "independent" });
  record("打开终端", { layerId: terminal.id });
  render();
}

function moveTerminal() {
  const terminal = terminals.at(-1);
  if (!terminal || terminal.snapshot.status === "destroyed") return;
  navigation.moveLayer(terminal.id, main.id, { position: "bottom" });
  record("移动终端到底部", { layerId: terminal.id });
  render();
}

function bringEditorFront() {
  if (!editor?.snapshot.attachment) return;
  navigation.bringToFront(editor.snapshot.attachment.regionId, editor.id);
  record("编辑器置顶", { layerId: editor.id });
  render();
}

function destroyEditor() {
  if (!editor || editor.snapshot.status === "destroyed") return;
  const layerId = editor.id;
  editor.destroy();
  editor = undefined;
  record("销毁编辑器", { layerId });
  render();
}

function openDetail() {
  detailCount += 1;
  const layer = main.push("detail", { sequence: detailCount });
  factories.set(layer.id, () => surfaceFor(layer.id, "详情", `这是主区域中的第 ${detailCount} 个本地详情实例。`, [
    { label: "返回", testId: "surface-back", onClick: popMain },
    { label: "打开另一个详情", testId: "surface-open-another", onClick: openDetail },
  ], "detail-surface"));
  record("打开详情", { layerId: layer.id });
  render();
}

function popMain() {
  const layer = main.pop();
  record("返回主区域", { layerId: layer?.id });
  render();
}

function openEditor() {
  if (!editor) {
    editor = navigation.createLayer(editorDefinition, { file: "src/main.ts" });
    factories.set(editor.id, () => surfaceFor(editor.id, "编辑器", "单例全局 Layer 可以在不同区域之间移动。", [
      { label: "移至主区", testId: "surface-move-editor", onClick: moveEditor },
    ], "editor-surface"));
  }
  if (!editor.snapshot.attachment) tools.attach(editor, { lifetime: "independent" });
  record("打开编辑器", { layerId: editor.id });
  render();
}

function moveEditor() {
  if (!editor) return;
  navigation.moveLayer(editor.id, main.id);
  record("移动编辑器", { layerId: editor.id });
  render();
}

function reset() {
  for (const layer of Object.values(navigation.getSnapshot().layers)) {
    if (layer.status !== "destroyed") navigation.destroyLayer(layer.id);
  }
  events.splice(0);
  detailCount = 0;
  editor = undefined;
  terminals.splice(0);
  homeLayer = undefined;
  createHome();
  render();
}

createHome();
navigation.subscribe(render);
document.querySelector("#open-detail").addEventListener("click", openDetail);
document.querySelector("#pop").addEventListener("click", popMain);
document.querySelector("#open-editor").addEventListener("click", openEditor);
document.querySelector("#move-editor").addEventListener("click", moveEditor);
document.querySelector("#reset").addEventListener("click", reset);
document.querySelector("#open-terminal").addEventListener("click", openTerminal);
document.querySelector("#move-terminal").addEventListener("click", moveTerminal);
document.querySelector("#bring-editor-front").addEventListener("click", bringEditorFront);
document.querySelector("#destroy-editor").addEventListener("click", destroyEditor);
document.querySelector("#open-sheet").addEventListener("click", openSheet);
render();
