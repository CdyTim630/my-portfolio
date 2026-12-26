import type { Project } from "@/lib/projects";
import type { PortfolioLocale } from "@/lib/portfolio-locale";

export default function ArchitectureDiagram({
  project,
  locale = "en",
}: {
  project: Project;
  locale?: PortfolioLocale;
}) {
  const isResearch = project.visual === "pipeline";
  const zh = locale === "zh-TW";
  if (!project.architecture.length) return null;
  return (
    <figure className="architecture-diagram">
      <figcaption>
        {isResearch
          ? zh
            ? "研究流程"
            : "Research workflow"
          : zh
            ? "系統架構"
            : "How the pieces connect"}
      </figcaption>
      <ol className="architecture-nodes" data-across={project.architecture.length < 5 ? "" : undefined} data-reveal>
        {project.architecture.map((node) => (
          <li key={node.label}>
            <strong>{node.label}</strong>
            <p>{node.detail}</p>
          </li>
        ))}
      </ol>
    </figure>
  );
}
