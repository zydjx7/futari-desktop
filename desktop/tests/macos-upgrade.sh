#!/usr/bin/env bash
# CI integration test only. Run the published Mac executable in a disposable
# acceptance profile. No instrumentation or test profile is added to the app.
set -euo pipefail
[[ "$RUNNER_ENVIRONMENT" == github-hosted && "$RUNNER_OS" == macOS ]]
mode="$1"
base="${2:-0.2.13}"
[[ "$mode" == prepared || "$mode" == published ]]
tmp="$(mktemp -d)"
repo=https://github.com/zydjx7/futari-desktop/releases/download
version=2026.12.14.1
profile="$HOME/Library/Application Support/app.futari.desktop/acceptance"
cache="$profile/ui-cache/0.2.8"
state="$cache/state.json"
fixture="$cache/releases/qa-settings"
current="$cache/releases/$version"
[[ ! -e "$state" && ! -e "$fixture" && ! -e "$current" ]]
mkdir -p "$fixture"
fetch() {
  curl --proto '=https' --proto-redir '=https' -fsSL --retry 3 "$repo/$1" -o "$tmp/$2"
  echo "$3  $tmp/$2" | shasum -a 256 -c -
}
case "$base" in
  0.2.13)
    base_hash=e4fc38440b58f9ebc399976a7931a0afb554fda632134181b99c3407257ac1d1
    previous=2026.12.09.1
    previous_hash=3a19841679366f581ee6d093b822687831efb642faf8951a34236a89e63b4852
    ;;
  0.2.15)
    base_hash=86b85b39364c78858960163e8a0473c30bc81c35d7fe8c4568a9cf158ac8a6c7
    previous=2026.12.13.5
    previous_hash=e7f96299092d74eb050b2a8c681648f4a615d2984e9cf02d3e2843fb1c46c486
    ;;
  *) exit 2 ;;
esac
fetch "v$base/FUTARI-Desktop-macOS.zip" base.zip "$base_hash"
ditto -x -k "$tmp/base.zip" "$tmp/base"
app="$tmp/base/FUTARI Desktop.app"
codesign --verify --strict "$app"
file "$app/Contents/MacOS/futari-desktop"
[[ "$(plutil -extract CFBundleShortVersionString raw "$app/Contents/Info.plist")" == "$base" ]]

# The fixture opens Settings and drives the same controls as a user. A prepared
# run tests the new renderer in the old shell before exercising its real apply
# and reload with an already unpacked candidate. A published run starts with
# the previous UI and lets the old shell fetch and verify the new release.
if [[ "$mode" == prepared ]]; then
  mkdir "$current"
  cp -R desktop/build/ui/. "$current/"
  cp desktop/src-tauri/catalog.json "$current/"
  cp -R "$current/." "$fixture/"
  printf '\n' >> "$fixture/stage.js"
  cat desktop/tests/motion-smoke.js >> "$fixture/stage.js"
  echo 'puppet.nextRise = 0; await checkMovement(puppet);' >> "$fixture/stage.js"
  pending="\"$version\""
else
  fetch "ui-$previous/ui-$previous.zip" previous.zip "$previous_hash"
  ditto -x -k "$tmp/previous.zip" "$fixture"
  pending=null
fi
cat >> "$fixture/stage.js" <<'JS'

await window.__TAURI__.core.invoke("open_card", {tab:"settings",notice:null,anchor:null});
JS
cat >> "$fixture/card.js" <<'JS'

{
  let requested = false;
  const timer = setInterval(() => {
    const apply = document.querySelector('button[data-action="apply-update"]:enabled');
    if (apply) {
      clearInterval(timer);
      apply.click();
      return;
    }
    const button = document.querySelector('button[data-action="check-update"]:enabled');
    if (button && !requested) {
      requested = true;
      button.click();
    }
  }, 350);
}
JS
printf '{"active":"qa-settings","pending":%s,"failed":[]}' "$pending" > "$state"
pid=''
stop() {
  if [[ -n "$pid" ]]; then
    kill "$pid" 2>/dev/null || true
    wait "$pid" 2>/dev/null || true
    pid=''
  fi
}
trap stop EXIT
launch() {
  "$1/Contents/MacOS/futari-desktop" --verify-profile > "$tmp/launch.log" 2>&1 &
  pid=$!
}
check() {
  kill -0 "$pid"
  node -e 'const fs=require("fs"), s=JSON.parse(fs.readFileSync(process.argv[1])); if(s.active!==JSON.parse(process.argv[2])||s.failed.length||s.pending) { console.error(s); process.exit(1); }' "$state" "$1"
}
launch "$app"
for i in $(seq 1 105); do
  sleep 1
  kill -0 "$pid" || { tail -n 12 "$tmp/launch.log"; exit 1; }
  if grep -q "\"active\":\"$version\"" "$state"; then break; fi
  if grep -q '"failed":\["' "$state"; then break; fi
  if (( i % 15 == 0 )); then cat "$state"; echo; fi
done
check "\"$version\""
sleep 7
check "\"$version\""
for item in art/motion-front.webp art/motion-side.webp art/motion-front.js art/motion-side.js motion-player.js motion-wardrobe.js gestures.js geometry.js stage.js; do
  cmp "$current/$item" "desktop/build/ui/$item"
done
echo "macOS $base applied $mode UI $version through Settings"
stop
launch "$app"
sleep 7
check "\"$version\""
echo "macOS $base kept the activated UI after restart"
stop
if [[ -f desktop/dist/FUTARI-Desktop-macOS.zip ]]; then
  ditto -x -k desktop/dist/FUTARI-Desktop-macOS.zip "$tmp/new"
  launch "$tmp/new/FUTARI Desktop.app"
  sleep 7
  check null
  echo "Full install selected its matching embedded UI over old cached files"
  stop
fi
