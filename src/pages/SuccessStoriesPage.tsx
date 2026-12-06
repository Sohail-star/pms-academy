import { ArrowRight, Award, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { StudentAvatar } from '../components/AcademyVisuals';
import { PageHeader } from '../components/PageHeader';
import { useAcademy } from '../context/AcademyContext';
import { SuccessStory } from '../types/academy';

export function SuccessStoriesPage() {
  const { stories, siteSettings, publicLoaded } = useAcademy();
  const { controls } = siteSettings;
  const [activeStory, setActiveStory] = useState<SuccessStory | null>(null);

  const publishedStories = stories.filter((s) => s.published);

  useEffect(() => {
    if (!activeStory) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setActiveStory(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeStory]);

  if (!controls.showSuccessStoriesSection) {
    return (
      <div className="bg-white dark:bg-[#0B1320] min-h-[75vh] transition-colors">
        <PageHeader
          eyebrow="Alumni Outcomes"
          title="Student Success Stories"
          description="Verified career milestones and graduate outcomes from PMS Academy."
        />
        <section className="max-w-2xl mx-auto px-4 sm:px-6 py-16">
          <div className="rounded-3xl bg-[#F5F9FD] dark:bg-[#111C2E] border border-[#DCEBFA] dark:border-[#243652] p-8 sm:p-10 text-center space-y-4">
            <h2 className="font-display font-bold text-2xl text-[#173B63] dark:text-white">
              Success Stories Section Is Currently Hidden
            </h2>
            <p className="text-sm text-[#173B63]/75 dark:text-slate-300 leading-relaxed">
              The administrator has temporarily turned off the public Success Stories section in Website Controls.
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
        eyebrow="Alumni Outcomes"
        title="Student Success Stories"
        description="Meet PMS Academy graduates who applied practical project training to launch technical careers, freelancing practices, and digital businesses."
        actions={
          controls.showAdmissionForm ? (
            <Link
              to="/admission"
              className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-[#1677D2] text-white text-sm font-semibold hover:bg-[#1362B0] transition-colors whitespace-nowrap"
            >
              Start Your Story
              <ArrowRight className="w-4 h-4" />
            </Link>
          ) : undefined
        }
      />

      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        {!publicLoaded ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6" aria-busy="true">
            {[1, 2].map((slot) => (
              <div
                key={slot}
                className="rounded-2xl border border-[#DCEBFA] dark:border-[#243652] bg-[#F5F9FD] dark:bg-[#111C2E] h-64 animate-pulse"
              />
            ))}
          </div>
        ) : publishedStories.length === 0 ? (
          <div className="rounded-2xl border border-[#DCEBFA] dark:border-[#243652] bg-[#F5F9FD] dark:bg-[#111C2E] p-12 text-center max-w-md mx-auto">
            <p className="font-display font-bold text-lg text-[#173B63] dark:text-white">No stories published yet</p>
            <p className="text-sm text-[#173B63]/75 dark:text-slate-300 mt-1">
              Published student success stories will appear here.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {publishedStories.map((story) => (
              <article
                key={story.id}
                className="rounded-2xl bg-white dark:bg-[#111C2E] border border-[#DCEBFA] dark:border-[#243652] p-6 sm:p-7 flex flex-col justify-between gap-6 hover:border-[#69B7F7] dark:hover:border-[#69B7F7] hover:shadow-[0_14px_30px_-14px_rgba(22,119,210,0.18)] transition-all"
              >
                <div className="space-y-4">
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex items-center gap-4">
                      <StudentAvatar
                        initials={story.initials}
                        tone={story.avatarTone}
                        size="lg"
                        photoUrl={story.photoUrl}
                        name={story.studentName}
                      />
                      <div>
                        <h2 className="font-display font-bold text-xl text-[#173B63] dark:text-white">
                          {story.studentName}
                        </h2>
                        <p className="text-sm font-medium text-[#1677D2] dark:text-[#69B7F7]">
                          {story.currentRole}
                        </p>
                        <p className="text-xs text-[#173B63]/65 dark:text-slate-400 mt-0.5">
                          {story.courseCompleted} · {story.cohort}
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="rounded-xl bg-[#EAF5FF] dark:bg-[#172C49] border border-[#CFE3F8] dark:border-[#2B4163] p-3.5 flex items-start gap-2.5">
                    <Award className="w-4 h-4 text-[#1677D2] dark:text-[#69B7F7] shrink-0 mt-0.5" />
                    <p className="text-sm font-semibold text-[#173B63] dark:text-slate-100">{story.achievement}</p>
                  </div>

                  <p className="text-sm text-[#173B63]/80 dark:text-slate-300 leading-relaxed">
                    “{story.shortTestimonial}”
                  </p>
                </div>

                <div className="pt-4 border-t border-[#F5F9FD] dark:border-[#1E2E47] flex items-center justify-between gap-4">
                  <span className="text-xs text-[#173B63]/60 dark:text-slate-400">Verified Graduate Case Study</span>
                  <button
                    type="button"
                    onClick={() => setActiveStory(story)}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#F5F9FD] dark:bg-[#17263D] text-[#173B63] dark:text-slate-100 text-sm font-semibold hover:bg-[#1677D2] hover:text-white dark:hover:bg-[#1677D2] transition-colors whitespace-nowrap"
                  >
                    View Full Journey
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      {/* Detailed Story Modal */}
      {activeStory && (
        <div
          className="fixed inset-0 z-50 bg-[#173B63]/50 dark:bg-black/70 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="story-modal-heading"
          onClick={() => setActiveStory(null)}
        >
          <div
            className="bg-white dark:bg-[#111C2E] rounded-2xl border border-[#DCEBFA] dark:border-[#243652] max-w-2xl w-full p-6 sm:p-8 shadow-xl space-y-6 max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-center gap-4">
                <StudentAvatar
                  initials={activeStory.initials}
                  tone={activeStory.avatarTone}
                  size="lg"
                  photoUrl={activeStory.photoUrl}
                  name={activeStory.studentName}
                />
                <div>
                  <h2 id="story-modal-heading" className="font-display font-bold text-2xl text-[#173B63] dark:text-white">
                    {activeStory.studentName}
                  </h2>
                  <p className="text-sm font-semibold text-[#1677D2] dark:text-[#69B7F7]">{activeStory.currentRole}</p>
                  <p className="text-xs text-[#173B63]/70 dark:text-slate-400 mt-0.5">
                    {activeStory.courseCompleted} · {activeStory.cohort}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setActiveStory(null)}
                aria-label="Close story modal"
                className="w-9 h-9 rounded-xl bg-[#F5F9FD] dark:bg-[#17263D] text-[#173B63] dark:text-slate-200 hover:bg-[#EAF5FF] dark:hover:bg-[#1E3352] flex items-center justify-center"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="rounded-xl bg-[#EAF5FF] dark:bg-[#172C49] border border-[#CFE3F8] dark:border-[#2B4163] p-4">
              <p className="text-xs font-semibold text-[#1677D2] dark:text-[#69B7F7]">Key Milestone</p>
              <p className="text-sm font-semibold text-[#173B63] dark:text-slate-100 mt-1">{activeStory.achievement}</p>
            </div>

            <div className="space-y-2">
              <h3 className="font-display font-bold text-base text-[#173B63] dark:text-white">Learning Journey</h3>
              <p className="text-sm text-[#173B63]/85 dark:text-slate-300 leading-relaxed">{activeStory.fullStory}</p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="rounded-xl bg-[#F5F9FD] dark:bg-[#0E1829] border border-[#DCEBFA] dark:border-[#243652] p-4">
                <p className="text-xs font-semibold text-[#173B63]/65 dark:text-slate-400">Before Joining</p>
                <p className="text-sm text-[#173B63] dark:text-slate-200 mt-1">{activeStory.beforeAfter.before}</p>
              </div>
              <div className="rounded-xl bg-[#F5F9FD] dark:bg-[#172C49] border border-[#69B7F7]/50 dark:border-[#2B4163] p-4">
                <p className="text-xs font-semibold text-[#1677D2] dark:text-[#69B7F7]">Career Outcome</p>
                <p className="text-sm font-medium text-[#173B63] dark:text-slate-100 mt-1">
                  {activeStory.beforeAfter.outcome}
                </p>
              </div>
            </div>

            {(controls.showCoursesSection || controls.showAdmissionForm) && (
              <div className="pt-2 flex flex-wrap items-center justify-between gap-3 border-t border-[#EAF5FF] dark:border-[#1E2E47]">
                {controls.showCoursesSection ? (
                  <Link
                    to="/courses"
                    className="text-sm font-semibold text-[#1677D2] dark:text-[#69B7F7] hover:underline"
                  >
                    Explore Related Courses
                  </Link>
                ) : (
                  <span />
                )}
                {controls.showAdmissionForm && (
                  <Link
                    to="/admission"
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#1677D2] text-white text-sm font-semibold hover:bg-[#1362B0] transition-colors"
                  >
                    Apply for Admission
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
