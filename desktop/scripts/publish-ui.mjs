// Run from a clean checkout on the signing Mac. Only public assets go to GitHub.
import { execFileSync } from "node:child_process";
import { mkdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const version = process.argv[2];
if (!/^\d{4}\.\d{2}\.\d{2}\.[1-9]\d{0,8}$/.test(version))
  throw Error("Use node desktop/scripts/publish-ui.mjs YYYY.MM.DD.N");
const root = fileURLToPath(new URL("../..", import.meta.url));
const run = (cmd, ...args) => execFileSync(cmd, args, { cwd: root, encoding: "utf8" }).trim();
const repo = "zydjx7/futari-desktop";
const tag = "resources-v2-" + version;
const commit = run("git", "rev-parse", "HEAD");
const api = path => JSON.parse(run("gh", "api", "repos/" + repo + path));
if (api("/commits/" + commit).sha !== commit) throw Error("Push the reviewed commit first");
const previous = api("/releases?per_page=100").filter(r => !r.draft && !r.prerelease &&
  /^resources-v2-\d{4}\.\d{2}\.\d{2}\.\d+$/.test(r.tag_name));
if (previous.some(r => r.tag_name.localeCompare(tag, "en", {numeric:true}) >= 0))
  throw Error("A newer or equal UI version is already published");

execFileSync(process.execPath, ["desktop/scripts/sign-ui.mjs", version], { cwd: root, stdio: "inherit" });
const dir = join(root, "desktop/dist", tag);
const assets = ["manifest.json", "ui-" + version + ".zip"];
// With assets, gh uploads both to a draft before making it visible to the updater.
const url = run("gh", "release", "create", tag, "--repo", repo, "--target", commit,
  "--latest=false", "--title", "焦糖兔 · " + version + " 资源更新",
  "--notes", "适用于桌宠 0.2.18 及以上。在手账的设置中打开「兔窝存档」，检查更新并刷新兔窝。详见本次提交的 [更新日志](https://github.com/" + repo + "/blob/" + commit + "/CHANGELOG.md)。",
  ...assets.map(name => join(dir, name)));
console.log(url);
const verify = join(dir, "download");
mkdirSync(verify);
run("gh", "release", "download", tag, "--repo", repo, "--dir", verify);
for (const file of assets) {
  if (!readFileSync(join(dir, file)).equals(readFileSync(join(verify, file))))
    throw Error("Downloaded asset differs from the signed copy: " + file);
}
console.log("Verified manifest and ZIP from GitHub", tag, commit);
