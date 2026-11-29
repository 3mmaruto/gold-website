import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createHash } from "node:crypto";
import sharp from "sharp";
import { assertPublicProjects, bilingual, workTypes } from "../app/lib/project-contract.js";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const slugPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
function requireValue(condition, message) { if (!condition) throw new Error("Project import: " + message); }
export function publicText(project) {
  requireValue(project.status === "approved" && project.rightsReviewed === true && project.privacyReviewed === true, "editorial, rights and privacy approval required");
  requireValue(typeof project.id === "string" && typeof project.slug === "string" && slugPattern.test(project.id) && slugPattern.test(project.slug), "invalid identity");
  requireValue(workTypes.includes(project.workType), "unsupported work type");
  const source = new URL(project.sourceUrl);
  requireValue(source.protocol === "https:" && /(^|\.)facebook\.com$/.test(source.hostname)
    && !source.username && !source.password && typeof project.sourceText === "string" && project.sourceText.trim(), "source provenance required");
  for (const field of ["title", "location", "summary"]) bilingual(project[field], field);
  bilingual(project.description, "description", true);
  requireValue(Array.isArray(project.images) && project.images.length > 0 && project.images.filter((image) => image.cover === true).length === 1, "one cover photo required");
  // Explicit allowlist: private source text, URLs, notes and social publication
  // dates never become client data. Publication date is not installation date.
  return Object.fromEntries(["id", "slug", "title", "location", "workType", "summary", "description", "completedAt", "productSlugs"]
    .map((key) => [key, key === "completedAt" ? project[key] ?? null : key === "productSlugs" ? project[key] ?? [] : project[key]]));
}
export async function prepareProjects(inputPath, { outputRoot = root, metadataOnly = false } = {}) {
  const sourceRoot = await fs.realpath(path.dirname(inputPath));
  const editorial = JSON.parse(await fs.readFile(inputPath, "utf8"));
  requireValue(editorial.schemaVersion === 1 && Array.isArray(editorial.projects), "unsupported editorial manifest");
  const manifest = { schemaVersion: 1, mediaOrigin: "", projects: [] };
  const jobs = [];
  for (const project of editorial.projects) {
    if (project.status !== "approved") continue;
    const result = publicText(project);
    result.images = [];
    for (const image of project.images) {
      requireValue(typeof image.file === "string" && !path.isAbsolute(image.file), "photo must be a relative local file");
      const actual = await fs.realpath(path.resolve(sourceRoot, image.file));
      const relative = path.relative(sourceRoot, actual);
      requireValue(relative && !relative.startsWith("..") && !path.isAbsolute(relative), "photo escapes the editorial directory");
      const stat = await fs.stat(actual);
      requireValue(stat.isFile() && stat.size > 0 && stat.size <= 25 * 1024 * 1024, "photo size must be between 1 byte and 25 MB");
      const buffer = await fs.readFile(actual);
      const metadata = await sharp(buffer, { limitInputPixels: 80000000 }).metadata();
      requireValue(["jpeg", "png", "webp", "avif"].includes(metadata.format) && !(metadata.pages > 1), "a static photograph is required");
      const hash = createHash("sha256").update("gold-project-photo-v1").update(buffer).digest("hex").slice(0, 16);
      const base = "/media/projects/" + project.id + "/photo-" + hash;
      const fallback = await sharp(buffer).rotate().resize({ width: 1920, withoutEnlargement: true }).jpeg({ quality: 88, mozjpeg: true }).toBuffer({ resolveWithObject: true });
      const widths = [...new Set([480, 960, 1440, fallback.info.width].filter((width) => width <= fallback.info.width))].sort((a, b) => a - b);
      result.images.push({
        base, fallback: base + ".jpg", width: fallback.info.width, height: fallback.info.height, widths,
        alt: image.alt, caption: image.caption ?? null, cover: image.cover === true,
      });
      jobs.push({ base, buffer, fallback: fallback.data, widths });
    }
    manifest.projects.push(result);
  }
  assertPublicProjects(manifest);
  requireValue(manifest.projects.length > 0, "no approved projects; existing public manifest was not replaced");
  // Prevalidate every record and photo before writing any public file.
  let bytes = 0;
  for (const job of jobs) {
    const destination = path.join(outputRoot, "public", job.base.slice(1));
    if (metadataOnly) {
      const suffixes = [".jpg", ...job.widths.flatMap((width) => ["-" + width + ".webp", "-" + width + ".avif"])];
      for (const suffix of suffixes) {
        const asset = await fs.stat(destination + suffix);
        requireValue(asset.isFile() && asset.size > 0, "existing image assets required for metadata-only import");
        bytes += asset.size;
      }
      continue;
    }
    await fs.mkdir(path.dirname(destination), { recursive: true });
    await fs.writeFile(destination + ".jpg", job.fallback);
    bytes += job.fallback.length;
    for (const width of job.widths) for (const format of ["webp", "avif"]) {
      const data = await sharp(job.buffer).rotate().resize({ width, withoutEnlargement: true })
        [format]({ quality: format === "webp" ? 83 : 59 }).toBuffer();
      await fs.writeFile(destination + "-" + width + "." + format, data);
      bytes += data.length;
    }
  }
  const manifestPath = path.join(outputRoot, "app/data/projects.json");
  await fs.mkdir(path.dirname(manifestPath), { recursive: true });
  await fs.writeFile(manifestPath + ".pending", JSON.stringify(manifest, null, 2) + "\n");
  await fs.rename(manifestPath + ".pending", manifestPath);
  return { projects: manifest.projects.length, photographs: jobs.length, optimizedBytes: bytes };
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  if (!process.argv[2]) throw new Error("Usage: node scripts/prepare-projects.mjs <private editorial JSON path>");
  console.log(JSON.stringify(await prepareProjects(path.resolve(process.argv[2]), { metadataOnly: process.argv.includes("--metadata-only") }), null, 2));
}
