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
  const { projects, siteSettings, publicLoaded } = useAcademy();
  const { controls } = siteSettings;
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
  const isDemoLiveUrl = (url?: string) => !url || url.includes('example.com/');

  if (!controls.showStudentProjectsSection) {
    return (
      <div className="bg-white dark:bg-[#0B1320] min-h-[75vh] transition-colors">
        <PageHeader
          eyebrow="Student Portfolio"
          title="Student Projects"
          description="Completed websites and real-world applications built by PMS Academy students."
        />
        <section className="max-w-2xl mx-auto px-4 sm:px-6 py-16">
          <div className="rounded-3xl bg-[#F5F9FD] dark:bg-[#111C2E] border border-[#DCEBFA] dark:border-[#243652] p-8 sm:p-10 text-center space-y-4">
            <h2 className="font-display font-bold text-2xl text-[#173B63] dark:text-white">
              Student Projects Section Is Currently Hidden
            </h2>
            <p className="text-sm text-[#173B63]/75 dark:text-slate-300 leading-relaxed">
              The administrator has temporarily turned off the public Student Projects section in Website Controls.
            </p>
            <div className="pt-2 flex flex-wrap items-center justify-center gap-3">
              <Link
                to="/"
                className="px-5 py-2.5 rounded-xl bg-[#1677D2] text-white text-sm font-semibold hover:bg-[#1362B0]"
              >
                Return Home
              </Link>
              {controls.showCoursesSection && (
                <Link
                  to="/courses"
                  className="px-5 py-2.5 rounded-xl bg-white dark:bg-[#17263D] border border-[#DCEBFA] dark:border-[#2B4163] text-[#173B63] dark:text-slate-100 text-sm font-semibold hover:bg-[#EAF5FF] dark:hover:bg-[#1E3352]"
                >
                  Browse Courses
                </Link>
              )}
            </div>
          </div>
        </section>
      </div>
    );
  }

  return (
    <div className="bg-white dark:bg-[#0B1320] min-h-[75vh] transition-colors">
      <PageHeader
        eyebrow="Student Portfolio"
        title="Websites & Applications Built at PMS Academy"
        description="Explore completed student websites across web development, e-commerce stores, business portals, and interactive portfolios."
        actions={
          controls.showAdmissionForm ? (
            <Link
              to="/admission"
              className="inline-flex items-center justify-center px-5 py-3 rounded-xl bg-[#1677D2] text-white text-sm font-semibold hover:bg-[#1362B0] transition-colors whitespace-nowrap"
            >
              Build Projects Like These
            </Link>
          ) : undefined
        }
      />

      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-12">
        {/* Category Filters */}
        <div
          role="tablist"
          aria-label="Project category filters"
          className="flex flex-wrap items-center gap-1.5 p-1.5 bg-[#F5F9FD] dark:bg-[#111C2E] border border-[#DCEBFA] dark:border-[#243652] rounded-xl w-full sm:w-fit mb-8"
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
                    : 'text-[#173B63]/80 dark:text-slate-300 hover:text-[#173B63] dark:hover:text-white hover:bg-white dark:hover:bg-[#17263D]'
                }`}
              >
                {category}
              </button>
            );
          })}
        </div>

        {/* Projects Grid */}
        {!publicLoaded ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6" aria-busy="true">
            {[1, 2, 3].map((slot) => (
              <div
                key={slot}
                className="rounded-2xl border border-[#DCEBFA] dark:border-[#243652] bg-[#F5F9FD] dark:bg-[#111C2E] h-96 animate-pulse"
              />
            ))}
          </div>
        ) : filteredProjects.length === 0 ? (
          <div className="rounded-2xl border border-[#DCEBFA] dark:border-[#243652] bg-[#F5F9FD] dark:bg-[#111C2E] p-12 text-center max-w-md mx-auto space-y-3">
            <h2 className="font-display font-bold text-lg text-[#173B63] dark:text-white">
              No projects in this category yet
            </h2>
            <p className="text-sm text-[#173B63]/75 dark:text-slate-300">
              Select another category filter to view student work.
            </p>
            <button
              type="button"
              onClick={() => setSelectedCategory('All')}
              className="px-4 py-2 rounded-xl bg-[#1677D2] text-white text-sm font-semibold hover:bg-[#1362B0]"
            >
              View All Projects
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredProjects.map((project) => (
              <article
                key={project.id}
                className="group bg-white dark:bg-[#111C2E] rounded-2xl border border-[#DCEBFA] dark:border-[#243652] overflow-hidden flex flex-col justify-between hover:border-[#69B7F7] dark:hover:border-[#69B7F7] hover:shadow-[0_14px_30px_-12px_rgba(22,119,210,0.18)] transition-all"
              >
                <div>
                  <button
                    type="button"
                    onClick={() => openProjectModal(project, 'desktop')}
                    className="block w-full text-left focus:outline-none"
                    aria-label={`Preview ${project.title}`}
                  >
                    <ProjectPreviewVisual
                      scheme={project.visualScheme}
                      title={project.title}
                      screenshotUrl={project.screenshotUrl}
                      compact
                    />
                  </button>

                  <div className="p-6 space-y-3">
                    <div className="flex items-center gap-2 text-xs font-medium text-[#1677D2] dark:text-[#69B7F7]">
                      <span>{project.category}</span>
                      <span aria-hidden="true">·</span>
                      <span className="text-[#173B63]/70 dark:text-slate-400">By {project.studentAuthor}</span>
                    </div>

                    <h2 className="font-display font-bold text-xl text-[#173B63] dark:text-white group-hover:text-[#1677D2] dark:group-hover:text-[#69B7F7] transition-colors">
                      <button
                        type="button"
                        onClick={() => openProjectModal(project, 'desktop')}
                        className="text-left focus:outline-none"
                      >
                        {project.title}
                      </button>
                    </h2>

                    <p className="text-sm text-[#173B63]/75 dark:text-slate-300 leading-relaxed">
                      {project.description}
                    </p>

                    <p className="text-xs font-mono text-[#173B63]/65 dark:text-slate-400 pt-1">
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
                        className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#F5F9FD] dark:bg-[#17263D] border border-[#DCEBFA] dark:border-[#2B4163] text-[#173B63] dark:text-slate-100 text-sm font-semibold hover:bg-[#EAF5FF] dark:hover:bg-[#1E3352] transition-colors whitespace-nowrap"
                      >
                        <Github className="w-4 h-4" />
                        GitHub
                      </button>
                    ) : (
                      <a
                        href={project.githubUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#F5F9FD] dark:bg-[#17263D] border border-[#DCEBFA] dark:border-[#2B4163] text-[#173B63] dark:text-slate-100 text-sm font-semibold hover:bg-[#EAF5FF] dark:hover:bg-[#1E3352] transition-colors whitespace-nowrap"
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
          className="fixed inset-0 z-50 bg-[#173B63]/55 dark:bg-black/75 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="project-modal-title"
          onClick={() => setActiveProject(null)}
        >
          <div
            className="bg-white dark:bg-[#111C2E] rounded-2xl border border-[#DCEBFA] dark:border-[#243652] max-w-3xl w-full overflow-hidden shadow-2xl max-h-[92vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Preview Toolbar */}
            <div className="flex flex-wrap items-center justify-between gap-2 px-5 py-3.5 bg-[#F5F9FD] dark:bg-[#0E1829] border-b border-[#DCEBFA] dark:border-[#243652]">
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold text-[#173B63] dark:text-slate-100">
                  Interactive Project Preview
                </span>
              </div>
              <div className="flex items-center gap-2">
                <div className="inline-flex rounded-lg bg-white dark:bg-[#17263D] border border-[#DCEBFA] dark:border-[#2B4163] p-0.5">
                  <button
                    type="button"
                    onClick={() => setPreviewViewport('desktop')}
                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-medium transition-colors ${
                      previewViewport === 'desktop'
                        ? 'bg-[#1677D2] text-white'
                        : 'text-[#173B63]/75 dark:text-slate-300 hover:text-[#173B63] dark:hover:text-white'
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
                        : 'text-[#173B63]/75 dark:text-slate-300 hover:text-[#173B63] dark:hover:text-white'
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
                        : 'text-[#173B63]/75 dark:text-slate-300 hover:text-[#173B63] dark:hover:text-white'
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
                  className="w-8 h-8 rounded-lg bg-white dark:bg-[#17263D] border border-[#DCEBFA] dark:border-[#2B4163] text-[#173B63] dark:text-slate-200 hover:bg-[#EAF5FF] dark:hover:bg-[#1E3352] flex items-center justify-center"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {previewViewport === 'repo' ? (
              <div className="bg-[#173B63] dark:bg-[#070D17] text-[#EAF5FF] p-6 border-b border-[#DCEBFA] dark:border-[#243652] space-y-4">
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
              <div className="bg-[#EAF5FF]/50 dark:bg-[#0E1829] flex justify-center border-b border-[#DCEBFA] dark:border-[#243652]">
                <div
                  className={`transition-all duration-200 ${
                    previewViewport === 'mobile' ? 'w-full max-w-[340px] py-4' : 'w-full'
                  }`}
                >
                  <ProjectPreviewVisual
                    scheme={activeProject.visualScheme}
                    title={activeProject.title}
                    screenshotUrl={activeProject.screenshotUrl}
                  />
                </div>
              </div>
            )}

            <div className="p-6 sm:p-7 space-y-5">
              <div>
                <p className="text-xs font-semibold text-[#1677D2] dark:text-[#69B7F7]">
                  {activeProject.category} · Built by {activeProject.studentAuthor}
                </p>
                <h2 id="project-modal-title" className="font-display font-bold text-2xl text-[#173B63] dark:text-white mt-1">
                  {activeProject.title}
                </h2>
                <p className="text-sm text-[#173B63]/80 dark:text-slate-300 leading-relaxed mt-2">
                  {activeProject.description}
                </p>
              </div>

              <div className="space-y-2">
                <h3 className="font-display font-semibold text-sm text-[#173B63] dark:text-white">
                  Project Highlights
                </h3>
                <ul className="space-y-1.5 text-sm text-[#173B63]/80 dark:text-slate-300">
                  {activeProject.highlights.map((item) => (
                    <li key={item} className="flex items-start gap-2">
                      <span className="w-1.5 h-1.5 rounded-full bg-[#1677D2] dark:bg-[#69B7F7] mt-2 shrink-0" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="pt-4 border-t border-[#EAF5FF] dark:border-[#1E2E47] flex flex-wrap items-center justify-between gap-3">
                <p className="text-xs font-mono text-[#173B63]/70 dark:text-slate-400">
                  Stack: {activeProject.technologies.join(' · ')}
                </p>
                <div className="flex flex-wrap items-center gap-2.5">
                  {activeProject.liveUrl && !isDemoLiveUrl(activeProject.liveUrl) && (
                    <a
                      href={activeProject.liveUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#EAF5FF] dark:bg-[#172C49] border border-[#CFE3F8] dark:border-[#2B4163] text-sm font-semibold text-[#1677D2] dark:text-[#69B7F7] hover:bg-[#DCEBFA] dark:hover:bg-[#1D3556]"
                    >
                      <ExternalLink className="w-4 h-4" />
                      Visit Live Site
                    </a>
                  )}
                  {activeProject.githubUrl && !isDemoGithubUrl(activeProject.githubUrl) && (
                    <a
                      href={activeProject.githubUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#F5F9FD] dark:bg-[#17263D] border border-[#DCEBFA] dark:border-[#2B4163] text-sm font-semibold text-[#173B63] dark:text-slate-100 hover:bg-[#EAF5FF] dark:hover:bg-[#1E3352]"
                    >
                      <Github className="w-4 h-4" />
                      Open Repository
                    </a>
                  )}
                  {controls.showAdmissionForm && (
                    <Link
                      to="/admission"
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#1677D2] text-white text-sm font-semibold hover:bg-[#1362B0]"
                    >
                      Learn to Build This
                    </Link>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
