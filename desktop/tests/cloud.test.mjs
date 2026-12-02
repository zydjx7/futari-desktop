import { test } from "node:test";
import { execFileSync } from "node:child_process";
import { copyFileSync, cpSync, mkdirSync, mkdtempSync, rmSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

// Use the real web router and its migrations for the cross-repository assertions.
const webRevision = "8f1824979885ff553428b132b3a15004cd49b5e7";
const root = fileURLToPath(new URL("../../", import.meta.url));

test("desktop cloud API and web integration", () => {
  const build = path.join(root, "desktop/build");
  mkdirSync(build, { recursive: true });
  const fixture = mkdtempSync(path.join(build, "cloud-tests-"));
  const env = { ...process.env };
  delete env.NODE_TEST_CONTEXT;
  const options = { cwd: fixture, stdio: "inherit", env };
  try {
    execFileSync("git", ["init", "--quiet"], options);
    execFileSync("git", ["fetch", "--quiet", "--depth=1", "https://github.com/zydjx7/futari-web.git", webRevision], options);
    execFileSync("git", ["checkout", "--quiet", "--detach", "FETCH_HEAD"], options);
    for (const relative of ["src/modules", "desktop/cloud", "desktop/src-tauri/capabilities"]) {
      cpSync(path.join(root, relative), path.join(fixture, relative), { recursive: true });
    }
    copyFileSync(new URL("./integration/cloud.mjs", import.meta.url), path.join(fixture, "cloud.test.mjs"));
    if (process.platform === "win32") {
      execFileSync("cmd.exe", ["/d", "/c", "npm ci --no-audit --no-fund"], options);
    } else {
      execFileSync("npm", ["ci", "--no-audit", "--no-fund"], options);
    }
    execFileSync(process.execPath, ["--test", "cloud.test.mjs"], options);
  } finally {
    rmSync(fixture, { recursive: true, force: true, maxRetries: 5, retryDelay: 250 });
  }
});
