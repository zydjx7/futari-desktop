import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
const read = file => readFileSync(new URL("../" + file, import.meta.url), "utf8");

test("the embedded notebook keeps a draggable header, including after a UI update", () => {
  // boot.js can switch bundles, but Tauri always loads the packaged HTML.
  const html = read("ui/card.html");
  const header = html.match(/<header\b([^>]*)>([\s\S]*?)<\/header>/);
  assert.ok(header, "missing notebook header");
  assert.match(header[1], /data-tauri-drag-region="deep"/);
  assert.match(header[2], /<span[^>]*>FUTARI<\/span>/);
  assert.doesNotMatch(header[2], /<(button|input|form)\b[^>]*data-tauri-drag-region="?(?:deep|true)/);
  assert.doesNotMatch(html.replace(header[0], ""), /data-tauri-drag-region/);
});

test("only the notebook can ask Tauri to drag its window", () => {
  const config = JSON.parse(read("src-tauri/tauri.conf.json"));
  const active = config.app.security.capabilities;
  const windows = [];
  for (const name of readdirSync(new URL("../src-tauri/capabilities/",import.meta.url))) {
    if (!name.endsWith(".json")) continue;
    const cap = JSON.parse(read("src-tauri/capabilities/" + name));
    if (active.includes(cap.identifier) && cap.permissions.includes("core:window:allow-start-dragging"))
      windows.push(...cap.windows);
  }
  assert.deepEqual(windows,["card"]);
});

test("Mac mounts the native drag grip when the notebook opens", () => {
  const mac = read("src-tauri/src/platform/appkit.m");
  const grip = mac.match(/@implementation FTNotebookGrip\b([\s\S]*?)@end/);
  assert.ok(grip, "missing native drag grip");
  for (const method of ["mouseDown:", "mouseDragged:", "setFrameOrigin:"])
    assert.ok(grip[1].includes(method),method);
  assert.match(mac, /void ft_card\([^}]+installNotebookGrip\(w\)/);
});
