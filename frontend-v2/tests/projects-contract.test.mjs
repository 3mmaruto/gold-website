import assert from "node:assert/strict";
import { test } from "node:test";
import { readFileSync } from "node:fs";
import { assertPublicProjects, projectRoutes, projectMediaUrl, projectPath, selectProjects, validateProjectsRelease } from "../app/lib/project-contract.js";
import { publicText } from "../scripts/prepare-projects.mjs";

const manifest = JSON.parse(readFileSync(new URL("../app/data/projects.json", import.meta.url), "utf8"));
const fixture = {
  schemaVersion: 1, mediaOrigin: "", projects: [{
    id: "test-site", slug: "test-site", title: { ar: "تَدفئة أرضية — تجربة فقط", en: "Floor heating — test fixture" },
    location: { ar: "دمشق", en: "Damascus" }, workType: "underfloor-heating",
    summary: { ar: "نص اختبار غير منشور.", en: "Unpublished test text." },
    description: { ar: ["نص اختبار."], en: ["Test text."] }, completedAt: null, productSlugs: [],
    images: [{ base: "/media/projects/test-site/photo-one", fallback: "/media/projects/test-site/photo-one.jpg",
      width: 960, height: 1280, widths: [480, 960], alt: { ar: "صورة اختبار", en: "Test photograph" }, caption: null, cover: true }],
  }],
};
test("public projects pass the strict contract and keep unique permanent paths", () => {
  assert.equal(assertPublicProjects(manifest), manifest);
  const paths = projectRoutes(manifest);
  assert.equal(new Set(paths).size, paths.length);
  assert.equal(paths.length, manifest.projects.length ? 2 + manifest.projects.length * 2 : 0);
  assert.ok(paths.every((route) => /^\/(ar|en)\/projects\//.test(route)));
});
test("an empty scaffold cannot be published as a finished gallery", () => {
  const empty = { schemaVersion: 1, mediaOrigin: "", projects: [] };
  assert.doesNotThrow(() => validateProjectsRelease(empty, false));
  assert.throws(() => validateProjectsRelease(empty, true));
  assert.doesNotThrow(() => validateProjectsRelease(fixture, true));
});
test("private provenance and incomplete translations cannot enter the public contract", () => {
  for (const mutate of [
    (m) => { m.projects[0].sourceText = "private"; },
    (m) => { m.projects[0].notes = "private"; },
    (m) => { delete m.projects[0].title.en; },
    (m) => { m.projects[0].images[0].cover = false; },
    (m) => { m.projects[0].images[0].widths = [960, 480]; },
    (m) => { m.projects[0].images[0].fallback = "https://facebook.com/private.jpg"; },
    (m) => { m.projects.push(structuredClone(m.projects[0])); },
    (m) => { m.projects[0].completedAt = "2026-02-31"; },
  ]) {
    const data = structuredClone(fixture); mutate(data); assert.throws(() => assertPublicProjects(data));
  }
});
test("media can move to an approved HTTPS prefix without changing project identities", () => {
  assert.equal(projectMediaUrl("/media/projects/test-site/photo-one.jpg", "https://media.example.org/gold"), "https://media.example.org/gold/media/projects/test-site/photo-one.jpg");
  for (const origin of ["http://media.example.org", "https://user:pass@media.example.org", "https://media.example.org/?token=x"]) {
    assert.throws(() => projectMediaUrl("/media/projects/test-site/photo-one.jpg", origin));
  }
  assert.throws(() => projectMediaUrl("/media/projects/test-site/../../secret.jpg"));
  assert.throws(() => projectPath("xx", "test-site"));
  assert.throws(() => projectPath("ar", "../secret"));
});
test("Arabic search handles diacritics and alef forms; filtering does not erase the full collection", () => {
  assert.equal(selectProjects(fixture, "ar", { query: "تدفئة ارضية" }).length, 1);
  assert.equal(selectProjects(fixture, "en", { query: " DAMASCUS " }).length, 1);
  assert.equal(selectProjects(fixture, "ar", { type: "heat-pumps" }).length, 0);
  assert.equal(selectProjects(fixture, "ar", { type: "invalid" }).length, 1);
  assert.equal(selectProjects(fixture, "ar", { query: "لا يوجد" }).length, 0);
  assert.equal(selectProjects(fixture, "ar").length, 1);
});
test("import allowlist drops post publication dates and source material", () => {
  const input = { ...fixture.projects[0], status: "approved", rightsReviewed: true, privacyReviewed: true,
    sourceUrl: "https://www.facebook.com/photo/?fbid=123", sourceText: "Explicit public source location",
    publishedAt: "2026-11-19", notes: "Private editorial material" };
  const result = publicText(input);
  for (const field of ["sourceUrl", "sourceText", "publishedAt", "notes", "rightsReviewed", "privacyReviewed"]) assert.equal(field in result, false);
  assert.equal(result.completedAt, null);
  assert.throws(() => publicText({ ...input, privacyReviewed: false }));
  assert.throws(() => publicText({ ...input, status: "draft" }));
});
