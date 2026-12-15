// Run only on a fresh hosted runner. Exercise the production executable with
// its separate acceptance profile and the public, credential-free download.
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { appendFileSync, cpSync, existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { setTimeout as wait } from "node:timers/promises";

assert.equal(process.platform, "win32");
assert.equal(process.env.RUNNER_ENVIRONMENT, "github-hosted");
const version = "2026.12.15.1";
const cache = join(process.env.LOCALAPPDATA, "app.futari.desktop/acceptance/ui-cache/0.2.18");
const state = join(cache, "state.json");
const fixture = join(cache, "releases/qa-settings");
const current = join(cache, "releases", version);
const exe = resolve("desktop/dist/FUTARI Desktop/FUTARI Desktop.exe");
assert.ok(existsSync(exe));
assert.ok(!existsSync(cache));
mkdirSync(fixture, {recursive:true});
cpSync("desktop/build/ui",fixture,{recursive:true});
cpSync("desktop/src-tauri/catalog.json",join(fixture,"catalog.json"));
// Only the test fixture opens the notebook. Let the app download, verify,
// unpack and activate the unmodified signed release through its real button.
appendFileSync(join(fixture,"stage.js"),`
await window.__TAURI__.core.invoke("open_card",{tab:"settings",notice:null,anchor:null});
`);
appendFileSync(join(fixture,"card.js"),`
{
  const timer = setInterval(() => {
    const button = document.querySelector('button[data-action="check-update"]:enabled');
    if (button) { clearInterval(timer); button.click(); }
  }, 350);
}
`);
writeFileSync(state,JSON.stringify({active:"qa-settings",pending:null,failed:[]}));
const status = () => JSON.parse(readFileSync(state,"utf8"));
for (const phase of ["one click", "restart"]) {
  const app = spawn(exe,["--verify-profile"],{stdio:"inherit"});
  const exit = once(app,"exit");
  try {
    for (let i=0;i<105 && status().active !== version;i++) {
      await wait(1000);
      assert.equal(app.exitCode,null);
      assert.deepEqual(status().failed,[]);
      if (i%15===14) console.log(status());
    }
    await wait(7000);
    assert.equal(app.exitCode,null);
    assert.deepEqual(status(),{active:version,pending:null,failed:[]});
    for (const name of ["stage.js","card.js","gestures.js","motion-player.js","art/motion-front.webp",
      "art/winter.webp","vendor/art/winter-layout.client.js","winter-bind.js","winter.js"]) {
      // Windows Git may check out source text with CRLF.
      const bytes = path => name.endsWith(".js") ? readFileSync(path,"utf8").replaceAll("\r\n","\n") : readFileSync(path);
      assert.deepEqual(bytes(join(current,name)),bytes(join("desktop/build/ui",name)),name);
    }
    console.log(phase, "verified",version);
  } finally {
    if (app.exitCode===null) app.kill();
    await exit;
  }
}
