import assert from "node:assert/strict";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { after, test } from "node:test";
import sharp from "sharp";
import { prepareProjects } from "../scripts/prepare-projects.mjs";
sharp.cache(false);

const temp = await fs.mkdtemp(path.join(os.tmpdir(), "gold-project-import-test-"));
after(async () => { if (path.basename(temp).startsWith("gold-project-import-test-") && path.dirname(temp) === os.tmpdir()) await fs.rm(temp, { recursive: true, force: true, maxRetries: 4, retryDelay: 100 }); });
const directory = path.join(temp, "source");
await fs.mkdir(directory);
await sharp({ create: { width: 16, height: 24, channels: 3, background: "#112233" } }).jpeg().toFile(path.join(directory, "fixture.jpg"));
const project = {
  id: "fixture", slug: "fixture", status: "approved", rightsReviewed: true, privacyReviewed: true,
  title: { ar: "اختبار فقط", en: "Test only" }, location: { ar: "موقع اختبار", en: "Test location" },
  workType: "other", summary: { ar: "محتوى تجريبي غير منشور", en: "Unpublished fixture" },
  description: { ar: ["نص اختبار"], en: ["Fixture text"] }, sourceUrl: "https://www.facebook.com/photo/?fbid=123",
  sourceText: "Private provenance", notes: "Do not ship", publishedAt: "2026-11-19", completedAt: null,
  images: [{ file: "fixture.jpg", alt: { ar: "صورة اختبار", en: "Test image" }, cover: true }],
};
test("import writes real responsive dimensions and strips private provenance and EXIF", async () => {
  const input = path.join(directory, "approved.json"), outputRoot = path.join(temp, "generated");
  await fs.writeFile(input, JSON.stringify({ schemaVersion: 1, projects: [project] }));
  const receipt = await prepareProjects(input, { outputRoot });
  assert.equal(receipt.projects, 1);
  const raw = await fs.readFile(path.join(outputRoot, "app/data/projects.json"), "utf8");
  assert.ok(!/sourceText|sourceUrl|publishedAt|notes|Private provenance|Do not ship/.test(raw));
  const image = JSON.parse(raw).projects[0].images[0];
  assert.equal(image.width, 16); assert.equal(image.height, 24);
  assert.deepEqual(image.widths, [16], "never claim an upscaled srcset width");
  for (const suffix of [".jpg", "-16.webp", "-16.avif"]) {
    const metadata = await sharp(await fs.readFile(path.join(outputRoot, "public", image.base + suffix))).metadata();
    assert.equal(metadata.width, 16); assert.equal(metadata.height, 24);
    assert.equal(metadata.exif, undefined);
  }
});
test("bad later records and escaping paths fail before overwriting a public manifest", async () => {
  const input = path.join(directory, "invalid.json"), outputRoot = path.join(temp, "untouched");
  await fs.mkdir(path.join(outputRoot, "app/data"), { recursive: true });
  const destination = path.join(outputRoot, "app/data/projects.json");
  await fs.writeFile(destination, "keep existing");
  await fs.writeFile(input, JSON.stringify({ schemaVersion: 1, projects: [project, { ...project, id: "other", slug: "other", privacyReviewed: false }] }));
  await assert.rejects(prepareProjects(input, { outputRoot }));
  assert.equal(await fs.readFile(destination, "utf8"), "keep existing");
  await fs.copyFile(path.join(directory, "fixture.jpg"), path.join(temp, "outside.jpg"));
  await fs.writeFile(input, JSON.stringify({ schemaVersion: 1, projects: [{ ...project, images: [{ ...project.images[0], file: "../outside.jpg" }] }] }));
  await assert.rejects(prepareProjects(input, { outputRoot }), /escapes/);
  assert.equal(await fs.readFile(destination, "utf8"), "keep existing");
  await assert.rejects(fs.stat(path.join(outputRoot, "public")));
});
