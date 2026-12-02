import { plain } from "../../shared/http.js";

// Both callers authenticate first. The album shares only the paper texture.
export async function rabbitArt({ bucket, request }, filename) {
  const key = "rabbit/art/" + filename;
  const head = request.method === "HEAD";
  const tags = request.headers.get("If-None-Match");
  const onlyIf = tags ? new Headers({ "If-None-Match": tags }) : undefined;
  const object = head ? await bucket.head(key) : await bucket.get(key, { onlyIf });
  if (!object) return plain("找不到图集", 404);
  const headers = {
    "Content-Type": "image/webp",
    "Cache-Control": "private, no-cache",
    "Vary": "Cookie",
    "ETag": object.httpEtag
  };
  const matches = tags?.split(",").some(tag => tag.trim() === "*" || tag.trim().replace(/^W\//, "") === object.httpEtag);
  if ((!head && !object.body) || matches) {
    if (object.body) await object.body.cancel();
    return new Response(null, { status: 304, headers });
  }
  headers["Content-Length"] = String(object.size);
  return new Response(head ? null : object.body, { headers });
}
