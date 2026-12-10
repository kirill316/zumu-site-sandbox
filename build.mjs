// Builds the site into dist/: each page in src/pages gets the shared head, header and footer.
// The build fails on a broken internal link, a missing asset or a page without a title.
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";

const root = dirname(new URL(import.meta.url).pathname);
const src = join(root, "src");
const out = join(root, "dist");
const site = JSON.parse(readFileSync(join(src, "site.json"), "utf8"));
const partial = (name) => readFileSync(join(src, "partials", `${name}.html`), "utf8");

function pages(dir, prefix = "") {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) =>
    entry.isDirectory()
      ? pages(join(dir, entry.name), `${prefix}${entry.name}/`)
      : entry.name.endsWith(".html")
        ? [`${prefix}${entry.name}`]
        : [],
  );
}

const fill = (text, vars) => text.replace(/\{\{(\w+)\}\}/g, (_, key) => vars[key] ?? "");
const problems = [];
rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });
cpSync(join(src, "assets"), join(out, "assets"), { recursive: true });
const built = pages(join(src, "pages"));
for (const page of built) {
  const raw = readFileSync(join(src, "pages", page), "utf8");
  const title = /<!--\s*title:\s*(.+?)\s*-->/.exec(raw)?.[1];
  if (!title) problems.push(`${page}: no title comment`);
  const depth = page.split("/").length - 1;
  const base = depth === 0 ? "" : "../".repeat(depth);
  const vars = { ...site, title: title ?? site.name, base, lang: page.startsWith("es/") ? "es" : "en" };
  const html = fill(partial("layout"), {
    ...vars,
    header: fill(partial("header"), vars),
    footer: fill(partial("footer"), vars),
    body: fill(raw, vars),
  });
  for (const [, href] of html.matchAll(/(?:href|src)="([^"#]+)"/g)) {
    if (/^(https?:|mailto:|tel:)/.test(href)) continue;
    const target = join(out, dirname(page), href);
    const asPage = join(src, "pages", dirname(page), href);
    if (!existsSync(target) && !existsSync(asPage)) problems.push(`${page}: broken link ${href}`);
  }
  mkdirSync(dirname(join(out, page)), { recursive: true });
  writeFileSync(join(out, page), html);
}
if (problems.length > 0) {
  console.error(`Build failed:\n${problems.join("\n")}`);
  process.exit(1);
}
console.log(`Built ${built.length} pages into dist/`);
if (process.argv.includes("--check")) rmSync(out, { recursive: true, force: true });
