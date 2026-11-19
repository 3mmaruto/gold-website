import ProjectsIndex from "../components/ProjectsIndex";
import { getProjects } from "../lib/projects";
import { projectsMeta } from "../lib/projects-seo";
import "../styles/projects.css";

export function meta({ params, location }) {
  const locale = params.locale === "en" ? "en" : "ar";
  const query = new URLSearchParams(location?.search);
  return projectsMeta(locale, { projects: getProjects(locale), filtered: Boolean(query.get("q") || query.get("type")) });
}
export default function ProjectsPage({ params }) {
  const locale = params.locale === "en" ? "en" : "ar";
  return <ProjectsIndex locale={locale} projects={getProjects(locale)} />;
}
