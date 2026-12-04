import { ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAcademy } from '../context/AcademyContext';
import { Course } from '../types/academy';
import { CourseThumbnailVisual } from './AcademyVisuals';

export function CourseCard({ course }: { course: Course }) {
  const { siteSettings } = useAcademy();
  const showApply = siteSettings.controls.showAdmissionForm;

  return (
    <article className="group bg-white dark:bg-[#111C2E] rounded-2xl border border-[#DCEBFA] dark:border-[#243652] overflow-hidden flex flex-col transition-all duration-200 hover:border-[#69B7F7] dark:hover:border-[#69B7F7] hover:shadow-[0_14px_30px_-12px_rgba(22,119,210,0.18)]">
      <CourseThumbnailVisual
        theme={course.visualTheme}
        title={course.title}
        imageUrl={course.imageUrl}
      />

      <div className="p-6 flex-1 flex flex-col justify-between gap-5">
        <div className="space-y-3">
          {/* Unboxed clean metadata per Zero-Pill Discipline */}
          <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-[#1677D2] dark:text-[#69B7F7]">
            <span>{course.category}</span>
            <span aria-hidden="true" className="text-[#69B7F7]">·</span>
            <span className="text-[#173B63]/75 dark:text-slate-300">{course.level}</span>
            <span aria-hidden="true" className="text-[#69B7F7]">·</span>
            <span className="text-[#173B63]/75 dark:text-slate-300 tabular-nums">{course.duration}</span>
          </div>

          <h3 className="font-display font-bold text-xl text-[#173B63] dark:text-white group-hover:text-[#1677D2] dark:group-hover:text-[#69B7F7] transition-colors">
            <Link to={`/courses/${course.slug}`} className="focus:outline-none">
              {course.title}
            </Link>
          </h3>

          <p className="text-sm text-[#173B63]/75 dark:text-slate-300 leading-relaxed line-clamp-3">
            {course.shortDescription}
          </p>
        </div>

        <div className="pt-4 border-t border-[#EAF5FF] dark:border-[#243652] space-y-4">
          <div className="flex items-center justify-between text-sm">
            <span className="text-[#173B63]/70 dark:text-slate-400">Program Fee</span>
            <span className="font-display font-bold text-[#173B63] dark:text-white tabular-nums">
              {course.fee}
            </span>
          </div>

          <div className={`grid gap-3 ${showApply ? 'grid-cols-2' : 'grid-cols-1'}`}>
            <Link
              to={`/courses/${course.slug}`}
              className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-[#F5F9FD] dark:bg-[#17263D] text-[#173B63] dark:text-slate-100 text-xs sm:text-sm font-semibold hover:bg-[#EAF5FF] dark:hover:bg-[#1D314F] transition-colors whitespace-nowrap"
            >
              View Details
            </Link>
            {showApply && (
              <Link
                to={`/admission?course=${encodeURIComponent(course.id)}`}
                className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-[#1677D2] text-white text-xs sm:text-sm font-semibold hover:bg-[#1362B0] transition-colors whitespace-nowrap"
              >
                Apply Now
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            )}
          </div>
        </div>
      </div>
    </article>
  );
}
