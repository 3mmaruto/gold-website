import manifest from "../data/projects.json";
import { assertPublicProjects, projectMediaUrl, selectProjects } from "./project-contract.js";
import { projectsCopy } from "./projects-copy.js";

assertPublicProjects(manifest);
export const projectManifest = manifest;
export function localizeProject(project, locale, mediaOrigin = manifest.mediaOrigin) {
  return {
    ...project,
    title: project.title[locale], location: project.location[locale],
    summary: project.summary[locale], description: project.description[locale],
    workLabel: projectsCopy(locale).types[project.workType],
    images: project.images.map((image) => ({
      ...image, base: projectMediaUrl(image.base, mediaOrigin), fallback: projectMediaUrl(image.fallback, mediaOrigin),
      alt: image.alt[locale], caption: image.caption?.[locale] ?? "",
    })),
  };
}
export function getProjects(locale, filters) {
  return selectProjects(manifest, locale, filters).map((project) => localizeProject(project, locale));
}
export function getProject(locale, slug) {
  const project = selectProjects(manifest, locale).find((project) => project.slug === slug);
  return project && localizeProject(project, locale);
}
