import { Link, useLocation } from "react-router";
import Button from "./Button";
import JsonLd from "./JsonLd";
import ProjectPhotos from "./ProjectPhotos";
import { projectPath } from "../lib/project-contract.js";
import { projectsCopy } from "../lib/projects-copy.js";
import { projectLinks, projectsJsonLd } from "../lib/projects-seo.js";
import { getCatalogProduct } from "../lib/catalog";
import { getContent } from "../lib/content";

export default function ProjectProfile({ project, locale }) {
  const copy = projectsCopy(locale);
  const guide = getContent(locale).solutions.heatPumps.overview;
  const { state } = useLocation();
  // Navigation context is a query only: never accept arbitrary destinations.
  const saved = typeof state?.projectsSearch === "string" && state.projectsSearch.startsWith("?") ? state.projectsSearch : "";
  const query = new URLSearchParams(saved);
  const preserved = new URLSearchParams();
  for (const key of ["q", "type"]) if (query.has(key)) preserved.set(key, query.get(key));
  const back = projectPath(locale) + (preserved.size ? "?" + preserved.toString() : "");
  const products = project.productSlugs.map((slug) => getCatalogProduct(locale, slug)).filter(Boolean);
  return (
    <div className="projects-page project-profile">
      {projectLinks(locale, project.slug).map((link) => <link key={link.hrefLang || link.rel} {...link} />)}
      <JsonLd data={projectsJsonLd(locale, { project })} />
      <div className="container">
        <nav className="breadcrumbs" aria-label={copy.breadcrumb}>
          <Link to={`/${locale}/`}>{copy.home}</Link><span aria-hidden="true">/</span>
          <Link to={back}>{copy.nav}</Link><span aria-hidden="true">/</span><span aria-current="page">{project.title}</span>
        </nav>
        <header className="project-profile-heading">
          <div><p className="eyebrow">{project.workLabel}</p><h1>{project.title}</h1></div>
          <dl className="project-facts">
            <div><dt>{copy.location}</dt><dd>{project.location}</dd></div>
            <div><dt>{copy.work}</dt><dd>{project.workLabel}</dd></div>
            {project.completedAt ? <div><dt>{copy.completed}</dt><dd><time dateTime={project.completedAt}>{new Intl.DateTimeFormat(locale, { year: "numeric", month: "long", day: "numeric", timeZone: "UTC" }).format(new Date(project.completedAt))}</time></dd></div> : null}
          </dl>
        </header>
        <ProjectPhotos images={project.images} locale={locale} />
        <section className="project-overview">
          <h2>{copy.overview}</h2>
          <div>
            {project.description.map((paragraph, index) => <p key={index}>{paragraph}</p>)}
            {Object.hasOwn(guide.projects, project.slug) && (
              <Link className="guide-link" to={`/${locale}/heat-pumps/`}>{guide.back}</Link>
            )}
          </div>
        </section>
        {products.length ? <section className="project-related">
          <h2>{copy.products}</h2>
          <ul>{products.map((product) => <li key={product.slug}><Link to={`/${locale}/${product.detailsPath}`}>{product.name}</Link></li>)}</ul>
        </section> : null}
        <section className="project-contact">
          <div><h2>{copy.ctaTitle}</h2><p>{copy.ctaBody}</p></div>
          <Button to={`/${locale}/contact/`}>{copy.contact}</Button>
        </section>
        <Link className="project-back-link" to={back}>{copy.back}</Link>
      </div>
    </div>
  );
}
