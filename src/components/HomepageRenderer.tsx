import {
  ArrowRight,
  Award,
  BookOpen,
  Code2,
  HeadphonesIcon,
  Megaphone,
  MessageSquareHeart,
  Star,
  Trophy,
} from 'lucide-react';
import { motion } from 'motion/react';
import { Fragment, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAcademy } from '../context/AcademyContext';
import {
  HomepageContent,
  HomepageSectionConfig,
  StudentProject,
  SuccessStory,
} from '../types/academy';
import { HeroDeviceShowcase, ProjectPreviewVisual, StudentAvatar } from './AcademyVisuals';
import { CourseCard } from './CourseCard';
import { StarRating } from './PageHeader';

const HIGHLIGHTS = [
  {
    title: 'Expert Courses',
    subtitle: 'Structured career tracks',
    icon: BookOpen,
    to: '/courses',
  },
  {
    title: 'Student Success Stories',
    subtitle: 'Verified career outcomes',
    icon: Trophy,
    to: '/success-stories',
  },
  {
    title: 'Real Projects Portfolio',
    subtitle: 'Live student websites',
    icon: Code2,
    to: '/projects',
  },
  {
    title: 'Student Reviews',
    subtitle: 'Honest learner ratings',
    icon: Star,
    to: '/reviews',
  },
  {
    title: 'Student Support',
    subtitle: 'Guided mentorship',
    icon: HeadphonesIcon,
    to: '/contact',
  },
];

function SmartCtaLink({
  href,
  className,
  children,
}: {
  href: string;
  className: string;
  children: React.ReactNode;
}) {
  if (href.startsWith('http://') || href.startsWith('https://')) {
    return (
      <a href={href} target="_blank" rel="noopener noreferrer" className={className}>
        {children}
      </a>
    );
  }
  return (
    <Link to={href || '/'} className={className}>
      {children}
    </Link>
  );
}

function CustomSectionImage({
  src,
  alt,
  tone,
}: {
  src: string;
  alt: string;
  tone: 'white' | 'soft' | 'navy';
}) {
  const [imgError, setImgError] = useState(false);

  useEffect(() => {
    setImgError(false);
  }, [src]);

  if (imgError) {
    return (
      <div
        className={`rounded-2xl overflow-hidden border aspect-[16/10] flex flex-col items-center justify-center p-6 text-center ${
          tone === 'navy'
            ? 'bg-white/10 border-white/20 text-[#EAF5FF]'
            : 'bg-[#EAF5FF] dark:bg-[#17263D] border-[#DCEBFA] dark:border-[#243652] text-[#173B63]/75 dark:text-slate-300'
        }`}
      >
        <Award className="w-8 h-8 mb-2 opacity-75" />
        <p className="text-xs font-medium">{alt}</p>
      </div>
    );
  }

  return (
    <div className="rounded-2xl overflow-hidden border border-[#DCEBFA]/60 dark:border-[#243652] shadow-sm aspect-[16/10] bg-white dark:bg-[#111C2E]">
      <img
        src={src}
        alt={alt}
        referrerPolicy="no-referrer"
        onError={() => setImgError(true)}
        className="w-full h-full object-cover"
      />
    </div>
  );
}

function selectFeatured<T extends { published: boolean; featured?: boolean }>(items: T[]): T[] {
  const published = items.filter((item) => item.published);
  const flagged = published.filter((item) => item.featured);
  if (flagged.length > 0) {
    return flagged.slice(0, 6);
  }
  return published.slice(0, 3);
}

export function HomepageRenderer({
  overrideHomepage,
  isPreview = false,
}: {
  overrideHomepage?: HomepageContent;
  isPreview?: boolean;
}) {
  const navigate = useNavigate();
  const {
    courses,
    stories,
    projects,
    reviews,
    homepageContent: liveHomepage,
    siteSettings,
    publicLoaded,
  } = useAcademy();

  const homepageContent = overrideHomepage ?? liveHomepage;
  const { controls } = siteSettings;

  const [selectedStory, setSelectedStory] = useState<SuccessStory | null>(null);
  const [selectedProject, setSelectedProject] = useState<StudentProject | null>(null);

  const featuredCourses = selectFeatured(courses);
  const featuredStories = selectFeatured(stories);
  const featuredProjects = selectFeatured(projects);
  const featuredReviews = selectFeatured(reviews);

  const visibleHighlights = HIGHLIGHTS.filter((item) => {
    if (item.to === '/courses') return controls.showCoursesSection;
    if (item.to === '/success-stories') return controls.showSuccessStoriesSection;
    if (item.to === '/projects') return controls.showStudentProjectsSection;
    if (item.to === '/reviews') return controls.showReviewsSection;
    if (item.to === '/contact') return controls.showContactSection;
    return true;
  });

  const highlightsGridCols =
    visibleHighlights.length === 1
      ? 'lg:grid-cols-1 max-w-md'
      : visibleHighlights.length === 2
      ? 'lg:grid-cols-2'
      : visibleHighlights.length === 3
      ? 'lg:grid-cols-3'
      : visibleHighlights.length === 4
      ? 'lg:grid-cols-4'
      : 'lg:grid-cols-5';

  useEffect(() => {
    if (!selectedStory && !selectedProject) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setSelectedStory(null);
        setSelectedProject(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selectedStory, selectedProject]);

  const orderedSections = (homepageContent.sections || []).filter((s) => s.visible);

  const renderSection = (section: HomepageSectionConfig) => {
    if (section.key === 'hero') {
      return (
        <section className="relative overflow-hidden bg-[#EAF5FF] bg-[linear-gradient(135deg,#EAF5FF_0%,#F5F9FD_52%,#FFFFFF_100%)] dark:bg-[#0E1A2E] dark:bg-[linear-gradient(135deg,#10213B_0%,#0E1A2E_52%,#0B1526_100%)] border-b border-[#DCEBFA] dark:border-[#1E2E47]">
          <div
            className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_85%_15%,rgba(105,183,247,0.16),transparent_55%)] dark:bg-[radial-gradient(circle_at_85%_18%,rgba(105,183,247,0.12),transparent_52%)]"
            aria-hidden="true"
          />
          <div
            className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_15%_85%,rgba(22,119,210,0.10),transparent_50%)] dark:bg-[radial-gradient(circle_at_15%_85%,rgba(22,119,210,0.14),transparent_52%)]"
            aria-hidden="true"
          />

          <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-20 lg:py-24">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 sm:gap-10 lg:gap-12 items-center">
              <motion.div
                initial={false}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
                className="lg:col-span-6 space-y-5 sm:space-y-6 min-w-0"
              >
                <p className="text-sm font-semibold text-[#1677D2] dark:text-[#69B7F7]">
                  {homepageContent.heroBadge}
                </p>

                <h1 className="font-display font-extrabold text-[clamp(2.25rem,4vw,3.75rem)] leading-[1.1] tracking-tight text-[#173B63] dark:text-white max-w-xl">
                  {homepageContent.heroTitle}
                </h1>

                <p className="text-base sm:text-lg text-[#173B63]/80 dark:text-slate-300 leading-relaxed max-w-xl">
                  {homepageContent.heroSubtitle}
                </p>

                {(controls.showCoursesSection || controls.showAdmissionForm) && (
                  <div className="flex flex-wrap items-center gap-3.5 pt-1 sm:pt-2">
                    {controls.showCoursesSection && (
                      <Link
                        to="/courses"
                        className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl bg-[#1677D2] text-white font-semibold text-sm sm:text-base hover:bg-[#1362B0] transition-colors shadow-sm whitespace-nowrap"
                      >
                        {homepageContent.primaryCtaLabel}
                        <ArrowRight className="w-4 h-4" />
                      </Link>
                    )}
                    {controls.showAdmissionForm && (
                      <Link
                        to="/admission"
                        className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl bg-white dark:bg-[#17263D] text-[#173B63] dark:text-slate-100 border border-[#CFE3F8] dark:border-[#2B4163] font-semibold text-sm sm:text-base hover:bg-[#EAF5FF] dark:hover:bg-[#1D314F] transition-colors whitespace-nowrap"
                      >
                        {homepageContent.secondaryCtaLabel}
                      </Link>
                    )}
                  </div>
                )}

                <div className="pt-2 sm:pt-3 flex flex-col sm:flex-row sm:flex-wrap sm:items-center gap-x-4 gap-y-1.5 text-xs sm:text-sm text-[#173B63]/75 dark:text-slate-300">
                  <span>Online & On-Campus Batches</span>
                  <span aria-hidden="true" className="hidden sm:inline text-[#69B7F7]">·</span>
                  <span>Portfolio-Driven Training</span>
                  <span aria-hidden="true" className="hidden sm:inline text-[#69B7F7]">·</span>
                  <span>Dedicated Mentor Feedback</span>
                </div>
              </motion.div>

              <motion.div
                initial={isPreview ? false : { opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.4, delay: 0.06, ease: [0.16, 1, 0.3, 1] }}
                className="lg:col-span-6 min-w-0"
              >
                <HeroDeviceShowcase
                  heroImageUrl={homepageContent.heroImageUrl}
                  heroTitle={homepageContent.heroTitle}
                  academyName={siteSettings.academyName}
                  logoUrl={siteSettings.logoUrl}
                  onExploreCourses={
                    !isPreview && controls.showCoursesSection ? () => navigate('/courses') : undefined
                  }
                  onApplyNow={
                    !isPreview && controls.showAdmissionForm ? () => navigate('/admission') : undefined
                  }
                />
              </motion.div>
            </div>
          </div>
        </section>
      );
    }

    if (section.key === 'highlights') {
      if (visibleHighlights.length === 0) return null;
      return (
        <section
          aria-label="Academy highlights"
          className="bg-white dark:bg-[#0B1320] border-b border-[#DCEBFA] dark:border-[#1E2E47]"
        >
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
            <div className={`grid grid-cols-1 sm:grid-cols-2 ${highlightsGridCols} gap-3`}>
              {visibleHighlights.map((item) => {
                const Icon = item.icon;
                return (
                  <Link
                    key={item.title}
                    to={item.to}
                    className="group flex items-center gap-3.5 p-4 rounded-2xl bg-[#F5F9FD] dark:bg-[#111C2E] border border-[#DCEBFA] dark:border-[#243652] hover:bg-[#EAF5FF] dark:hover:bg-[#17263D] hover:border-[#69B7F7] dark:hover:border-[#69B7F7] transition-all"
                  >
                    <div className="w-10 h-10 rounded-xl bg-white dark:bg-[#17263D] border border-[#DCEBFA] dark:border-[#2B4163] text-[#1677D2] dark:text-[#69B7F7] flex items-center justify-center shrink-0 group-hover:bg-[#1677D2] group-hover:text-white transition-colors">
                      <Icon className="w-5 h-5" />
                    </div>
                    <div className="min-w-0">
                      <p className="font-display font-bold text-sm text-[#173B63] dark:text-white truncate">
                        {item.title}
                      </p>
                      <p className="text-xs text-[#173B63]/70 dark:text-slate-400 truncate">
                        {item.subtitle}
                      </p>
                    </div>
                  </Link>
                );
              })}
            </div>
          </div>
        </section>
      );
    }

    if (section.key === 'courses') {
      if (!controls.showCoursesSection) return null;
      return (
        <section className="py-16 sm:py-20 bg-white dark:bg-[#0B1320]">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
              <div className="space-y-2 max-w-xl">
                <p className="text-sm font-semibold text-[#1677D2] dark:text-[#69B7F7]">
                  {homepageContent.coursesEyebrow}
                </p>
                <h2 className="font-display font-bold text-2xl sm:text-3xl text-[#173B63] dark:text-white">
                  {homepageContent.coursesTitle}
                </h2>
                <p className="text-sm sm:text-base text-[#173B63]/75 dark:text-slate-300">
                  {homepageContent.coursesSubtitle}
                </p>
              </div>
              <Link
                to="/courses"
                className="inline-flex items-center gap-2 text-sm font-semibold text-[#1677D2] dark:text-[#69B7F7] hover:text-[#173B63] dark:hover:text-white transition-colors whitespace-nowrap shrink-0"
              >
                View All Courses
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>

            {!isPreview && !publicLoaded ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6" aria-busy="true">
                {[1, 2, 3].map((slot) => (
                  <div
                    key={slot}
                    className="rounded-2xl border border-[#DCEBFA] dark:border-[#243652] bg-[#F5F9FD] dark:bg-[#111C2E] h-[380px] animate-pulse"
                  />
                ))}
              </div>
            ) : featuredCourses.length === 0 ? (
              <div className="rounded-2xl bg-[#F5F9FD] dark:bg-[#111C2E] border border-[#DCEBFA] dark:border-[#243652] p-8 text-center text-sm text-[#173B63]/75 dark:text-slate-300">
                Featured courses are currently being updated. Check the Courses page for upcoming programs.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {featuredCourses.map((course) => (
                  <CourseCard key={course.id} course={course} />
                ))}
              </div>
            )}
          </div>
        </section>
      );
    }

    if (section.key === 'stories') {
      if (!controls.showSuccessStoriesSection) return null;
      return (
        <section className="py-16 sm:py-20 bg-[#F5F9FD] dark:bg-[#0F1829] border-y border-[#DCEBFA] dark:border-[#1E2E47]">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
              <div className="space-y-2 max-w-xl">
                <p className="text-sm font-semibold text-[#1677D2] dark:text-[#69B7F7]">
                  {homepageContent.storiesEyebrow}
                </p>
                <h2 className="font-display font-bold text-2xl sm:text-3xl text-[#173B63] dark:text-white">
                  {homepageContent.storiesTitle}
                </h2>
                <p className="text-sm sm:text-base text-[#173B63]/75 dark:text-slate-300">
                  {homepageContent.storiesSubtitle}
                </p>
              </div>
              <Link
                to="/success-stories"
                className="inline-flex items-center gap-2 text-sm font-semibold text-[#1677D2] dark:text-[#69B7F7] hover:text-[#173B63] dark:hover:text-white transition-colors whitespace-nowrap shrink-0"
              >
                Read All Stories
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>

            {!isPreview && !publicLoaded ? (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6" aria-busy="true">
                {[1, 2, 3].map((slot) => (
                  <div
                    key={slot}
                    className="rounded-2xl border border-[#DCEBFA] dark:border-[#243652] bg-white dark:bg-[#111C2E] h-56 animate-pulse"
                  />
                ))}
              </div>
            ) : featuredStories.length === 0 ? (
              <div className="rounded-2xl bg-white dark:bg-[#111C2E] border border-[#DCEBFA] dark:border-[#243652] p-8 text-center text-sm text-[#173B63]/75 dark:text-slate-300">
                Student success stories are being updated.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {featuredStories.map((story) => (
                  <article
                    key={story.id}
                    className="bg-white dark:bg-[#111C2E] rounded-2xl border border-[#DCEBFA] dark:border-[#243652] p-6 flex flex-col justify-between gap-5 hover:border-[#69B7F7] dark:hover:border-[#69B7F7] transition-colors"
                  >
                    <div className="space-y-4">
                      <div className="flex items-center gap-3.5">
                        <StudentAvatar
                          initials={story.initials}
                          tone={story.avatarTone}
                          photoUrl={story.photoUrl}
                          name={story.studentName}
                        />
                        <div className="min-w-0">
                          <h3 className="font-display font-bold text-lg text-[#173B63] dark:text-white truncate">
                            {story.studentName}
                          </h3>
                          <p className="text-xs font-medium text-[#1677D2] dark:text-[#69B7F7] truncate">
                            {story.courseCompleted} · {story.cohort}
                          </p>
                        </div>
                      </div>

                      <p className="text-sm font-semibold text-[#173B63] dark:text-slate-100 flex items-start gap-2">
                        <Award className="w-4 h-4 text-[#1677D2] dark:text-[#69B7F7] shrink-0 mt-0.5" />
                        <span>{story.achievement}</span>
                      </p>

                      <p className="text-sm text-[#173B63]/75 dark:text-slate-300 leading-relaxed">
                        “{story.shortTestimonial}”
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => setSelectedStory(story)}
                      className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#1677D2] dark:text-[#69B7F7] hover:text-[#173B63] dark:hover:text-white transition-colors w-fit"
                    >
                      Read Full Story
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </article>
                ))}
              </div>
            )}
          </div>
        </section>
      );
    }

    if (section.key === 'projects') {
      if (!controls.showStudentProjectsSection) return null;
      return (
        <section className="py-16 sm:py-20 bg-white dark:bg-[#0B1320]">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
              <div className="space-y-2 max-w-xl">
                <p className="text-sm font-semibold text-[#1677D2] dark:text-[#69B7F7]">
                  {homepageContent.projectsEyebrow}
                </p>
                <h2 className="font-display font-bold text-2xl sm:text-3xl text-[#173B63] dark:text-white">
                  {homepageContent.projectsTitle}
                </h2>
                <p className="text-sm sm:text-base text-[#173B63]/75 dark:text-slate-300">
                  {homepageContent.projectsSubtitle}
                </p>
              </div>
              <Link
                to="/projects"
                className="inline-flex items-center gap-2 text-sm font-semibold text-[#1677D2] dark:text-[#69B7F7] hover:text-[#173B63] dark:hover:text-white transition-colors whitespace-nowrap shrink-0"
              >
                Explore Full Portfolio
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>

            {!isPreview && !publicLoaded ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6" aria-busy="true">
                {[1, 2, 3].map((slot) => (
                  <div
                    key={slot}
                    className="rounded-2xl border border-[#DCEBFA] dark:border-[#243652] bg-[#F5F9FD] dark:bg-[#111C2E] h-80 animate-pulse"
                  />
                ))}
              </div>
            ) : featuredProjects.length === 0 ? (
              <div className="rounded-2xl bg-[#F5F9FD] dark:bg-[#111C2E] border border-[#DCEBFA] dark:border-[#243652] p-8 text-center text-sm text-[#173B63]/75 dark:text-slate-300">
                Student portfolio projects are being updated.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {featuredProjects.map((project) => (
                  <article
                    key={project.id}
                    className="bg-white dark:bg-[#111C2E] rounded-2xl border border-[#DCEBFA] dark:border-[#243652] overflow-hidden flex flex-col justify-between hover:border-[#69B7F7] dark:hover:border-[#69B7F7] transition-all"
                  >
                    <div>
                      <ProjectPreviewVisual
                        scheme={project.visualScheme}
                        title={project.title}
                        screenshotUrl={project.screenshotUrl}
                        compact
                      />
                      <div className="p-6 space-y-2.5">
                        <div className="flex items-center gap-2 text-xs text-[#1677D2] dark:text-[#69B7F7] font-medium">
                          <span>{project.category}</span>
                          <span aria-hidden="true">·</span>
                          <span className="text-[#173B63]/70 dark:text-slate-400">
                            By {project.studentAuthor}
                          </span>
                        </div>
                        <h3 className="font-display font-bold text-lg text-[#173B63] dark:text-white">
                          {project.title}
                        </h3>
                        <p className="text-sm text-[#173B63]/75 dark:text-slate-300 line-clamp-2 leading-relaxed">
                          {project.description}
                        </p>
                        <p className="text-xs font-mono text-[#173B63]/65 dark:text-slate-400 pt-1">
                          {project.technologies.join(' · ')}
                        </p>
                      </div>
                    </div>
                    <div className="px-6 pb-6">
                      <button
                        type="button"
                        onClick={() => setSelectedProject(project)}
                        className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#EAF5FF] dark:bg-[#17263D] text-[#173B63] dark:text-slate-100 text-sm font-semibold hover:bg-[#1677D2] hover:text-white dark:hover:bg-[#1677D2] transition-colors"
                      >
                        Live Preview
                        <ArrowRight className="w-4 h-4" />
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </div>
        </section>
      );
    }

    if (section.key === 'reviews') {
      if (!controls.showReviewsSection) return null;
      return (
        <section className="py-16 sm:py-20 bg-[#EAF5FF]/60 dark:bg-[#0F1829] border-t border-[#DCEBFA] dark:border-[#1E2E47]">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
              <div className="space-y-2 max-w-xl">
                <p className="text-sm font-semibold text-[#1677D2] dark:text-[#69B7F7]">
                  {homepageContent.reviewsEyebrow}
                </p>
                <h2 className="font-display font-bold text-2xl sm:text-3xl text-[#173B63] dark:text-white">
                  {homepageContent.reviewsTitle}
                </h2>
              </div>
              <Link
                to="/reviews"
                className="inline-flex items-center gap-2 text-sm font-semibold text-[#1677D2] dark:text-[#69B7F7] hover:text-[#173B63] dark:hover:text-white transition-colors whitespace-nowrap shrink-0"
              >
                Read & Submit Reviews
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>

            {!isPreview && !publicLoaded ? (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6" aria-busy="true">
                {[1, 2, 3].map((slot) => (
                  <div
                    key={slot}
                    className="rounded-2xl border border-[#DCEBFA] dark:border-[#243652] bg-white dark:bg-[#111C2E] h-48 animate-pulse"
                  />
                ))}
              </div>
            ) : featuredReviews.length === 0 ? (
              <div className="rounded-2xl bg-white dark:bg-[#111C2E] border border-[#DCEBFA] dark:border-[#243652] p-8 text-center text-sm text-[#173B63]/75 dark:text-slate-300">
                Student reviews are currently being updated.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {featuredReviews.map((review) => (
                  <article
                    key={review.id}
                    className="bg-white dark:bg-[#111C2E] rounded-2xl border border-[#DCEBFA] dark:border-[#243652] p-6 flex flex-col justify-between gap-4"
                  >
                    <div className="space-y-3">
                      <StarRating rating={review.rating} />
                      <p className="text-sm text-[#173B63]/80 dark:text-slate-300 leading-relaxed">
                        “{review.reviewText}”
                      </p>
                    </div>
                    <div className="pt-3 border-t border-[#F5F9FD] dark:border-[#1E2E47] flex items-center justify-between gap-3">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <StudentAvatar initials={review.initials} tone="sky" size="sm" />
                        <div className="min-w-0">
                          <p className="font-display font-semibold text-sm text-[#173B63] dark:text-white truncate">
                            {review.studentName}
                          </p>
                          <p className="text-xs text-[#173B63]/65 dark:text-slate-400 truncate">
                            {review.courseName}
                          </p>
                        </div>
                      </div>
                      <span className="text-xs text-[#173B63]/60 dark:text-slate-400 whitespace-nowrap">
                        {review.reviewDate}
                      </span>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </div>
        </section>
      );
    }

    if (section.key === 'cta') {
      if (!controls.showAdmissionForm && !controls.showContactSection) return null;
      return (
        <section className="py-16 bg-white dark:bg-[#0B1320]">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="rounded-3xl bg-gradient-to-r from-[#173B63] to-[#1677D2] p-8 sm:p-12 text-white flex flex-col lg:flex-row lg:items-center justify-between gap-8">
              <div className="space-y-3 max-w-2xl">
                <p className="text-sm font-semibold text-[#69B7F7]">{homepageContent.ctaEyebrow}</p>
                <h2 className="font-display font-bold text-2xl sm:text-3xl text-white">
                  {homepageContent.ctaTitle}
                </h2>
                <p className="text-sm sm:text-base text-[#EAF5FF]/85 leading-relaxed">
                  {homepageContent.ctaSubtitle}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-3 shrink-0">
                {controls.showAdmissionForm && (
                  <Link
                    to="/admission"
                    className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl bg-white text-[#173B63] font-semibold text-sm sm:text-base hover:bg-[#EAF5FF] transition-colors whitespace-nowrap"
                  >
                    Apply for Admission
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                )}
                {controls.showContactSection && (
                  <Link
                    to="/contact"
                    className="inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-xl border border-white/30 text-white font-semibold text-sm sm:text-base hover:bg-white/10 transition-colors whitespace-nowrap"
                  >
                    <MessageSquareHeart className="w-4 h-4" />
                    Contact Team
                  </Link>
                )}
              </div>
            </div>
          </div>
        </section>
      );
    }

    if (section.key === 'custom') {
      const tone = section.tone || 'soft';
      const bgClass =
        tone === 'navy'
          ? 'bg-gradient-to-r from-[#173B63] to-[#1677D2] text-white'
          : tone === 'white'
          ? 'bg-white dark:bg-[#0B1320] text-[#173B63] dark:text-white border-y border-[#DCEBFA] dark:border-[#1E2E47]'
          : 'bg-[#F5F9FD] dark:bg-[#0F1829] text-[#173B63] dark:text-white border-y border-[#DCEBFA] dark:border-[#1E2E47]';

      return (
        <section className={`py-14 sm:py-16 ${bgClass}`}>
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
              <div className={`${section.imageUrl ? 'lg:col-span-7' : 'lg:col-span-12'} space-y-4`}>
                {section.eyebrow && (
                  <p
                    className={`text-sm font-semibold ${
                      tone === 'navy' ? 'text-[#69B7F7]' : 'text-[#1677D2] dark:text-[#69B7F7]'
                    }`}
                  >
                    {section.eyebrow}
                  </p>
                )}
                {section.title && (
                  <h2 className="font-display font-bold text-2xl sm:text-3xl">{section.title}</h2>
                )}
                {section.body && (
                  <p
                    className={`text-sm sm:text-base leading-relaxed max-w-3xl ${
                      tone === 'navy'
                        ? 'text-[#EAF5FF]/90'
                        : 'text-[#173B63]/80 dark:text-slate-300'
                    }`}
                  >
                    {section.body}
                  </p>
                )}
                {section.ctaLabel && section.ctaLink && (
                  <div className="pt-2">
                    <SmartCtaLink
                      href={section.ctaLink}
                      className={`inline-flex items-center gap-2 px-5 py-3 rounded-xl font-semibold text-sm transition-colors ${
                        tone === 'navy'
                          ? 'bg-white text-[#173B63] hover:bg-[#EAF5FF]'
                          : 'bg-[#1677D2] text-white hover:bg-[#1362B0]'
                      }`}
                    >
                      {section.ctaLabel}
                      <ArrowRight className="w-4 h-4" />
                    </SmartCtaLink>
                  </div>
                )}
              </div>
              {section.imageUrl && (
                <div className="lg:col-span-5">
                  <CustomSectionImage
                    src={section.imageUrl}
                    alt={section.title || section.label}
                    tone={tone}
                  />
                </div>
              )}
            </div>
          </div>
        </section>
      );
    }

    return null;
  };

  return (
    <div className="bg-white dark:bg-[#0B1320] transition-colors">
      {/* Promotional / Announcement Banner */}
      {homepageContent.promoBanner?.enabled && homepageContent.promoBanner.text && (
        <div className="bg-[#173B63] dark:bg-[#0F1E36] text-white border-b border-[#244E7D] dark:border-[#243652]">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-2.5 flex flex-wrap items-center justify-between gap-3 text-xs sm:text-sm">
            <div className="flex items-center gap-2.5 min-w-0">
              <Megaphone className="w-4 h-4 text-[#69B7F7] shrink-0" />
              {homepageContent.promoBanner.eyebrow && (
                <span className="font-semibold text-[#69B7F7] shrink-0">
                  {homepageContent.promoBanner.eyebrow}:
                </span>
              )}
              <span className="text-[#EAF5FF]/90 leading-snug line-clamp-2 sm:line-clamp-1">
                {homepageContent.promoBanner.text}
              </span>
            </div>
            {homepageContent.promoBanner.ctaLabel && homepageContent.promoBanner.ctaLink && (
              <SmartCtaLink
                href={homepageContent.promoBanner.ctaLink}
                className="inline-flex items-center gap-1.5 font-semibold text-[#69B7F7] hover:text-white whitespace-nowrap shrink-0"
              >
                {homepageContent.promoBanner.ctaLabel}
                <ArrowRight className="w-3.5 h-3.5" />
              </SmartCtaLink>
            )}
          </div>
        </div>
      )}

      {/* Dynamically Ordered & Toggled Homepage Sections */}
      {orderedSections.map((section) => (
        <Fragment key={section.id}>{renderSection(section)}</Fragment>
      ))}

      {/* Quick Story Modal from Home */}
      {selectedStory && (
        <div
          className="fixed inset-0 z-50 bg-[#173B63]/50 dark:bg-black/70 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="home-story-title"
          onClick={() => setSelectedStory(null)}
        >
          <div
            className="bg-white dark:bg-[#111C2E] rounded-2xl border border-[#DCEBFA] dark:border-[#243652] max-w-xl w-full p-6 sm:p-8 shadow-xl space-y-5 max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-center gap-3.5">
                <StudentAvatar
                  initials={selectedStory.initials}
                  tone={selectedStory.avatarTone}
                  size="lg"
                  photoUrl={selectedStory.photoUrl}
                  name={selectedStory.studentName}
                />
                <div>
                  <h3 id="home-story-title" className="font-display font-bold text-xl text-[#173B63] dark:text-white">
                    {selectedStory.studentName}
                  </h3>
                  <p className="text-sm text-[#1677D2] dark:text-[#69B7F7] font-medium">
                    {selectedStory.currentRole}
                  </p>
                  <p className="text-xs text-[#173B63]/65 dark:text-slate-400">
                    {selectedStory.courseCompleted} · {selectedStory.cohort}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedStory(null)}
                className="px-3 py-1.5 rounded-lg bg-[#F5F9FD] dark:bg-[#17263D] text-xs font-semibold text-[#173B63] dark:text-slate-200 hover:bg-[#EAF5FF] dark:hover:bg-[#1E3352]"
              >
                Close
              </button>
            </div>
            <p className="text-sm text-[#173B63]/85 dark:text-slate-300 leading-relaxed">
              {selectedStory.fullStory}
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
              <div className="rounded-xl bg-[#F5F9FD] dark:bg-[#0E1829] border border-[#DCEBFA] dark:border-[#243652] p-4">
                <p className="text-xs font-semibold text-[#173B63]/65 dark:text-slate-400 mb-1">
                  Starting Point
                </p>
                <p className="text-sm text-[#173B63] dark:text-slate-200">
                  {selectedStory.beforeAfter.before}
                </p>
              </div>
              <div className="rounded-xl bg-[#EAF5FF] dark:bg-[#172C49] border border-[#CFE3F8] dark:border-[#2B4163] p-4">
                <p className="text-xs font-semibold text-[#1677D2] dark:text-[#69B7F7] mb-1">
                  After PMS Academy
                </p>
                <p className="text-sm text-[#173B63] dark:text-slate-100 font-medium">
                  {selectedStory.beforeAfter.outcome}
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Quick Project Modal from Home */}
      {selectedProject && (
        <div
          className="fixed inset-0 z-50 bg-[#173B63]/50 dark:bg-black/70 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="home-project-title"
          onClick={() => setSelectedProject(null)}
        >
          <div
            className="bg-white dark:bg-[#111C2E] rounded-2xl border border-[#DCEBFA] dark:border-[#243652] max-w-2xl w-full overflow-hidden shadow-xl max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <ProjectPreviewVisual
              scheme={selectedProject.visualScheme}
              title={selectedProject.title}
              screenshotUrl={selectedProject.screenshotUrl}
            />
            <div className="p-6 space-y-4">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-xs font-semibold text-[#1677D2] dark:text-[#69B7F7]">
                    {selectedProject.category} · Built by {selectedProject.studentAuthor}
                  </p>
                  <h3 id="home-project-title" className="font-display font-bold text-xl text-[#173B63] dark:text-white mt-1">
                    {selectedProject.title}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedProject(null)}
                  className="px-3 py-1.5 rounded-lg bg-[#F5F9FD] dark:bg-[#17263D] text-xs font-semibold text-[#173B63] dark:text-slate-200 hover:bg-[#EAF5FF] dark:hover:bg-[#1E3352]"
                >
                  Close
                </button>
              </div>
              <p className="text-sm text-[#173B63]/80 dark:text-slate-300 leading-relaxed">
                {selectedProject.description}
              </p>
              <div className="flex items-center justify-between pt-2">
                <span className="text-xs font-mono text-[#173B63]/70 dark:text-slate-400">
                  {selectedProject.technologies.join(' · ')}
                </span>
                <Link
                  to="/projects"
                  className="text-sm font-semibold text-[#1677D2] dark:text-[#69B7F7] hover:underline whitespace-nowrap"
                >
                  See All Projects
                </Link>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
