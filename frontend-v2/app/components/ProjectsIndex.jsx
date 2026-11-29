import { useEffect, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router";
import { FiSearch } from "react-icons/fi";
import Button from "./Button";
import JsonLd from "./JsonLd";
import ProjectCard from "./ProjectCard";
import { normalizeProjectSearch } from "../lib/project-contract.js";
import { projectsCopy } from "../lib/projects-copy.js";
import { projectLinks, projectsJsonLd } from "../lib/projects-seo.js";

export default function ProjectsIndex({ locale, projects }) {
  const copy = projectsCopy(locale);
  const [searchParams, setSearchParams] = useSearchParams();
  const pendingParams = useRef(searchParams);
  useEffect(() => { pendingParams.current = searchParams; }, [searchParams]);
  const [hydrated, setHydrated] = useState(false);
  useEffect(() => { setHydrated(true); }, []);
  // Static HTML and the first client render must agree, even on a filtered URL.
  const query = hydrated ? searchParams.get("q") ?? "" : "";
  const types = [...new Set(projects.map((project) => project.workType))];
  const requestedType = hydrated ? searchParams.get("type") : "all";
  const type = types.includes(requestedType) ? requestedType : "all";
  const terms = normalizeProjectSearch(query).split(" ").filter(Boolean);
  const visible = projects.filter((project) => (type === "all" || project.workType === type)
    && terms.every((term) => normalizeProjectSearch([project.title, project.location, project.summary].join(" ")).includes(term)));
  function update(key, value) {
    // Keep rapid filter + typing actions together before navigation rerenders.
    const next = new URLSearchParams(pendingParams.current);
    if (!value || value === "all") next.delete(key); else next.set(key, value);
    pendingParams.current = next;
    setSearchParams(next, { replace: true, preventScrollReset: true });
  }
  function reset() { pendingParams.current = new URLSearchParams(); setSearchParams({}, { replace: true, preventScrollReset: true }); }
  return (
    <div className="projects-page">
      {projectLinks(locale).map((link) => <link key={link.hrefLang || link.rel} {...link} />)}
      <JsonLd data={projectsJsonLd(locale, { projects: visible })} />
      <div className="container">
        <nav className="breadcrumbs" aria-label={copy.breadcrumb}>
          <Link to={`/${locale}/`}>{copy.home}</Link><span aria-hidden="true">/</span><span aria-current="page">{copy.nav}</span>
        </nav>
        <header className="projects-heading">
          <div><p className="eyebrow">{copy.eyebrow}</p><h1>{copy.title}</h1></div>
          <p>{copy.intro}</p>
        </header>
        {projects.length ? <>
          <div className="projects-toolbar">
            <label className="projects-search"><span>{copy.search}</span>
              <span className="projects-input-wrap"><FiSearch aria-hidden="true" /><input type="search"
                value={query} onChange={(event) => update("q", event.target.value)} aria-controls="project-results" /></span>
            </label>
            <label className="projects-type"><span>{copy.filter}</span><select value={type} onChange={(event) => update("type", event.target.value)} aria-controls="project-results">
              <option value="all">{copy.all}</option>
              {types.map((key) => <option key={key} value={key}>{copy.types[key]}</option>)}
            </select></label>
            <p className="projects-result-count" role="status">{copy.count}: <strong>{visible.length}</strong></p>
            {(query || type !== "all") && visible.length > 0 ? <button className="projects-reset" type="button" onClick={reset}>{copy.reset}</button> : null}
          </div>
          <div id="project-results">
            {visible.length ? <div className="projects-grid">{visible.map((project, index) => <ProjectCard key={project.id} project={project} locale={locale} priority={index < 3} />)}</div>
              : <div className="projects-empty"><h2>{copy.empty}</h2><p>{copy.emptyBody}</p><button className="button button--outline" type="button" onClick={reset}>{copy.reset}</button></div>}
          </div>
        </> : <div className="projects-empty"><h2>{copy.preparing}</h2><p>{copy.preparingBody}</p></div>}
        <section className="project-contact">
          <div><h2>{copy.ctaTitle}</h2><p>{copy.ctaBody}</p></div>
          <Button to={`/${locale}/contact/`}>{copy.contact}</Button>
        </section>
      </div>
    </div>
  );
}
