import fs from "node:fs/promises";
import config from "../react-router.config.js";

const origin = "https://gold-group-hvac.com";
const rows = config.prerender.map((route) => {
  const page = route === "/" ? "" : route.replace(/^\/(ar|en)\//, "");
  const ar = origin + "/ar/" + page, en = origin + "/en/" + page;
  const fallback = page.startsWith("projects/") ? ar : origin + "/";
  return `  <url>
    <loc>${origin}${route}</loc>
    <xhtml:link rel="alternate" hreflang="ar" href="${ar}" />
    <xhtml:link rel="alternate" hreflang="en" href="${en}" />
    <xhtml:link rel="alternate" hreflang="x-default" href="${fallback}" />
  </url>`;
});
const xml = '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n'
  + rows.join("\n") + "\n</urlset>\n";
const file = new URL("../public/sitemap.xml", import.meta.url);
if (process.argv.includes("--check")) {
  if ((await fs.readFile(file, "utf8")).replaceAll("\r\n", "\n") !== xml) throw new Error("Sitemap is stale. Run npm run sitemap.");
  console.log("Sitemap matches " + rows.length + " canonical routes.");
} else {
  await fs.writeFile(file, xml);
  console.log("Generated sitemap for " + rows.length + " canonical routes.");
}
