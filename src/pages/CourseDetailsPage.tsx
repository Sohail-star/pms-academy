import { ArrowLeft, ArrowRight, Calendar, CheckCircle2, Clock, GraduationCap, Layers } from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import { CourseThumbnailVisual } from '../components/AcademyVisuals';
import { useAcademy } from '../context/AcademyContext';

export function CourseDetailsPage() {
  const { slug } = useParams<{ slug: string }>();
  const { courses } = useAcademy();

  const course = courses.find((c) => c.slug === slug);

  if (!course) {
    return (
      <section className="max-w-3xl mx-auto px-4 py-20 text-center space-y-4">
        <h1 className="font-display font-bold text-2xl text-[#173B63]">Course Not Found</h1>
        <p className="text-sm text-[#173B63]/75">
          The course you requested may have been updated or moved. Explore all available courses below.
        </p>
        <Link
          to="/courses"
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#1677D2] text-white text-sm font-semibold"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Courses
        </Link>
      </section>
    );
  }

  return (
    <div className="bg-white">
      {/* Header Banner */}
      <section className="bg-gradient-to-b from-[#EAF5FF] to-white border-b border-[#DCEBFA]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14">
          <Link
            to="/courses"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#1677D2] hover:text-[#173B63] transition-colors mb-6"
          >
            <ArrowLeft className="w-4 h-4" />
            All Courses
          </Link>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
            <div className="lg:col-span-7 space-y-5">
              <div className="flex flex-wrap items-center gap-2 text-sm font-medium text-[#1677D2]">
                <span>{course.category}</span>
                <span aria-hidden="true">·</span>
                <span className="text-[#173B63]/80">{course.level} Level</span>
                <span aria-hidden="true">·</span>
                <span className="text-[#173B63]/80">{course.format}</span>
              </div>

              <h1 className="font-display font-bold text-3xl sm:text-4xl text-[#173B63]">
                {course.title}
              </h1>

              <p className="text-base sm:text-lg text-[#173B63]/80 leading-relaxed">
                {course.fullDescription}
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-2">
                <Link
                  to={`/admission?course=${encodeURIComponent(course.id)}`}
                  className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl bg-[#1677D2] text-white font-semibold text-sm sm:text-base hover:bg-[#1362B0] transition-colors"
                >
                  Apply for This Course
                  <ArrowRight className="w-4 h-4" />
                </Link>
                <Link
                  to="/contact"
                  className="inline-flex items-center justify-center px-5 py-3.5 rounded-xl bg-white border border-[#CFE3F8] text-[#173B63] font-semibold text-sm sm:text-base hover:bg-[#EAF5FF] transition-colors"
                >
                  Ask Admissions
                </Link>
              </div>
            </div>

            {/* Summary Card */}
            <aside className="lg:col-span-5 bg-white rounded-2xl border border-[#DCEBFA] overflow-hidden shadow-sm">
              <CourseThumbnailVisual theme={course.visualTheme} title={course.title} />
              <div className="p-6 space-y-4">
                <div className="flex items-center justify-between pb-3 border-b border-[#EAF5FF]">
                  <span className="text-sm text-[#173B63]/75">Course Tuition</span>
                  <span className="font-display font-bold text-2xl text-[#173B63] tabular-nums">
                    {course.fee}
                  </span>
                </div>

                <dl className="space-y-3 text-sm">
                  <div className="flex items-center justify-between gap-4">
                    <dt className="flex items-center gap-2 text-[#173B63]/70">
                      <Clock className="w-4 h-4 text-[#1677D2]" />
                      Duration
                    </dt>
                    <dd className="font-semibold text-[#173B63] tabular-nums">{course.duration}</dd>
                  </div>
                  <div className="flex items-center justify-between gap-4">
                    <dt className="flex items-center gap-2 text-[#173B63]/70">
                      <Layers className="w-4 h-4 text-[#1677D2]" />
                      Skill Level
                    </dt>
                    <dd className="font-semibold text-[#173B63]">{course.level}</dd>
                  </div>
                  <div className="flex items-center justify-between gap-4">
                    <dt className="flex items-center gap-2 text-[#173B63]/70">
                      <GraduationCap className="w-4 h-4 text-[#1677D2]" />
                      Class Mode
                    </dt>
                    <dd className="font-semibold text-[#173B63]">{course.format}</dd>
                  </div>
                  <div className="flex items-start justify-between gap-4">
                    <dt className="flex items-center gap-2 text-[#173B63]/70 shrink-0">
                      <Calendar className="w-4 h-4 text-[#1677D2]" />
                      Schedule
                    </dt>
                    <dd className="font-medium text-[#173B63] text-right">{course.schedule}</dd>
                  </div>
                </dl>
              </div>
            </aside>
          </div>
        </div>
      </section>

      {/* Curriculum & Outcomes */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 space-y-14">
        {/* Learning Outcomes */}
        <div className="space-y-5">
          <h2 className="font-display font-bold text-2xl text-[#173B63]">
            What You Will Achieve
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {course.outcomes.map((outcome) => (
              <div
                key={outcome}
                className="flex items-start gap-3 p-4 rounded-2xl bg-[#F5F9FD] border border-[#DCEBFA]"
              >
                <CheckCircle2 className="w-5 h-5 text-[#1677D2] shrink-0 mt-0.5" />
                <p className="text-sm text-[#173B63] leading-relaxed">{outcome}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Syllabus Breakdown */}
        <div className="space-y-5">
          <h2 className="font-display font-bold text-2xl text-[#173B63]">
            Curriculum Modules
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {course.curriculum.map((mod) => (
              <div
                key={mod.module}
                className="rounded-2xl bg-white border border-[#DCEBFA] p-6 space-y-3"
              >
                <h3 className="font-display font-bold text-lg text-[#173B63]">{mod.module}</h3>
                <ul className="space-y-2 text-sm text-[#173B63]/80">
                  {mod.topics.map((topic) => (
                    <li key={topic} className="flex items-center gap-2">
                      <span className="w-1.5 h-1.5 rounded-full bg-[#1677D2] shrink-0" />
                      <span>{topic}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>

        {/* Bottom Admission CTA */}
        <div className="rounded-2xl bg-[#EAF5FF] border border-[#CFE3F8] p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h3 className="font-display font-bold text-xl text-[#173B63]">
              Reserve Your Seat in {course.title}
            </h3>
            <p className="text-sm text-[#173B63]/75 mt-1">
              Next batch starts soon — apply online in under two minutes.
            </p>
          </div>
          <Link
            to={`/admission?course=${encodeURIComponent(course.id)}`}
            className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-[#1677D2] text-white font-semibold text-sm hover:bg-[#1362B0] transition-colors whitespace-nowrap shrink-0"
          >
            Apply Online Now
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </section>
    </div>
  );
}
