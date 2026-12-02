// v0.2.8 uses a native chroma filter. Newer Mac boots explicitly set real alpha.
export function applyLegacyMatte() {
  const root = document.documentElement;
  if (/Mac/.test(navigator.platform) && !root.style.backgroundColor)
    root.style.backgroundColor = "#00ff00";
}

// Older shells expose fewer native gestures and collectible moments.
export const extraPose = id => ["dig", "groom2", "binky", "chin"].includes(id);
export function savedPose(id, moments) {
  if (id === "binky" && !moments?.includes(id)) return "leap";
  if (!moments && extraPose(id)) return id === "groom2" ? "groom" : "quiet";
  return id;
}
// WebKit on the first Monterey releases only provides getRandomValues.
export function requestId() {
  if (crypto.randomUUID) return crypto.randomUUID();
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  bytes[6] = (bytes[6] & 15) | 64;
  bytes[8] = (bytes[8] & 63) | 128;
  const hex = Array.from(bytes, b => b.toString(16).padStart(2, "0")).join("");
  return [hex.slice(0,8), hex.slice(8,12), hex.slice(12,16), hex.slice(16,20), hex.slice(20)].join("-");
}
const gestureKey = "futari-legacy-gesture";

export function sendLegacyGesture(id) {
  localStorage.setItem(gestureKey, id);
  localStorage.removeItem(gestureKey);
}

export function listenLegacyGesture(run) {
  // WebKit subscribes this window to storage events on its first storage access.
  localStorage.getItem(gestureKey);
  window.addEventListener("storage", event => {
    if (event.key === gestureKey && extraPose(event.newValue)) run(event.newValue);
  });
}
