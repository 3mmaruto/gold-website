import { productionOrigin } from "./seo";
import { projectPath } from "./project-contract.js";
import { projectsCopy } from "./projects-copy.js";

export function projectLinks(locale, slug = "") {
  return [
    { rel: "canonical", href: productionOrigin + projectPath(locale, slug) },
    ...["ar", "en"].map((language) => ({ rel: "alternate", hrefLang: language, href: productionOrigin + projectPath(language, slug) })),
    { rel: "alternate", hrefLang: "x-default", href: productionOrigin + projectPath("ar", slug) },
  ];
}
export function projectsMeta(locale, { project, projects = [], filtered = false, missing = false } = {}) {
  const copy = projectsCopy(locale);
  if (missing) return [{ title: copy.missing + " | GOLD" }, { name: "robots", content: "noindex, follow" }];
  const title = project ? project.title + " | " + copy.nav + " GOLD" : copy.seoTitle;
  const description = project?.summary ?? copy.seoDescription;
  const image = (project ?? projects[0])?.images.find((image) => image.cover);
  return [
    { title }, { name: "description", content: description },
    { name: "robots", content: filtered || (!project && !projects.length) ? "noindex, follow" : "index, follow, max-image-preview:large" },
    { property: "og:type", content: "website" }, { property: "og:site_name", content: "GOLD | Gold Group" },
    { property: "og:title", content: title }, { property: "og:description", content: description },
    { property: "og:url", content: productionOrigin + projectPath(locale, project?.slug) },
    { property: "og:locale", content: locale === "ar" ? "ar_SY" : "en_US" },
    { property: "og:locale:alternate", content: locale === "ar" ? "en_US" : "ar_SY" },
    { name: "twitter:card", content: image ? "summary_large_image" : "summary" },
    { name: "twitter:title", content: title }, { name: "twitter:description", content: description },
    ...(image ? [
      { property: "og:image", content: new URL(image.fallback, productionOrigin).href },
      { property: "og:image:width", content: String(image.width) }, { property: "og:image:height", content: String(image.height) },
      { property: "og:image:alt", content: image.alt }, { name: "twitter:image", content: new URL(image.fallback, productionOrigin).href },
    ] : []),
  ];
}
export function projectsJsonLd(locale, { project, projects = [] } = {}) {
  const copy = projectsCopy(locale);
  const url = productionOrigin + projectPath(locale, project?.slug);
  const breadcrumbs = [
    { "@type": "ListItem", position: 1, name: copy.home, item: productionOrigin + "/" + locale + "/" },
    { "@type": "ListItem", position: 2, name: copy.nav, item: productionOrigin + projectPath(locale) },
    ...(project ? [{ "@type": "ListItem", position: 3, name: project.title, item: url }] : []),
  ];
  const page = project ? {
    "@type": "WebPage", name: project.title, description: project.summary,
    primaryImageOfPage: new URL(project.images.find((image) => image.cover).fallback, productionOrigin).href,
    associatedMedia: project.images.map((image) => ({
      "@type": "ImageObject", contentUrl: new URL(image.fallback, productionOrigin).href,
      caption: image.caption || image.alt, width: image.width, height: image.height,
    })),
  } : {
    "@type": "CollectionPage", name: copy.seoTitle, description: copy.seoDescription,
    mainEntity: {
      "@type": "ItemList",
      itemListElement: projects.map((item, index) => ({
        "@type": "ListItem", position: index + 1, name: item.title,
        url: productionOrigin + projectPath(locale, item.slug),
      })),
    },
  };
  return [
    { "@context": "https://schema.org", ...page, "@id": url + "#page", url, inLanguage: locale },
    { "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: breadcrumbs },
  ];
}
