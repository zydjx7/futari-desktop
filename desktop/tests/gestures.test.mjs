import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { canRelayGesture, gestureGroups } from "../ui/gestures.js";
import front from "../ui/art/motion-front.js";
import side from "../ui/art/motion-side.js";

const groups = placed => gestureGroups({settings:{mode:"overlay",sleep_nest:null},placed});
const ids = placed => groups(placed).flatMap(([,actions]) => actions.map(([key]) => key));
test("every authored motion is available without furniture", () => {
  const actions = ids([]);
  assert.equal(new Set(actions).size,actions.length);
  for (const key of [...Object.keys(front.moves),...Object.keys(side.moves)]) assert.ok(actions.includes(key),key);
  assert.equal(actions.includes("bowl"),false);
  assert.deepEqual(ids(["knitbed","cage","kiwitag"]).slice(actions.length),["bed","cage"]);
});
test("the native allowlist accepts all notebook actions", () => {
  const src = readFileSync(new URL("../src-tauri/src/main.rs",import.meta.url),"utf8");
  const allowed = src.match(/Setting::Gesture\(key\) => \{\s+const ALLOWED: &\[&str\] = &\[([^\]]+)\]/)[1];
  const products = JSON.parse(readFileSync(new URL("../src-tauri/catalog.json",import.meta.url)));
  const all = ids(Object.keys(products));
  assert.deepEqual(new Set(all),new Set([...allowed.matchAll(/"([^"]+)"/g)].map(m => m[1])));
});

test("older desktop shells can relay only the currently available notebook gestures", () => {
  const v = {visible:true, settings:{mode:"overlay",sleep_nest:null}, placed:["cage"]};
  for (const id of ids(v.placed)) assert.ok(canRelayGesture(v,id),id);
  for (const id of ["drop","feed:apple","tent","ball","",null]) assert.equal(canRelayGesture(v,id),false);
  for (const state of [{camera:true},{selecting:true},{visible:false},{settings:{mode:"hidden"}},
    {settings:{mode:"overlay",sleep_nest:"knitbed"}}])
    assert.equal(canRelayGesture({...v,...state},"drag_hold"),false);
});
