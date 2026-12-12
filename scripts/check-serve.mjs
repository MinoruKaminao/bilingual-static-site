import assert from "node:assert/strict";

const base = new URL(process.argv[2] ?? "http://localhost:8787");
for (const [path, status, marker] of [
  ["/", 200, '<html lang="ja">'],
  ["/en/", 200, '<html lang="en">'],
  ["/about/", 200, 'hreflang="en" href="/en/about/"'],
  ["/en/about/", 200, 'hreflang="ja" href="/about/"'],
  ["/missing-page/", 404, '<meta name="robots" content="noindex">'],
]) {
  const response = await fetch(new URL(path, base), {
    redirect: "manual",
    signal: AbortSignal.timeout(10000),
  });
  assert.equal(response.status, status, path);
  assert.match(response.headers.get("content-type") ?? "", /^text\/html\b/, path);
  assert.equal(response.headers.get("x-content-type-options"), "nosniff", path);
  assert.ok((await response.text()).includes(marker), `${path}: missing ${marker}`);
  console.log(`${status} ${path}`);
}
