import { copyFileSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../../", import.meta.url));
const output = join(root, "dist");
const brand = { ja: "日英静的サイト", en: "Bilingual Static Site" };
const nav = [
  { url: "/", ja: "ホーム", en: "Home" },
  { url: "/about/", ja: "このサンプルについて", en: "About" },
];

const escapeHtml = (value) => value.replace(/[&<>"']/g, (character) => ({
  "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
})[character]);

function walk(directory) {
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const path = join(directory, entry.name);
    return entry.isDirectory() ? walk(path) : [path];
  });
}

function parse(file) {
  const text = readFileSync(file, "utf8").replaceAll("\r\n", "\n");
  const match = text.match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/);
  if (!match) throw new Error(`${file}: missing front matter`);

  const metadata = Object.fromEntries(match[1].split("\n").map((line) => {
    const separator = line.indexOf(":");
    if (separator < 1) throw new Error(`${file}: invalid metadata line: ${line}`);
    return [line.slice(0, separator).trim(), line.slice(separator + 1).trim()];
  }));
  const { url, title, description, lang = "ja" } = metadata;
  if (!url || !title || !description || !match[2].trim()) {
    throw new Error(`${file}: url, title, description, and body are required`);
  }
  if (url !== "/404" && !/^\/(?:[a-z0-9]+(?:-[a-z0-9]+)*\/)*$/.test(url)) {
    throw new Error(`${file}: use / or a lowercase route ending in /`);
  }
  if (lang !== (url.startsWith("/en/") ? "en" : "ja")) {
    throw new Error(`${file}: lang must match the route (/en/ is reserved for English)`);
  }
  return { url, title, description, lang, body: match[2].trim() };
}

function layout({ url, lang, title, description, body }) {
  const en = lang === "en";
  const notFound = url === "/404";
  const jaUrl = en ? url.replace(/^\/en\//, "/") : url;
  const enUrl = notFound ? "/en/" : `/en${jaUrl}`;
  const home = en ? "/en/" : "/";
  const links = nav.map((item) => {
    const href = en ? `/en${item.url}` : item.url;
    const current = href === url ? ' aria-current="page"' : "";
    return `      <li><a href="${href}"${current}>${item[lang]}</a></li>`;
  }).join("\n");
  const metadata = notFound
    ? '<meta name="robots" content="noindex">'
    : `<link rel="alternate" hreflang="ja" href="${jaUrl}">
<link rel="alternate" hreflang="en" href="${enUrl}">`;
  const switchTarget = en ? jaUrl : enUrl;
  const switchLanguage = en ? "ja" : "en";
  const switchLabel = en ? "日本語" : "English";
  return `<!doctype html>
<html lang="${lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escapeHtml(title)} | ${brand[lang]}</title>
<meta name="description" content="${escapeHtml(description)}">
${metadata}
<link rel="stylesheet" href="/assets/site.css">
</head>
<body>
<header class="site-header">
  <a class="brand" href="${home}">${brand[lang]}</a>
  <nav aria-label="${en ? "Main" : "メイン"}">
    <ul>
${links}
    </ul>
  </nav>
  <a class="language" href="${switchTarget}" hreflang="${switchLanguage}" lang="${switchLanguage}">${switchLabel}</a>
</header>
<main>
${body}
</main>
</body>
</html>
`;
}

const pages = walk(join(root, "content")).filter((file) => file.endsWith(".html")).map(parse);
const routes = new Set();
for (const { url } of pages) {
  if (routes.has(url)) throw new Error(`Duplicate route: ${url}`);
  routes.add(url);
}

// dist/ is generated in full, so a removed page cannot survive a rebuild.
rmSync(output, { recursive: true, force: true });
for (const page of pages) {
  const file = page.url === "/404"
    ? join(output, "404.html")
    : join(output, page.url.slice(1), "index.html");
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, layout(page));
}
mkdirSync(join(output, "assets"), { recursive: true });
copyFileSync(join(root, "tools/pages/site.css"), join(output, "assets/site.css"));
copyFileSync(join(root, "tools/pages/_headers"), join(output, "_headers"));
console.log(`Built ${pages.length} pages in dist/.`);
