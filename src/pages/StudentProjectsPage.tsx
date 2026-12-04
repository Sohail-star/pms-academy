import { Code2, ExternalLink, FolderTree, Github, Monitor, Smartphone, X } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ProjectPreviewVisual } from '../components/AcademyVisuals';
import { PageHeader } from '../components/PageHeader';
import { useAcademy } from '../context/AcademyContext';
import { ProjectCategory, StudentProject } from '../types/academy';

const PROJECT_CATEGORIES: ('All' | ProjectCategory)[] = [
  'All',
  'Web Development',
  'E-commerce',
  'Business Websites',
  'Portfolio Websites',
  'Other Projects',
];

export function StudentProjectsPage() {
  const { projects } = useAcademy();
  const [selectedCategory, setSelectedCategory] = useState<'All' | ProjectCategory>('All');
  const [activeProject, setActiveProject] = useState<StudentProject | null>(null);
  const [previewViewport, setPreviewViewport] = useState<'desktop' | 'mobile' | 'repo'>('desktop');

  const publishedProjects = useMemo(() => projects.filter((p) => p.published), [projects]);

  const filteredProjects = useMemo(() => {
    if (selectedCategory === 'All') return publishedProjects;
    return publishedProjects.filter((p) => p.category === selectedCategory);
  }, [publishedProjects, selectedCategory]);

  useEffect(() => {
    if (!activeProject) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setActiveProject(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeProject]);

  const openProjectModal = (
    project: StudentProject,
    mode: 'desktop' | 'mobile' | 'repo' = 'desktop'
  ) => {
    setPreviewViewport(mode);
    setActiveProject(project);
  };

  const isDemoGithubUrl = (url?: string) => !url || url.includes('github.com/example/');

  return (
    <div className="bg-white min-h-[75vh]">
      <PageHeader
        eyebrow="Student Portfolio"
        title="Websites & Applications Built at PMS Academy"
        description="Explore completed student websites across web development, e-commerce stores, business portals, and interactive portfolios."
        actions={
          <Link
            to="/admission"
            className="inline-flex items-center justify-center px-5 py-3 rounded-xl bg-[#1677D2] text-white text-sm font-semibold hover:bg-[#1362B0] transition-colors whitespace-nowrap"
          >
            Build Projects Like These
          </Link>
        }
      />

      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-12">
        {/* Category Filters */}
        <div
          role="tablist"
          aria-label="Project category filters"
          className="flex flex-wrap items-center gap-1.5 p-1.5 bg-[#F5F9FD] border border-[#DCEBFA] rounded-xl w-fit mb-8"
        >
          {PROJECT_CATEGORIES.map((category) => {
            const active = selectedCategory === category;
            return (
              <button
                key={category}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setSelectedCategory(category)}
                className={`px-3.5 py-2 rounded-lg text-xs sm:text-sm font-medium transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-[#1677D2] text-white shadow-xs'
                    : 'text-[#173B63]/80 hover:text-[#173B63] hover:bg-white'
                }`}
              >
                {category}
              </button>
            );
          })}
        </div>

        {/* Projects Grid */}
        {filteredProjects.length === 0 ? (
          <div className="rounded-2xl border border-[#DCEBFA] bg-[#F5F9FD] p-12 text-center max-w-md mx-auto space-y-3">
            <h2 className="font-display font-bold text-lg text-[#173B63]">
              No projects in this category yet
            </h2>
            <p className="text-sm text-[#173B63]/75">
              Select another category filter to view student work.
            </p>
            <button
              type="button"
              onClick={() => setSelectedCategory('All')}
              className="px-4 py-2 rounded-xl bg-[#1677D2] text-white text-sm font-semibold"
            >
              View All Projects
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredProjects.map((project) => (
              <article
                key={project.id}
                className="group bg-white rounded-2xl border border-[#DCEBFA] overflow-hidden flex flex-col justify-between hover:border-[#69B7F7] hover:shadow-[0_14px_30px_-12px_rgba(22,119,210,0.18)] transition-all"
              >
                <div>
                  <button
                    type="button"
                    onClick={() => openProjectModal(project, 'desktop')}
                    className="block w-full text-left focus:outline-none"
                    aria-label={`Preview ${project.title}`}
                  >
                    <ProjectPreviewVisual scheme={project.visualScheme} title={project.title} compact />
                  </button>

                  <div className="p-6 space-y-3">
                    <div className="flex items-center gap-2 text-xs font-medium text-[#1677D2]">
                      <span>{project.category}</span>
                      <span aria-hidden="true">·</span>
                      <span className="text-[#173B63]/70">By {project.studentAuthor}</span>
                    </div>

                    <h2 className="font-display font-bold text-xl text-[#173B63] group-hover:text-[#1677D2] transition-colors">
                      <button
                        type="button"
                        onClick={() => openProjectModal(project, 'desktop')}
                        className="text-left focus:outline-none"
                      >
                        {project.title}
                      </button>
                    </h2>

                    <p className="text-sm text-[#173B63]/75 leading-relaxed">
                      {project.description}
                    </p>

                    <p className="text-xs font-mono text-[#173B63]/65 pt-1">
                      {project.technologies.join(' · ')}
                    </p>
                  </div>
                </div>

                <div className="px-6 pb-6 flex items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => openProjectModal(project, 'desktop')}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#1677D2] text-white text-sm font-semibold hover:bg-[#1362B0] transition-colors whitespace-nowrap"
                  >
                    <ExternalLink className="w-4 h-4" />
                    Live Preview
                  </button>
                  {project.githubUrl &&
                    (isDemoGithubUrl(project.githubUrl) ? (
                      <button
                        type="button"
                        onClick={() => openProjectModal(project, 'repo')}
                        className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#F5F9FD] border border-[#DCEBFA] text-[#173B63] text-sm font-semibold hover:bg-[#EAF5FF] transition-colors whitespace-nowrap"
                      >
                        <Github className="w-4 h-4" />
                        GitHub
                      </button>
                    ) : (
                      <a
                        href={project.githubUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#F5F9FD] border border-[#DCEBFA] text-[#173B63] text-sm font-semibold hover:bg-[#EAF5FF] transition-colors whitespace-nowrap"
                      >
                        <Github className="w-4 h-4" />
                        GitHub
                      </a>
                    ))}
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      {/* Project Preview Modal */}
      {activeProject && (
        <div
          className="fixed inset-0 z-50 bg-[#173B63]/55 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="project-modal-title"
          onClick={() => setActiveProject(null)}
        >
          <div
            className="bg-white rounded-2xl border border-[#DCEBFA] max-w-3xl w-full overflow-hidden shadow-2xl max-h-[92vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Preview Toolbar */}
            <div className="flex flex-wrap items-center justify-between gap-2 px-5 py-3.5 bg-[#F5F9FD] border-b border-[#DCEBFA]">
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold text-[#173B63]">
                  Interactive Project Preview
                </span>
              </div>
              <div className="flex items-center gap-2">
                <div className="inline-flex rounded-lg bg-white border border-[#DCEBFA] p-0.5">
                  <button
                    type="button"
                    onClick={() => setPreviewViewport('desktop')}
                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-medium transition-colors ${
                      previewViewport === 'desktop'
                        ? 'bg-[#1677D2] text-white'
                        : 'text-[#173B63]/75 hover:text-[#173B63]'
                    }`}
                  >
                    <Monitor className="w-3.5 h-3.5" />
                    Desktop
                  </button>
                  <button
                    type="button"
                    onClick={() => setPreviewViewport('mobile')}
                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-medium transition-colors ${
                      previewViewport === 'mobile'
                        ? 'bg-[#1677D2] text-white'
                        : 'text-[#173B63]/75 hover:text-[#173B63]'
                    }`}
                  >
                    <Smartphone className="w-3.5 h-3.5" />
                    Mobile
                  </button>
                  <button
                    type="button"
                    onClick={() => setPreviewViewport('repo')}
                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-medium transition-colors ${
                      previewViewport === 'repo'
                        ? 'bg-[#1677D2] text-white'
                        : 'text-[#173B63]/75 hover:text-[#173B63]'
                    }`}
                  >
                    <Code2 className="w-3.5 h-3.5" />
                    Repo Specs
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveProject(null)}
                  aria-label="Close project preview"
                  className="w-8 h-8 rounded-lg bg-white border border-[#DCEBFA] text-[#173B63] hover:bg-[#EAF5FF] flex items-center justify-center"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {previewViewport === 'repo' ? (
              <div className="bg-[#173B63] text-[#EAF5FF] p-6 border-b border-[#DCEBFA] space-y-4">
                <div className="flex items-center justify-between text-xs font-mono">
                  <span className="flex items-center gap-2 text-[#69B7F7]">
                    <FolderTree className="w-4 h-4" />
                    pms-student-portfolio / {activeProject.title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}
                  </span>
                  <span className="text-[#EAF5FF]/70">Frontend Structure Preview</span>
                </div>
                <div className="rounded-xl bg-[#0F2946] border border-white/10 p-4 font-mono text-xs space-y-1.5 text-[#EAF5FF]/90">
                  <p>├── src/</p>
                  <p>│   ├── components/  (Reusable UI cards, navigation, responsive modals)</p>
                  <p>│   ├── pages/       (Landing, catalog, detail views, contact workflows)</p>
                  <p>│   ├── styles/      (Tailwind CSS tokens & layout utilities)</p>
                  <p>│   └── main.tsx     (Application entry & router setup)</p>
                  <p>└── package.json     ({activeProject.technologies.join(', ')})</p>
                </div>
              </div>
            ) : (
              <div className="bg-[#EAF5FF]/50 flex justify-center border-b border-[#DCEBFA]">
                <div
                  className={`transition-all duration-200 ${
                    previewViewport === 'mobile' ? 'w-full max-w-[340px] py-4' : 'w-full'
                  }`}
                >
                  <ProjectPreviewVisual scheme={activeProject.visualScheme} title={activeProject.title} />
                </div>
              </div>
            )}

            <div className="p-6 sm:p-7 space-y-5">
              <div>
                <p className="text-xs font-semibold text-[#1677D2]">
                  {activeProject.category} · Built by {activeProject.studentAuthor}
                </p>
                <h2 id="project-modal-title" className="font-display font-bold text-2xl text-[#173B63] mt-1">
                  {activeProject.title}
                </h2>
                <p className="text-sm text-[#173B63]/80 leading-relaxed mt-2">
                  {activeProject.description}
                </p>
              </div>

              <div className="space-y-2">
                <h3 className="font-display font-semibold text-sm text-[#173B63]">
                  Project Highlights
                </h3>
                <ul className="space-y-1.5 text-sm text-[#173B63]/80">
                  {activeProject.highlights.map((item) => (
                    <li key={item} className="flex items-start gap-2">
                      <span className="w-1.5 h-1.5 rounded-full bg-[#1677D2] mt-2 shrink-0" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="pt-4 border-t border-[#EAF5FF] flex flex-wrap items-center justify-between gap-3">
                <p className="text-xs font-mono text-[#173B63]/70">
                  Stack: {activeProject.technologies.join(' · ')}
                </p>
                <div className="flex items-center gap-2.5">
                  {activeProject.githubUrl && !isDemoGithubUrl(activeProject.githubUrl) && (
                    <a
                      href={activeProject.githubUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#F5F9FD] border border-[#DCEBFA] text-sm font-semibold text-[#173B63] hover:bg-[#EAF5FF]"
                    >
                      <Github className="w-4 h-4" />
                      Open Repository
                    </a>
                  )}
                  <Link
                    to="/admission"
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#1677D2] text-white text-sm font-semibold hover:bg-[#1362B0]"
                  >
                    Learn to Build This
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
