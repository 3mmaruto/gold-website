import { FiArrowUpRight, FiMapPin } from "react-icons/fi";
import { Link, useLocation } from "react-router";
import ResponsivePicture from "./ResponsivePicture";
import { projectPath } from "../lib/project-contract.js";
import { projectsCopy } from "../lib/projects-copy.js";

export default function ProjectCard({ project, locale, priority = false }) {
  const { search } = useLocation();
  const copy = projectsCopy(locale);
  const image = project.images.find((image) => image.cover);
  return (
    <article className="project-card">
      <ResponsivePicture source={image} alt={image.alt} priority={priority}
        className="project-card-picture" sizes="(max-width: 639px) calc(100vw - 40px), (max-width: 1023px) 46vw, 400px" />
      <div className="project-card-copy">
        <p className="project-work-type">{project.workLabel}</p>
        <h2>{project.title}</h2>
        <p className="project-location"><FiMapPin aria-hidden="true" /><span>{project.location}</span></p>
        <p className="project-card-summary">{project.summary}</p>
        <Link to={projectPath(locale, project.slug)} state={{ projectsSearch: search }}
          className="project-details-link" aria-label={copy.details + " — " + project.title}>
          <span>{copy.details}</span><FiArrowUpRight aria-hidden="true" />
        </Link>
      </div>
    </article>
  );
}
