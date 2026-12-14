// Publisher-only tool. Run on the signing Mac from a reviewed, clean checkout.
// Only the signed ZIP and the public manifest go to GitHub.
import { createHash, createPrivateKey, createPublicKey, sign, verify } from "node:crypto";
import { execFileSync } from "node:child_process";
import { copyFileSync, lstatSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { homedir, tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../..", import.meta.url));
const run = (cmd, args, cwd = root) => execFileSync(cmd, args, { cwd, encoding: "utf8" }).trim();
const sha256 = bytes => createHash("sha256").update(bytes).digest("hex");
const version = process.argv[2];
const minAppVersion = "0.2.18";
const parts = /^([0-9]{4})\.([0-9]{2})\.([0-9]{2})\.([1-9][0-9]{0,8})$/.exec(version);
if (!parts) throw Error("Use node desktop/scripts/sign-ui.mjs YYYY.MM.DD.N");
const date = parts.slice(1,4).join("-");
if (new Date(date).toISOString().slice(0,10) !== date) throw Error("Invalid release date");
if (run("git", ["status","--porcelain","--untracked-files=normal"]))
  throw Error("Commit and review the source before signing");
const commit = run("git", ["rev-parse","HEAD"]);
const dir = mkdtempSync(join(tmpdir(), "futari-ui-"));
const output = join(root, "desktop/dist", "resources-v2-" + version);
const name = "ui-" + version + ".zip";
try {
  const source = join(dir, "source.tar");
  run("git", ["archive","-o",source,commit,"package.json","desktop/scripts/prepare.mjs","desktop/ui","src/modules"]);
  run("tar", ["-xf",source], dir);
  mkdirSync(join(dir, "desktop/src-tauri"), {recursive:true});
  run(process.execPath, ["desktop/scripts/prepare.mjs"], dir);
  const ui = join(dir,"desktop/build/ui");
  copyFileSync(join(dir,"desktop/src-tauri/catalog.json"),join(ui,"catalog.json"));
  const files = readdirSync(ui,{recursive:true}).sort();
  let count = 0, expanded = 0;
  for (const file of files) {
    const st = lstatSync(join(ui,file));
    if (st.isDirectory()) continue;
    if (!st.isFile() || !/^[A-Za-z0-9_./-]+\.(js|json|html|css|png|webp)$/.test(file))
      throw Error("Unexpected UI file: " + file);
    count++;
    expanded += st.size;
  }
  if (expanded > (64 << 20) || count > 1024) throw Error("UI exceeds client extraction limits");
  const zip = join(dir,name);
  run("zip", ["-q","-X","-9","-D","-r",zip,"."],ui);
  const bytes = readFileSync(zip);
  if (!bytes.length || bytes.length > (16 << 20)) throw Error("Invalid archive size");
  const file = join(homedir(),"Library/Application Support/FUTARI Signing/desktop-v2-ed25519.pem");
  const st = lstatSync(file);
  if (!st.isFile() || st.uid !== process.getuid() || (st.mode & 0o077))
    throw Error("Expected a private key file readable only by this account");
  const key = createPrivateKey(readFileSync(file));
  const raw = readFileSync(join(root,"desktop/src-tauri/update-public-key.bin"));
  if (key.asymmetricKeyType !== "ed25519" || raw.length !== 32 ||
      !createPublicKey(key).export({type:"spki",format:"der"}).subarray(-32).equals(raw))
    throw Error("Signing key does not match the app");
  const meta = {version,minAppVersion,size:bytes.length,sha256:sha256(bytes)};
  const message = Buffer.from(`FUTARI Desktop UI v2\n${version}\n${minAppVersion}\n${meta.size}\n${meta.sha256}\n`);
  const signature = sign(null,message,key);
  if (!verify(null,message,createPublicKey(key),signature)) throw Error("Verification failed");
  meta.signature = signature.toString("base64");
  mkdirSync(join(root,"desktop/dist"), {recursive:true});
  mkdirSync(output);
  writeFileSync(join(output,name),bytes,{flag:"wx"});
  writeFileSync(join(output,"manifest.json"),JSON.stringify({ui:meta,app:null},null,2)+"\n",{flag:"wx"});
  console.log({commit,output,count,size:meta.size,sha256:meta.sha256});
} finally {
  rmSync(dir,{recursive:true,force:true});
}
