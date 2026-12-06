import { RotateCcw, Search } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { CourseCard } from '../components/CourseCard';
import { PageHeader } from '../components/PageHeader';
import { useAcademy } from '../context/AcademyContext';
import { CourseCategory } from '../types/academy';

export function CoursesPage() {
  const { courses, siteSettings, publicLoaded } = useAcademy();
  const { controls } = siteSettings;
  const [selectedCategory, setSelectedCategory] = useState<'All' | CourseCategory>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const publishedCourses = useMemo(() => courses.filter((c) => c.published), [courses]);

  const categories = useMemo(() => {
    const merged = [...siteSettings.courseCategories];
    for (const c of publishedCourses) {
      if (c.category && !merged.includes(c.category)) {
        merged.push(c.category);
      }
    }
    return ['All', ...merged];
  }, [siteSettings.courseCategories, publishedCourses]);

  const filteredCourses = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return publishedCourses.filter((course) => {
      const matchesCategory = selectedCategory === 'All' || course.category === selectedCategory;
      const matchesSearch =
        !q ||
        course.title.toLowerCase().includes(q) ||
        course.shortDescription.toLowerCase().includes(q) ||
        course.category.toLowerCase().includes(q) ||
        course.level.toLowerCase().includes(q);
      return matchesCategory && matchesSearch;
    });
  }, [publishedCourses, selectedCategory, searchQuery]);

  // Brief subtle loading skeleton feedback when switching category
  const handleCategoryChange = (category: 'All' | CourseCategory) => {
    setSelectedCategory(category);
    setIsLoading(true);
  };

  useEffect(() => {
    if (!isLoading) return;
    const timer = window.setTimeout(() => setIsLoading(false), 160);
    return () => window.clearTimeout(timer);
  }, [isLoading]);

  const resetFilters = () => {
    setSelectedCategory('All');
    setSearchQuery('');
  };

  if (!controls.showCoursesSection) {
    return (
      <div className="bg-white dark:bg-[#0B1320] min-h-[75vh] transition-colors">
        <PageHeader
          eyebrow="Courses & Training Tracks"
          title="Training Programs"
          description="Structured courses and career tracks at PMS Academy."
        />
        <section className="max-w-2xl mx-auto px-4 sm:px-6 py-16">
          <div className="rounded-3xl bg-[#F5F9FD] dark:bg-[#111C2E] border border-[#DCEBFA] dark:border-[#243652] p-8 sm:p-10 text-center space-y-4">
            <h2 className="font-display font-bold text-2xl text-[#173B63] dark:text-white">
              Courses Section Is Currently Hidden
            </h2>
            <p className="text-sm text-[#173B63]/75 dark:text-slate-300 leading-relaxed">
              The administrator has temporarily turned off the public Courses section in Website Controls.
            </p>
            <div className="pt-2 flex flex-wrap items-center justify-center gap-3">
              <Link
                to="/"
                className="px-5 py-2.5 rounded-xl bg-[#1677D2] text-white text-sm font-semibold hover:bg-[#1362B0]"
              >
                Return Home
              </Link>
              {controls.showContactSection && (
                <Link
                  to="/contact"
                  className="px-5 py-2.5 rounded-xl bg-white dark:bg-[#17263D] border border-[#DCEBFA] dark:border-[#2B4163] text-[#173B63] dark:text-slate-100 text-sm font-semibold hover:bg-[#EAF5FF] dark:hover:bg-[#1E3352]"
                >
                  Contact Team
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
        eyebrow="Courses & Training Tracks"
        title="Learn Practical Skills Built for Modern Careers"
        description="Browse our mentor-led technology, design, and e-commerce courses. Every program includes structured modules, feedback, and portfolio deliverables."
        actions={
          controls.showAdmissionForm ? (
            <Link
              to="/admission"
              className="inline-flex items-center justify-center px-5 py-3 rounded-xl bg-[#1677D2] text-white text-sm font-semibold hover:bg-[#1362B0] transition-colors whitespace-nowrap"
            >
              Apply for Admission
            </Link>
          ) : undefined
        }
      />

      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-12">
        {/* Search & Category Filter Toolbar */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-8 border-b border-[#DCEBFA] dark:border-[#1E2E47]">
          <div
            role="tablist"
            aria-label="Course category filters"
            className="flex flex-wrap items-center gap-1.5 p-1.5 bg-[#F5F9FD] dark:bg-[#111C2E] border border-[#DCEBFA] dark:border-[#243652] rounded-xl"
          >
            {categories.map((category) => {
              const active = selectedCategory === category;
              return (
                <button
                  key={category}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => handleCategoryChange(category)}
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

          <div className="relative w-full lg:w-80 shrink-0">
            <Search className="w-4 h-4 text-[#173B63]/50 dark:text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search courses by title or level..."
              aria-label="Search courses"
              className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-[#F5F9FD] dark:bg-[#0E1829] border border-[#DCEBFA] dark:border-[#2B4163] text-sm text-[#173B63] dark:text-slate-100 placeholder:text-[#173B63]/50 dark:placeholder:text-slate-500 focus:bg-white dark:focus:bg-[#132035] focus:border-[#1677D2] focus:outline-none transition-colors"
            />
          </div>
        </div>

        {/* Result Count */}
        <div className="flex items-center justify-between py-5 text-sm text-[#173B63]/70 dark:text-slate-400">
          <p className="tabular-nums">
            Showing <span className="font-semibold text-[#173B63] dark:text-white">{filteredCourses.length}</span>{' '}
            {filteredCourses.length === 1 ? 'course' : 'courses'}
            {selectedCategory !== 'All' ? ` in ${selectedCategory}` : ''}
          </p>
          {(selectedCategory !== 'All' || searchQuery.trim() !== '') && (
            <button
              type="button"
              onClick={resetFilters}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1677D2] dark:text-[#69B7F7] hover:underline"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset filters
            </button>
          )}
        </div>

        {/* Grid / Loading / Empty States */}
        {!publicLoaded || isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6" aria-busy="true">
            {[1, 2, 3].map((slot) => (
              <div
                key={slot}
                className="rounded-2xl border border-[#DCEBFA] dark:border-[#243652] bg-[#F5F9FD] dark:bg-[#111C2E] h-[420px] animate-pulse"
              />
            ))}
          </div>
        ) : filteredCourses.length === 0 ? (
          <div className="rounded-2xl border border-[#DCEBFA] dark:border-[#243652] bg-[#F5F9FD] dark:bg-[#111C2E] p-12 text-center max-w-lg mx-auto my-8 space-y-4">
            <h2 className="font-display font-bold text-xl text-[#173B63] dark:text-white">
              {publishedCourses.length === 0
                ? 'No courses currently published'
                : 'No matching courses found'}
            </h2>
            <p className="text-sm text-[#173B63]/75 dark:text-slate-300">
              {publishedCourses.length === 0
                ? 'Courses can be published from the Admin UI Preview or contact admissions for upcoming batches.'
                : 'Try adjusting your search keywords or switching back to all course categories.'}
            </p>
            {publishedCourses.length === 0 ? (
              <Link
                to="/contact"
                className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-[#1677D2] text-white text-sm font-semibold hover:bg-[#1362B0] transition-colors"
              >
                Contact Admissions
              </Link>
            ) : (
              <button
                type="button"
                onClick={resetFilters}
                className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-[#1677D2] text-white text-sm font-semibold hover:bg-[#1362B0] transition-colors"
              >
                Show All Courses
              </button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredCourses.map((course) => (
              <CourseCard key={course.id} course={course} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
