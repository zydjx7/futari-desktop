import { embedded } from "./embedded-art.js";

// The HTML always comes from the signed desktop shell, even if boot.js
// imports this module from the hot-update origin.
export function artURL(name) {
  const origin = embedded.includes(name) ? document.baseURI : import.meta.url;
  return new URL("./art/" + name + ".webp", origin);
}
