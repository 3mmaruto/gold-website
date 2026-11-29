export const projectLocales = ["ar", "en"];
export const workTypes = ["heat-pumps", "underfloor-heating", "hot-water", "integrated-systems", "other"];
const identifier = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const validIdentifier = (value) => typeof value === "string" && identifier.test(value);
const assetPath = /^\/media\/projects\/[a-z0-9-]+\/[a-z0-9-]+(?:\.(?:jpg|webp|avif))?$/;
const record = (value) => value && typeof value === "object" && !Array.isArray(value);
function requireValue(condition, message) {
  if (!condition) throw new Error("Project data: " + message);
}
function keys(value, allowed, context) {
  requireValue(record(value), context + " must be an object");
  requireValue(Object.keys(value).every((key) => allowed.includes(key)), context + " contains a non-public or unknown field");
}
export function bilingual(value, label, paragraphs = false) {
  keys(value, projectLocales, label);
  for (const locale of projectLocales) {
    const values = paragraphs ? value[locale] : [value[locale]];
    requireValue(Array.isArray(values) && values.length > 0 && values.length <= 30, label + " needs both languages");
    requireValue(values.every((text) => typeof text === "string" && text.trim().length > 0 && text.length <= 4000),
      label + " needs nonempty text");
  }
}
export function validMediaOrigin(origin) {
  if (origin === "") return true;
  try {
    const url = new URL(origin);
    return url.protocol === "https:" && !url.username && !url.password && !url.search && !url.hash
      && !origin.endsWith("/") && !/%|\\/.test(origin);
  } catch { return false; }
}
export function assertPublicProjects(manifest) {
  keys(manifest, ["schemaVersion", "mediaOrigin", "projects"], "manifest");
  requireValue(manifest.schemaVersion === 1 && Array.isArray(manifest.projects), "unsupported manifest");
  requireValue(typeof manifest.mediaOrigin === "string" && validMediaOrigin(manifest.mediaOrigin), "invalid media origin");
  const ids = new Set(), slugs = new Set();
  for (const project of manifest.projects) {
    keys(project, ["id", "slug", "title", "location", "workType", "summary", "description", "completedAt", "productSlugs", "images"], "project");
    requireValue(validIdentifier(project.id) && validIdentifier(project.slug), "invalid id or slug");
    requireValue(!ids.has(project.id) && !slugs.has(project.slug), "duplicate id or slug");
    ids.add(project.id); slugs.add(project.slug);
    requireValue(workTypes.includes(project.workType), "unknown work type");
    for (const field of ["title", "location", "summary"]) bilingual(project[field], field);
    bilingual(project.description, "description", true);
    requireValue(project.completedAt === null || (typeof project.completedAt === "string"
      && /^\d{4}-\d{2}-\d{2}$/.test(project.completedAt)
      && new Date(project.completedAt).toISOString().slice(0, 10) === project.completedAt), "invalid completion date");
    requireValue(Array.isArray(project.productSlugs) && project.productSlugs.every(validIdentifier), "invalid product references");
    requireValue(Array.isArray(project.images) && project.images.length > 0, "at least one real photo is required");
    const bases = new Set();
    for (const image of project.images) {
      keys(image, ["base", "fallback", "width", "height", "widths", "alt", "caption", "cover"], "image");
      requireValue(typeof image.base === "string" && assetPath.test(image.base) && !image.base.includes("."), "invalid image key");
      requireValue(image.base.startsWith("/media/projects/" + project.id + "/") && !bases.has(image.base), "invalid or duplicate image ownership");
      bases.add(image.base);
      requireValue(image.fallback === image.base + ".jpg", "invalid image fallback");
      requireValue(Number.isInteger(image.width) && image.width > 0 && Number.isInteger(image.height) && image.height > 0, "invalid image dimensions");
      requireValue(Array.isArray(image.widths) && image.widths.length > 0
        && image.widths.every((width, index) => Number.isInteger(width) && width > 0 && width <= image.width && (!index || width > image.widths[index - 1])), "invalid responsive widths");
      bilingual(image.alt, "image alt");
      if (image.caption !== null) bilingual(image.caption, "image caption");
      requireValue(typeof image.cover === "boolean", "image cover must be explicit");
    }
    requireValue(project.images.filter((image) => image.cover).length === 1, "exactly one cover photo is required");
  }
  return manifest;
}
export function projectPath(locale, slug = "") {
  if (!projectLocales.includes(locale) || (slug !== "" && !validIdentifier(slug))) throw new Error("Invalid project path");
  return "/" + locale + "/projects/" + (slug ? slug + "/" : "");
}
export function projectMediaUrl(path, origin = "") {
  if (!assetPath.test(path) || !validMediaOrigin(origin)) throw new Error("Invalid project media location");
  return origin + path;
}
export function projectRoutes(manifest) {
  assertPublicProjects(manifest);
  return manifest.projects.length ? projectLocales.flatMap((locale) => [
    projectPath(locale), ...manifest.projects.map((project) => projectPath(locale, project.slug)),
  ]) : [];
}
export function validateProjectsRelease(manifest, release = false) {
  assertPublicProjects(manifest);
  if (release && manifest.projects.length === 0) throw new Error("Approved project content is required before publishing the gallery.");
}
export function normalizeProjectSearch(text = "") {
  return String(text).normalize("NFKC").toLocaleLowerCase().replace(/[\u064b-\u065f\u0670\u0640]/g, "")
    .replace(/[أإآ]/g, "ا").replace(/ى/g, "ي").replace(/\s+/g, " ").trim();
}
export function selectProjects(manifest, locale, { query = "", type = "all" } = {}) {
  if (!projectLocales.includes(locale)) return [];
  const terms = normalizeProjectSearch(query).split(" ").filter(Boolean);
  const category = workTypes.includes(type) ? type : "all";
  return manifest.projects.filter((project) => {
    const haystack = normalizeProjectSearch([project.title[locale], project.location[locale], project.summary[locale]].join(" "));
    return (category === "all" || project.workType === category) && terms.every((term) => haystack.includes(term));
  });
}
