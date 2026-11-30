const page = document.querySelector("#page");
const group = document.createElement("div");
const button = document.createElement("button");
const note = document.createElement("small");
group.className = "ops";
group.append(button);
button.type = "button";
let enabled = false;
let detected = "";
const help = "仅在本机判断音量，本次运行有效。";
function render() {
  button.textContent = enabled ? "关闭麦克风声音互动" : "开启麦克风声音互动";
  button.setAttribute("aria-pressed", String(enabled));
}
async function change(value) {
  button.disabled = true;
  try {
    enabled = await window.__TAURI__.core.invoke("microphone", { enabled: value });
    if (!enabled) detected = "";
    note.textContent = detected || help;
  } catch (error) {
    note.textContent = String(error);
  } finally {
    render();
    button.disabled = false;
  }
}
button.addEventListener("click", () => change(!enabled));
function mount() {
  if (!group.isConnected && page.querySelector('[data-action="autoRest"]')) {
    const switches = page.querySelector('[data-action="play"]')?.closest(".ops");
    (switches || page.lastElementChild).after(group, note);
    change(null);
  }
}
new MutationObserver(mount).observe(page, { childList: true });
mount();

await window.__TAURI__.event.listen("microphone-detected", ({ payload: loud }) => {
  detected = loud ? "刚刚听到了较大的声音" : "刚刚听到了说话音量的声音";
  if (enabled) note.textContent = detected;
});
