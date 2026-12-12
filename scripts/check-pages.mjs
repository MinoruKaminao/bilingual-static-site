import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const output = fileURLToPath(new URL("../dist/", import.meta.url));
const origin = "https://example.invalid";
const errors = [];

function walk(directory = "") {
  return readdirSync(join(output, directory), { withFileTypes: true }).flatMap((entry) => {
    const path = directory + entry.name;
    return entry.isDirectory() ? walk(path + "/") : [path];
  });
}

const files = new Set(walk());
const pages = new Map();
for (const file of files) {
  const route = file === "404.html" ? "/404" :
    file.endsWith("index.html") ? "/" + file.slice(0, -"index.html".length) : null;
  if (route) pages.set(route, readFileSync(join(output, file), "utf8").replace(/<!--[\s\S]*?-->/g, ""));
}

for (const route of ["/", "/en/", "/404"]) {
  if (!pages.has(route)) errors.push(`Missing page: ${route}`);
}

const links = new Map();
for (const [route, html] of pages) {
  const language = route.startsWith("/en/") ? "en" : "ja";
  const japanese = language === "en" ? route.slice(3) : route;
  const english = "/en" + japanese;
  const alternate = language === "en" ? japanese : english;
  const alternateLanguage = language === "en" ? "ja" : "en";
  const robots = '<meta name="robots" content="noindex">';

  if (!html.includes(`<html lang="${language}">`)) errors.push(`${route}: wrong document language`);
  if (route === "/404") {
    if (!html.includes(robots)) errors.push("The 404 page must have noindex.");
  } else {
    if (html.includes(robots)) errors.push(`${route}: unexpected noindex`);
    for (const [lang, target] of [["ja", japanese], ["en", english]]) {
      if (!pages.has(target) || !html.includes(`<link rel="alternate" hreflang="${lang}" href="${target}">`)) {
        errors.push(`${route}: missing or invalid ${lang} alternate (${target})`);
      }
    }
    if (!html.includes(`<a class="language" href="${alternate}" hreflang="${alternateLanguage}" lang="${alternateLanguage}">`)) {
      errors.push(`${route}: wrong language switch target`);
    }
  }

  const pageLinks = new Set();
  links.set(route, pageLinks);
  for (const [tag] of html.matchAll(/<[a-z][a-z0-9-]*(?=\s|\/?>)(?:"[^"]*"|'[^']*'|[^'">])*?>/gi)) {
    if (/^<img\b/i.test(tag) && !/\salt\s*=/i.test(tag)) errors.push(`${route}: image is missing alt`);
    for (const match of tag.matchAll(/\s(?:href|src)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/gi)) {
      const reference = (match[1] ?? match[2] ?? match[3]).trim();
      let target;
      try {
        target = new URL(reference, origin + route);
      } catch {
        errors.push(`${route}: invalid URL ${reference}`);
        continue;
      }
      if (target.origin !== origin) continue;
      const path = target.pathname;
      if (pages.has(path)) {
        if (/^<a(?=\s|>)/i.test(tag)) pageLinks.add(path);
      } else if (!files.has(path.slice(1))) {
        errors.push(`${route}: broken reference ${reference}`);
      }
    }
  }
}

// Use navigational links to check reachability from the two entry points.
const queue = ["/", "/en/"];
const reachable = new Set(queue);
for (const route of queue) {
  for (const target of links.get(route) ?? []) {
    if (reachable.has(target)) continue;
    reachable.add(target);
    queue.push(target);
  }
}
for (const route of pages.keys()) {
  if (route !== "/404" && !reachable.has(route)) errors.push(`${route}: unreachable from either home page`);
}

if (!files.has("_headers")) errors.push("Missing Cloudflare _headers file.");
if (errors.length) {
  console.error(errors.join("\n"));
  process.exitCode = 1;
} else {
  console.log(`Checked ${pages.size} pages: links, language pairs, image alt text, and the 404 page.`);
}
