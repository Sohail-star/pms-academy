import {
  ArrowRight,
  Award,
  BookOpen,
  Code2,
  HeadphonesIcon,
  MessageSquareHeart,
  Star,
  Trophy,
} from 'lucide-react';
import { motion } from 'motion/react';
import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { HeroDeviceShowcase, ProjectPreviewVisual, StudentAvatar } from '../components/AcademyVisuals';
import { CourseCard } from '../components/CourseCard';
import { StarRating } from '../components/PageHeader';
import { useAcademy } from '../context/AcademyContext';
import { StudentProject, SuccessStory } from '../types/academy';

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

export function HomePage() {
  const navigate = useNavigate();
  const { courses, stories, projects, reviews, siteSettings } = useAcademy();

  const [selectedStory, setSelectedStory] = useState<SuccessStory | null>(null);
  const [selectedProject, setSelectedProject] = useState<StudentProject | null>(null);

  const featuredCourses = courses.filter((c) => c.published).slice(0, 3);
  const featuredStories = stories.filter((s) => s.published).slice(0, 3);
  const featuredProjects = projects.filter((p) => p.published).slice(0, 3);
  const featuredReviews = reviews.filter((r) => r.published).slice(0, 3);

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

  return (
    <div className="bg-white">
      {/* Hero Section */}
      <section className="relative overflow-hidden bg-gradient-to-br from-[#EAF5FF] via-[#F5F9FD] to-white border-b border-[#DCEBFA]">
        {/* Subtle decorative background shapes */}
        <div
          className="pointer-events-none absolute -top-24 right-0 w-[460px] h-[460px] rounded-full bg-[#69B7F7]/15 blur-3xl"
          aria-hidden="true"
        />
        <div
          className="pointer-events-none absolute -bottom-24 -left-16 w-[360px] h-[360px] rounded-full bg-[#1677D2]/10 blur-3xl"
          aria-hidden="true"
        />

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-20 lg:py-24">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            {/* Hero Copy */}
            <motion.div
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
              className="lg:col-span-6 space-y-6"
            >
              <p className="text-sm font-semibold text-[#1677D2]">
                {siteSettings.academyName} · Practical Technology & Design Education
              </p>

              <h1 className="font-display font-extrabold text-[clamp(2.25rem,4vw,3.75rem)] leading-[1.1] tracking-tight text-[#173B63] max-w-xl">
                Learn Today, Lead Tomorrow
              </h1>

              <p className="text-base sm:text-lg text-[#173B63]/80 leading-relaxed max-w-xl">
                Build new skills, achieve your goals, and move towards a successful career with PMS Academy.
              </p>

              <div className="flex flex-wrap items-center gap-3.5 pt-2">
                <Link
                  to="/courses"
                  className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl bg-[#1677D2] text-white font-semibold text-sm sm:text-base hover:bg-[#1362B0] transition-colors shadow-sm whitespace-nowrap"
                >
                  Explore Courses
                  <ArrowRight className="w-4 h-4" />
                </Link>
                <Link
                  to="/admission"
                  className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl bg-white text-[#173B63] border border-[#CFE3F8] font-semibold text-sm sm:text-base hover:bg-[#EAF5FF] transition-colors whitespace-nowrap"
                >
                  Apply for Admission
                </Link>
              </div>

              <div className="pt-3 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs sm:text-sm text-[#173B63]/75">
                <span>Online & On-Campus Batches</span>
                <span aria-hidden="true" className="text-[#69B7F7]">·</span>
                <span>Portfolio-Driven Training</span>
                <span aria-hidden="true" className="text-[#69B7F7]">·</span>
                <span>Dedicated Mentor Feedback</span>
              </div>
            </motion.div>

            {/* Hero Visual Showcase */}
            <motion.div
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, delay: 0.08, ease: [0.16, 1, 0.3, 1] }}
              className="lg:col-span-6"
            >
              <HeroDeviceShowcase
                onExploreCourses={() => navigate('/courses')}
                onApplyNow={() => navigate('/admission')}
              />
            </motion.div>
          </div>
        </div>
      </section>

      {/* Highlights Strip */}
      <section aria-label="Academy highlights" className="bg-white border-b border-[#DCEBFA]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
            {HIGHLIGHTS.map((item) => {
              const Icon = item.icon;
              return (
                <Link
                  key={item.title}
                  to={item.to}
                  className="group flex items-center gap-3.5 p-4 rounded-2xl bg-[#F5F9FD] border border-[#DCEBFA] hover:bg-[#EAF5FF] hover:border-[#69B7F7] transition-all"
                >
                  <div className="w-10 h-10 rounded-xl bg-white border border-[#DCEBFA] text-[#1677D2] flex items-center justify-center shrink-0 group-hover:bg-[#1677D2] group-hover:text-white transition-colors">
                    <Icon className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <p className="font-display font-bold text-sm text-[#173B63] truncate">
                      {item.title}
                    </p>
                    <p className="text-xs text-[#173B63]/70 truncate">{item.subtitle}</p>
                  </div>
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      {/* Featured Courses */}
      <section className="py-16 sm:py-20 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
            <div className="space-y-2 max-w-xl">
              <p className="text-sm font-semibold text-[#1677D2]">Career-Focused Programs</p>
              <h2 className="font-display font-bold text-2xl sm:text-3xl text-[#173B63]">
                Explore Our Featured Courses
              </h2>
              <p className="text-sm sm:text-base text-[#173B63]/75">
                Hands-on curricula structured around real industry workflows, weekly assessments, and portfolio delivery.
              </p>
            </div>
            <Link
              to="/courses"
              className="inline-flex items-center gap-2 text-sm font-semibold text-[#1677D2] hover:text-[#173B63] transition-colors whitespace-nowrap shrink-0"
            >
              View All Courses
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          {featuredCourses.length === 0 ? (
            <div className="rounded-2xl bg-[#F5F9FD] border border-[#DCEBFA] p-8 text-center text-sm text-[#173B63]/75">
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

      {/* Success Stories Section */}
      <section className="py-16 sm:py-20 bg-[#F5F9FD] border-y border-[#DCEBFA]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
            <div className="space-y-2 max-w-xl">
              <p className="text-sm font-semibold text-[#1677D2]">Alumni Outcomes</p>
              <h2 className="font-display font-bold text-2xl sm:text-3xl text-[#173B63]">
                Student Success Stories
              </h2>
              <p className="text-sm sm:text-base text-[#173B63]/75">
                See how learners transformed guided classroom practice into developer roles, design studios, and launched brands.
              </p>
            </div>
            <Link
              to="/success-stories"
              className="inline-flex items-center gap-2 text-sm font-semibold text-[#1677D2] hover:text-[#173B63] transition-colors whitespace-nowrap shrink-0"
            >
              Read All Stories
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          {featuredStories.length === 0 ? (
            <div className="rounded-2xl bg-white border border-[#DCEBFA] p-8 text-center text-sm text-[#173B63]/75">
              Student success stories are being updated.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {featuredStories.map((story) => (
                <article
                  key={story.id}
                  className="bg-white rounded-2xl border border-[#DCEBFA] p-6 flex flex-col justify-between gap-5 hover:border-[#69B7F7] transition-colors"
                >
                  <div className="space-y-4">
                    <div className="flex items-center gap-3.5">
                      <StudentAvatar initials={story.initials} tone={story.avatarTone} />
                      <div className="min-w-0">
                        <h3 className="font-display font-bold text-lg text-[#173B63] truncate">
                          {story.studentName}
                        </h3>
                        <p className="text-xs font-medium text-[#1677D2] truncate">
                          {story.courseCompleted} · {story.cohort}
                        </p>
                      </div>
                    </div>

                    <p className="text-sm font-semibold text-[#173B63] flex items-start gap-2">
                      <Award className="w-4 h-4 text-[#1677D2] shrink-0 mt-0.5" />
                      <span>{story.achievement}</span>
                    </p>

                    <p className="text-sm text-[#173B63]/75 leading-relaxed">
                      “{story.shortTestimonial}”
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => setSelectedStory(story)}
                    className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#1677D2] hover:text-[#173B63] transition-colors w-fit"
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

      {/* Student Projects Portfolio Preview */}
      <section className="py-16 sm:py-20 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
            <div className="space-y-2 max-w-xl">
              <p className="text-sm font-semibold text-[#1677D2]">Built by Our Learners</p>
              <h2 className="font-display font-bold text-2xl sm:text-3xl text-[#173B63]">
                Real Student Projects Portfolio
              </h2>
              <p className="text-sm sm:text-base text-[#173B63]/75">
                Every graduate completes deployable websites, e-commerce stores, and responsive web applications.
              </p>
            </div>
            <Link
              to="/projects"
              className="inline-flex items-center gap-2 text-sm font-semibold text-[#1677D2] hover:text-[#173B63] transition-colors whitespace-nowrap shrink-0"
            >
              Explore Full Portfolio
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          {featuredProjects.length === 0 ? (
            <div className="rounded-2xl bg-[#F5F9FD] border border-[#DCEBFA] p-8 text-center text-sm text-[#173B63]/75">
              Student portfolio projects are being updated.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {featuredProjects.map((project) => (
                <article
                  key={project.id}
                  className="bg-white rounded-2xl border border-[#DCEBFA] overflow-hidden flex flex-col justify-between hover:border-[#69B7F7] transition-all"
                >
                  <div>
                    <ProjectPreviewVisual scheme={project.visualScheme} title={project.title} compact />
                    <div className="p-6 space-y-2.5">
                      <div className="flex items-center gap-2 text-xs text-[#1677D2] font-medium">
                        <span>{project.category}</span>
                        <span aria-hidden="true">·</span>
                        <span className="text-[#173B63]/70">By {project.studentAuthor}</span>
                      </div>
                      <h3 className="font-display font-bold text-lg text-[#173B63]">
                        {project.title}
                      </h3>
                      <p className="text-sm text-[#173B63]/75 line-clamp-2 leading-relaxed">
                        {project.description}
                      </p>
                      <p className="text-xs font-mono text-[#173B63]/65 pt-1">
                        {project.technologies.join(' · ')}
                      </p>
                    </div>
                  </div>
                  <div className="px-6 pb-6">
                    <button
                      type="button"
                      onClick={() => setSelectedProject(project)}
                      className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#EAF5FF] text-[#173B63] text-sm font-semibold hover:bg-[#1677D2] hover:text-white transition-colors"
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

      {/* Student Reviews Preview */}
      <section className="py-16 sm:py-20 bg-[#EAF5FF]/60 border-t border-[#DCEBFA]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
            <div className="space-y-2 max-w-xl">
              <p className="text-sm font-semibold text-[#1677D2]">Learner Feedback</p>
              <h2 className="font-display font-bold text-2xl sm:text-3xl text-[#173B63]">
                What Our Students Say
              </h2>
            </div>
            <Link
              to="/reviews"
              className="inline-flex items-center gap-2 text-sm font-semibold text-[#1677D2] hover:text-[#173B63] transition-colors whitespace-nowrap shrink-0"
            >
              Read & Submit Reviews
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          {featuredReviews.length === 0 ? (
            <div className="rounded-2xl bg-white border border-[#DCEBFA] p-8 text-center text-sm text-[#173B63]/75">
              Student reviews are currently being updated.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {featuredReviews.map((review) => (
                <article
                  key={review.id}
                  className="bg-white rounded-2xl border border-[#DCEBFA] p-6 flex flex-col justify-between gap-4"
                >
                  <div className="space-y-3">
                    <StarRating rating={review.rating} />
                    <p className="text-sm text-[#173B63]/80 leading-relaxed">
                      “{review.reviewText}”
                    </p>
                  </div>
                  <div className="pt-3 border-t border-[#F5F9FD] flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <StudentAvatar initials={review.initials} tone="sky" size="sm" />
                      <div className="min-w-0">
                        <p className="font-display font-semibold text-sm text-[#173B63] truncate">
                          {review.studentName}
                        </p>
                        <p className="text-xs text-[#173B63]/65 truncate">{review.courseName}</p>
                      </div>
                    </div>
                    <span className="text-xs text-[#173B63]/60 whitespace-nowrap">
                      {review.reviewDate}
                    </span>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Admission CTA Banner */}
      <section className="py-16 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="rounded-3xl bg-gradient-to-r from-[#173B63] to-[#1677D2] p-8 sm:p-12 text-white flex flex-col lg:flex-row lg:items-center justify-between gap-8">
            <div className="space-y-3 max-w-2xl">
              <p className="text-sm font-semibold text-[#69B7F7]">Admissions Open · New Batches</p>
              <h2 className="font-display font-bold text-2xl sm:text-3xl text-white">
                Ready to Start Your Learning Journey at PMS Academy?
              </h2>
              <p className="text-sm sm:text-base text-[#EAF5FF]/85 leading-relaxed">
                Complete our simple multi-step admission form online to reserve your seat or speak directly with our admissions counselor.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <Link
                to="/admission"
                className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl bg-white text-[#173B63] font-semibold text-sm sm:text-base hover:bg-[#EAF5FF] transition-colors whitespace-nowrap"
              >
                Apply for Admission
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                to="/contact"
                className="inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-xl border border-white/30 text-white font-semibold text-sm sm:text-base hover:bg-white/10 transition-colors whitespace-nowrap"
              >
                <MessageSquareHeart className="w-4 h-4" />
                Contact Team
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Quick Story Modal from Home */}
      {selectedStory && (
        <div
          className="fixed inset-0 z-50 bg-[#173B63]/50 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="home-story-title"
          onClick={() => setSelectedStory(null)}
        >
          <div
            className="bg-white rounded-2xl border border-[#DCEBFA] max-w-xl w-full p-6 sm:p-8 shadow-xl space-y-5 max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-center gap-3.5">
                <StudentAvatar initials={selectedStory.initials} tone={selectedStory.avatarTone} size="lg" />
                <div>
                  <h3 id="home-story-title" className="font-display font-bold text-xl text-[#173B63]">
                    {selectedStory.studentName}
                  </h3>
                  <p className="text-sm text-[#1677D2] font-medium">{selectedStory.currentRole}</p>
                  <p className="text-xs text-[#173B63]/65">
                    {selectedStory.courseCompleted} · {selectedStory.cohort}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedStory(null)}
                className="px-3 py-1.5 rounded-lg bg-[#F5F9FD] text-xs font-semibold text-[#173B63] hover:bg-[#EAF5FF]"
              >
                Close
              </button>
            </div>
            <p className="text-sm text-[#173B63]/85 leading-relaxed">{selectedStory.fullStory}</p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
              <div className="rounded-xl bg-[#F5F9FD] border border-[#DCEBFA] p-4">
                <p className="text-xs font-semibold text-[#173B63]/65 mb-1">Starting Point</p>
                <p className="text-sm text-[#173B63]">{selectedStory.beforeAfter.before}</p>
              </div>
              <div className="rounded-xl bg-[#EAF5FF] border border-[#CFE3F8] p-4">
                <p className="text-xs font-semibold text-[#1677D2] mb-1">After PMS Academy</p>
                <p className="text-sm text-[#173B63] font-medium">{selectedStory.beforeAfter.outcome}</p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Quick Project Modal from Home */}
      {selectedProject && (
        <div
          className="fixed inset-0 z-50 bg-[#173B63]/50 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="home-project-title"
          onClick={() => setSelectedProject(null)}
        >
          <div
            className="bg-white rounded-2xl border border-[#DCEBFA] max-w-2xl w-full overflow-hidden shadow-xl max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <ProjectPreviewVisual scheme={selectedProject.visualScheme} title={selectedProject.title} />
            <div className="p-6 space-y-4">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-xs font-semibold text-[#1677D2]">
                    {selectedProject.category} · Built by {selectedProject.studentAuthor}
                  </p>
                  <h3 id="home-project-title" className="font-display font-bold text-xl text-[#173B63] mt-1">
                    {selectedProject.title}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedProject(null)}
                  className="px-3 py-1.5 rounded-lg bg-[#F5F9FD] text-xs font-semibold text-[#173B63] hover:bg-[#EAF5FF]"
                >
                  Close
                </button>
              </div>
              <p className="text-sm text-[#173B63]/80 leading-relaxed">{selectedProject.description}</p>
              <div className="flex items-center justify-between pt-2">
                <span className="text-xs font-mono text-[#173B63]/70">
                  {selectedProject.technologies.join(' · ')}
                </span>
                <Link
                  to="/projects"
                  className="text-sm font-semibold text-[#1677D2] hover:underline whitespace-nowrap"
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
