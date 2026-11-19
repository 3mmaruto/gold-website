import assert from "node:assert/strict";
import fs from "node:fs/promises";
import { JSDOM } from "jsdom";
import config from "../react-router.config.js";
import manifest from "../app/data/projects.json" with { type: "json" };
import { assertPublicProjects, projectRoutes } from "../app/lib/project-contract.js";
import { projectsCopy } from "../app/lib/projects-copy.js";

assertPublicProjects(manifest);
assert.ok(manifest.projects.length > 0, "real reviewed projects must be available");
const origin = "https://gold-group-hvac.com";
const root = new URL("../build/client/", import.meta.url);
const sitemap = await fs.readFile(new URL("../public/sitemap.xml", import.meta.url), "utf8");
const allPaths = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((match) => new URL(match[1]).pathname);
assert.deepEqual(allPaths.sort(), [...config.prerender].sort());
const images = new Set();
for (const route of projectRoutes(manifest)) {
  assert.ok(config.prerender.includes(route));
  const html = await fs.readFile(new URL(route.slice(1) + "index.html", root), "utf8");
  const dom = new JSDOM(html);
  const document = dom.window.document;
  const locale = route.split("/")[1], slug = route.split("/")[3];
  const project = manifest.projects.find((item) => item.slug === slug);
  assert.equal(document.documentElement.lang, locale);
  assert.equal(document.documentElement.dir, locale === "ar" ? "rtl" : "ltr");
  assert.equal(document.querySelectorAll("h1").length, 1);
  assert.equal(document.querySelector("h1").textContent, project ? project.title[locale] : projectsCopy(locale).title);
  assert.equal(document.querySelectorAll('link[rel="canonical"]').length, 1);
  assert.equal(document.querySelector('link[rel="canonical"]').href, origin + route);
  for (const language of ["ar", "en"]) assert.equal(document.querySelector('link[hreflang="' + language + '"]').href, origin + route.replace(/^\/(ar|en)/, "/" + language));
  assert.ok(document.querySelector('meta[name="description"]').content.length > 20);
  assert.ok(document.querySelector('meta[name="robots"]').content.startsWith("index"));
  assert.equal(document.querySelectorAll(".project-card").length, project ? 0 : manifest.projects.length);
  assert.ok(!/sourceText|privacyReviewed|rightsReviewed|projects\.editorial|facebook\.com|C:[\\/]Users/.test(html), "private provenance must not ship");
  for (const script of document.querySelectorAll('script[type="application/ld+json"]')) JSON.parse(script.textContent);
  for (const image of document.querySelectorAll('.projects-page img, .projects-page source')) {
    const urls = [image.getAttribute("src"), ...(image.getAttribute("srcset")?.split(",").map((part) => part.trim().split(/\s+/)[0]) ?? [])].filter(Boolean);
    for (const url of urls) if (url.startsWith("/")) {
      assert.ok((await fs.stat(new URL(url.slice(1), root))).isFile(), "missing project photograph");
      images.add(url);
    }
  }
  dom.window.close();
}
console.log("Verified " + projectRoutes(manifest).length + " bilingual project routes and " + images.size + " local image assets.");
