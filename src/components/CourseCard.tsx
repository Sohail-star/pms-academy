import { ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Course } from '../types/academy';
import { CourseThumbnailVisual } from './AcademyVisuals';

export function CourseCard({ course }: { course: Course }) {
  return (
    <article className="group bg-white rounded-2xl border border-[#DCEBFA] overflow-hidden flex flex-col transition-all duration-200 hover:border-[#69B7F7] hover:shadow-[0_14px_30px_-12px_rgba(22,119,210,0.18)]">
      <CourseThumbnailVisual theme={course.visualTheme} title={course.title} />

      <div className="p-6 flex-1 flex flex-col justify-between gap-5">
        <div className="space-y-3">
          {/* Unboxed clean metadata per Zero-Pill Discipline */}
          <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-[#1677D2]">
            <span>{course.category}</span>
            <span aria-hidden="true" className="text-[#69B7F7]">·</span>
            <span className="text-[#173B63]/75">{course.level}</span>
            <span aria-hidden="true" className="text-[#69B7F7]">·</span>
            <span className="text-[#173B63]/75 tabular-nums">{course.duration}</span>
          </div>

          <h3 className="font-display font-bold text-xl text-[#173B63] group-hover:text-[#1677D2] transition-colors">
            <Link to={`/courses/${course.slug}`} className="focus:outline-none">
              {course.title}
            </Link>
          </h3>

          <p className="text-sm text-[#173B63]/75 leading-relaxed line-clamp-3">
            {course.shortDescription}
          </p>
        </div>

        <div className="pt-4 border-t border-[#EAF5FF] space-y-4">
          <div className="flex items-center justify-between text-sm">
            <span className="text-[#173B63]/70">Program Fee</span>
            <span className="font-display font-bold text-[#173B63] tabular-nums">
              {course.fee}
            </span>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <Link
              to={`/courses/${course.slug}`}
              className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-[#F5F9FD] text-[#173B63] text-xs sm:text-sm font-semibold hover:bg-[#EAF5FF] transition-colors whitespace-nowrap"
            >
              View Details
            </Link>
            <Link
              to={`/admission?course=${encodeURIComponent(course.id)}`}
              className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-[#1677D2] text-white text-xs sm:text-sm font-semibold hover:bg-[#1362B0] transition-colors whitespace-nowrap"
            >
              Apply Now
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      </div>
    </article>
  );
}
