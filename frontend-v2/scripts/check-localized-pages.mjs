// Run after the production build: verify the actual HTML, including project and product routes.
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { JSDOM } from "jsdom";
import config from "../react-router.config.js";

const origin = "https://gold-group-hvac.com";
const root = new URL("../build/client/", import.meta.url);
const sitemap = new JSDOM(await readFile(new URL("sitemap.xml", root), "utf8"), { contentType: "application/xml" });
const entries = [...sitemap.window.document.querySelectorAll("url")];
const byUrl = new Map(entries.map(entry => [entry.querySelector("loc").textContent, entry]));
assert.equal(entries.length, config.prerender.length);

for (const path of config.prerender) {
  const url = origin + path;
  const entry = byUrl.get(url);
  assert.ok(entry, "Missing from sitemap: " + url);
  const dom = new JSDOM(await readFile(new URL(path.slice(1) + "index.html", root), "utf8"), { url });
  const doc = dom.window.document;
  assert.deepEqual([...doc.querySelectorAll('link[rel="canonical"]')].map(link => link.href), [url], path);
  assert.equal(doc.querySelectorAll("h1").length, 1, path);
  const [, locale, ...parts] = path.split("/");
  const suffix = parts.join("/");
  const ar = origin + "/ar/" + suffix;
  const en = origin + "/en/" + suffix;
  const expected = { ar, en, "x-default": suffix ? ar : origin + "/" };
  if (locale) {
    assert.equal(doc.documentElement.lang, locale, path);
    assert.equal(doc.documentElement.dir, locale === "ar" ? "rtl" : "ltr", path);
    assert.equal(doc.querySelector(".language-switch")?.href, locale === "ar" ? en : ar, path);
    for (const link of doc.querySelectorAll("a.guide-link")) {
      assert.ok(link.pathname.startsWith("/" + locale + "/") && byUrl.has(link.href), path + " → " + link.href);
    }
  }
  for (const node of [entry, doc.head]) {
    const links = [...node.querySelectorAll('[rel="alternate"][hreflang]')];
    assert.equal(links.length, 3, path);
    assert.deepEqual(Object.fromEntries(links.map(link => [
      link.getAttribute("hreflang"), link.getAttribute("href"),
    ])), expected, path);
  }
  const data = [...doc.querySelectorAll('script[type="application/ld+json"]')].map(s => JSON.parse(s.textContent));
  const organization = data.find(item => item["@type"] === "Organization");
  assert.equal(organization?.["@id"], origin + "/#organization", path);
  if (!suffix) {
    const website = data.find(item => item["@type"] === "WebSite");
    assert.equal(website?.publisher?.["@id"], organization["@id"], path);
  }
  dom.window.close();
}
sitemap.window.close();
console.log("Verified HTML, language switches, sitemap and publisher across " + entries.length + " routes.");
