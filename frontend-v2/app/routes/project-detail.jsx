import { Link, isRouteErrorResponse, useParams, useRouteError } from "react-router";
import ProjectProfile from "../components/ProjectProfile";
import { getProject } from "../lib/projects";
import { projectPath } from "../lib/project-contract.js";
import { projectsCopy } from "../lib/projects-copy.js";
import { projectsMeta } from "../lib/projects-seo";
import "../styles/projects.css";

function loadProject(params) {
  const project = getProject(params.locale, params.projectSlug);
  if (!project) throw new Response("Not found", { status: 404 });
  return { project };
}
export function loader({ params }) { return loadProject(params); }
export function clientLoader({ params }) { return loadProject(params); }
export function meta({ params, error }) {
  const locale = params.locale === "en" ? "en" : "ar";
  const project = getProject(locale, params.projectSlug);
  return projectsMeta(locale, { project, missing: Boolean(error || !project) });
}
export default function ProjectPage({ params, loaderData }) {
  return <ProjectProfile project={loaderData.project} locale={params.locale} />;
}
export function ErrorBoundary() {
  const error = useRouteError();
  const params = useParams();
  const locale = params.locale === "en" ? "en" : "ar";
  if (!isRouteErrorResponse(error) || error.status !== 404) throw error;
  const copy = projectsCopy(locale);
  return <section className="projects-page"><div className="container projects-empty">
    <h1>{copy.missing}</h1><p>{copy.missingBody}</p>
    <Link className="button button--outline" to={projectPath(locale)}>{copy.back}</Link>
  </div></section>;
}
