import {
  Award,
  BookOpen,
  CheckCircle2,
  ClipboardList,
  Code2,
  Edit3,
  ExternalLink,
  Eye,
  EyeOff,
  LayoutDashboard,
  Menu,
  MessageSquare,
  Plus,
  Search,
  Settings,
  Trash2,
  X,
} from 'lucide-react';
import { FormEvent, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { AcademyLogo } from '../components/AcademyVisuals';
import { StarRating } from '../components/PageHeader';
import { useAcademy } from '../context/AcademyContext';
import {
  AdmissionApplication,
  AdmissionStatus,
  Course,
  CourseCategory,
  CourseLevel,
  ProjectCategory,
  StudentProject,
  SuccessStory,
} from '../types/academy';

type AdminTab =
  | 'overview'
  | 'courses'
  | 'admissions'
  | 'stories'
  | 'projects'
  | 'reviews'
  | 'settings';

const TAB_ITEMS: { id: AdminTab; label: string; icon: typeof LayoutDashboard }[] = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'courses', label: 'Courses', icon: BookOpen },
  { id: 'admissions', label: 'Admissions', icon: ClipboardList },
  { id: 'stories', label: 'Success Stories', icon: Award },
  { id: 'projects', label: 'Student Projects', icon: Code2 },
  { id: 'reviews', label: 'Reviews', icon: MessageSquare },
  { id: 'settings', label: 'Website Settings', icon: Settings },
];

export function AdminDashboardPage() {
  const {
    courses,
    stories,
    projects,
    reviews,
    admissions,
    siteSettings,
    addCourse,
    updateCourse,
    deleteCourse,
    addStory,
    updateStory,
    deleteStory,
    addProject,
    updateProject,
    deleteProject,
    updateReview,
    deleteReview,
    updateAdmissionStatus,
    deleteAdmission,
    updateSiteSettings,
  } = useAcademy();

  const [activeTab, setActiveTab] = useState<AdminTab>('overview');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState('');

  // Filters
  const [courseSearch, setCourseSearch] = useState('');
  const [admissionFilter, setAdmissionFilter] = useState<'All' | AdmissionStatus>('All');

  // Modals
  const [editingCourse, setEditingCourse] = useState<Course | null>(null);
  const [creatingCourse, setCreatingCourse] = useState(false);
  const [viewingAdmission, setViewingAdmission] = useState<AdmissionApplication | null>(null);
  const [editingStory, setEditingStory] = useState<SuccessStory | null>(null);
  const [creatingStory, setCreatingStory] = useState(false);
  const [editingProject, setEditingProject] = useState<StudentProject | null>(null);
  const [creatingProject, setCreatingProject] = useState(false);

  // Course Form State
  const [courseForm, setCourseForm] = useState<{
    title: string;
    category: CourseCategory;
    duration: string;
    fee: string;
    level: CourseLevel;
    shortDescription: string;
    published: boolean;
  }>({
    title: '',
    category: 'Web Development',
    duration: '12 Weeks',
    fee: 'PKR 22,000',
    level: 'Beginner',
    shortDescription: '',
    published: true,
  });

  // Story Form State
  const [storyForm, setStoryForm] = useState({
    studentName: '',
    courseCompleted: '',
    cohort: 'Batch 2026',
    currentRole: '',
    achievement: '',
    shortTestimonial: '',
    published: true,
  });

  // Project Form State
  const [projectForm, setProjectForm] = useState<{
    title: string;
    studentAuthor: string;
    category: ProjectCategory;
    description: string;
    technologiesText: string;
    liveUrl: string;
    githubUrl: string;
    published: boolean;
  }>({
    title: '',
    studentAuthor: '',
    category: 'Web Development',
    description: '',
    technologiesText: 'React, TypeScript, Tailwind CSS',
    liveUrl: 'https://example.com/demo',
    githubUrl: '',
    published: true,
  });

  // Settings local form
  const [settingsForm, setSettingsForm] = useState(siteSettings);
  const toastTimerRef = useRef<number | null>(null);

  useEffect(() => {
    setSettingsForm(siteSettings);
  }, [siteSettings]);

  useEffect(() => {
    const anyModalOpen =
      creatingCourse ||
      !!editingCourse ||
      !!viewingAdmission ||
      creatingStory ||
      !!editingStory ||
      creatingProject ||
      !!editingProject;

    if (!anyModalOpen && !sidebarOpen) return;

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setSidebarOpen(false);
        setCreatingCourse(false);
        setEditingCourse(null);
        setViewingAdmission(null);
        setCreatingStory(false);
        setEditingStory(null);
        setCreatingProject(false);
        setEditingProject(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    sidebarOpen,
    creatingCourse,
    editingCourse,
    viewingAdmission,
    creatingStory,
    editingStory,
    creatingProject,
    editingProject,
  ]);

  const notify = (msg: string) => {
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    setToastMessage(msg);
    toastTimerRef.current = window.setTimeout(() => {
      setToastMessage('');
      toastTimerRef.current = null;
    }, 3200);
  };

  const openNewCourseModal = () => {
    setCourseForm({
      title: '',
      category: 'Web Development',
      duration: '12 Weeks',
      fee: 'PKR 22,000',
      level: 'Beginner',
      shortDescription: '',
      published: true,
    });
    setEditingCourse(null);
    setCreatingCourse(true);
  };

  const openEditCourseModal = (course: Course) => {
    setCourseForm({
      title: course.title,
      category: course.category,
      duration: course.duration,
      fee: course.fee,
      level: course.level,
      shortDescription: course.shortDescription,
      published: course.published,
    });
    setCreatingCourse(false);
    setEditingCourse(course);
  };

  const saveCourseForm = (e: FormEvent) => {
    e.preventDefault();
    if (!courseForm.title.trim()) return;

    if (editingCourse) {
      updateCourse(editingCourse.id, {
        title: courseForm.title.trim(),
        category: courseForm.category,
        duration: courseForm.duration.trim(),
        fee: courseForm.fee.trim(),
        level: courseForm.level,
        shortDescription: courseForm.shortDescription.trim(),
        published: courseForm.published,
      });
      setEditingCourse(null);
      notify('Course updated in local session state.');
    } else {
      addCourse({
        title: courseForm.title.trim(),
        category: courseForm.category,
        duration: courseForm.duration.trim(),
        fee: courseForm.fee.trim(),
        level: courseForm.level,
        shortDescription:
          courseForm.shortDescription.trim() ||
          'Practical mentor-led track with real project deliverables.',
        fullDescription:
          courseForm.shortDescription.trim() ||
          'Practical mentor-led track with weekly portfolio labs and code reviews.',
        schedule: 'Mon / Wed / Fri · Evening Batch',
        format: 'Online & On-Campus',
        visualTheme: 'fullstack',
        outcomes: ['Complete real portfolio projects', 'Master modern tools and workflows'],
        curriculum: [
          {
            module: '01. Core Foundations & Lab Practice',
            topics: ['Structured Fundamentals', 'Weekly Assignments', 'Capstone Project'],
          },
        ],
        published: courseForm.published,
      });
      setCreatingCourse(false);
      notify('New course added to local session state.');
    }
  };

  const openNewStoryModal = () => {
    setStoryForm({
      studentName: '',
      courseCompleted: courses[0]?.title || 'Full-Stack Web Development',
      cohort: 'Batch 2026',
      currentRole: '',
      achievement: '',
      shortTestimonial: '',
      published: true,
    });
    setEditingStory(null);
    setCreatingStory(true);
  };

  const openEditStoryModal = (story: SuccessStory) => {
    setStoryForm({
      studentName: story.studentName,
      courseCompleted: story.courseCompleted,
      cohort: story.cohort,
      currentRole: story.currentRole,
      achievement: story.achievement,
      shortTestimonial: story.shortTestimonial,
      published: story.published,
    });
    setCreatingStory(false);
    setEditingStory(story);
  };

  const saveStoryForm = (e: FormEvent) => {
    e.preventDefault();
    if (!storyForm.studentName.trim()) return;
    const initials = storyForm.studentName
      .trim()
      .split(/\s+/)
      .map((p) => p[0])
      .join('')
      .slice(0, 2)
      .toUpperCase();

    if (editingStory) {
      updateStory(editingStory.id, { ...storyForm, initials });
      setEditingStory(null);
      notify('Success story updated in local session state.');
    } else {
      addStory({
        ...storyForm,
        initials,
        avatarTone: 'blue',
        fullStory:
          storyForm.shortTestimonial ||
          'Completed structured hands-on modules and built a full portfolio at PMS Academy.',
        beforeAfter: {
          before: 'Aspiring learner building foundational skills',
          outcome: storyForm.achievement || 'Graduated with completed portfolio projects',
        },
      });
      setCreatingStory(false);
      notify('Success story added to local session state.');
    }
  };

  const openNewProjectModal = () => {
    setProjectForm({
      title: '',
      studentAuthor: '',
      category: 'Web Development',
      description: '',
      technologiesText: 'React, TypeScript, Tailwind CSS',
      liveUrl: 'https://example.com/demo',
      githubUrl: '',
      published: true,
    });
    setEditingProject(null);
    setCreatingProject(true);
  };

  const openEditProjectModal = (project: StudentProject) => {
    setProjectForm({
      title: project.title,
      studentAuthor: project.studentAuthor,
      category: project.category,
      description: project.description,
      technologiesText: project.technologies.join(', '),
      liveUrl: project.liveUrl,
      githubUrl: project.githubUrl || '',
      published: project.published,
    });
    setCreatingProject(false);
    setEditingProject(project);
  };

  const saveProjectForm = (e: FormEvent) => {
    e.preventDefault();
    if (!projectForm.title.trim()) return;

    const technologies = projectForm.technologiesText
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean);

    if (editingProject) {
      updateProject(editingProject.id, {
        title: projectForm.title.trim(),
        studentAuthor: projectForm.studentAuthor.trim() || 'PMS Student',
        category: projectForm.category,
        description: projectForm.description.trim(),
        technologies,
        liveUrl: projectForm.liveUrl.trim(),
        githubUrl: projectForm.githubUrl.trim() || undefined,
        published: projectForm.published,
      });
      setEditingProject(null);
      notify('Student project updated in local session state.');
    } else {
      addProject({
        title: projectForm.title.trim(),
        studentAuthor: projectForm.studentAuthor.trim() || 'PMS Student',
        category: projectForm.category,
        description:
          projectForm.description.trim() || 'Responsive student portfolio website project.',
        technologies: technologies.length > 0 ? technologies : ['React', 'Tailwind CSS'],
        liveUrl: projectForm.liveUrl.trim() || 'https://example.com/demo',
        githubUrl: projectForm.githubUrl.trim() || undefined,
        visualScheme: 'saas',
        highlights: ['Responsive desktop & mobile layout', 'Clean UI components'],
        published: projectForm.published,
      });
      setCreatingProject(false);
      notify('Student project added to local session state.');
    }
  };

  const saveSettings = (e: FormEvent) => {
    e.preventDefault();
    updateSiteSettings(settingsForm);
    notify('Website settings updated in local session state.');
  };

  const filteredCourses = courses.filter((c) => {
    const q = courseSearch.trim().toLowerCase();
    return (
      !q ||
      c.title.toLowerCase().includes(q) ||
      c.category.toLowerCase().includes(q)
    );
  });

  const filteredAdmissions = admissions.filter(
    (a) => admissionFilter === 'All' || a.status === admissionFilter
  );

  const pendingAdmissionsCount = admissions.filter((a) => a.status === 'Pending Review').length;
  const publishedCoursesCount = courses.filter((c) => c.published).length;
  const publishedProjectsCount = projects.filter((p) => p.published).length;
  const publishedReviewsCount = reviews.filter((r) => r.published).length;

  return (
    <div className="min-h-screen bg-[#F5F9FD] flex flex-col lg:flex-row">
      {/* Mobile Sidebar Backdrop */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-[#173B63]/40 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed lg:sticky top-0 left-0 z-50 h-screen w-64 bg-white border-r border-[#DCEBFA] flex flex-col justify-between transition-transform duration-200 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        <div>
          <div className="h-16 px-5 border-b border-[#DCEBFA] flex items-center justify-between">
            <Link to="/" className="flex items-center gap-2.5">
              <AcademyLogo className="w-7 h-7" />
              <span className="font-display font-bold text-base text-[#173B63]">
                PMS Admin UI
              </span>
            </Link>
            <button
              type="button"
              onClick={() => setSidebarOpen(false)}
              className="lg:hidden p-1.5 rounded-lg text-[#173B63]"
              aria-label="Close sidebar"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <nav aria-label="Admin dashboard navigation" className="p-3 space-y-1">
            {TAB_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setActiveTab(item.id);
                    setSidebarOpen(false);
                  }}
                  className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors ${
                    active
                      ? 'bg-[#EAF5FF] text-[#1677D2] font-semibold'
                      : 'text-[#173B63]/80 hover:bg-[#F5F9FD] hover:text-[#173B63]'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        <div className="p-4 border-t border-[#DCEBFA] space-y-3">
          <div className="rounded-xl bg-[#EAF5FF] border border-[#CFE3F8] p-3 text-xs text-[#173B63]/85 leading-relaxed">
            Visual UI Prototype only. Changes stay in local browser state and are not saved to a server.
          </div>
          <Link
            to="/"
            className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#173B63] text-white text-xs font-semibold hover:bg-[#1677D2] transition-colors"
          >
            <ExternalLink className="w-3.5 h-3.5" />
            Back to Public Site
          </Link>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Bar */}
        <header className="sticky top-0 z-30 h-16 bg-white border-b border-[#DCEBFA] px-4 sm:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-2 rounded-xl border border-[#DCEBFA] text-[#173B63]"
              aria-label="Open admin menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="text-sm text-[#173B63]/70 truncate">
              <span>Admin Preview</span>
              <span className="mx-2" aria-hidden="true">/</span>
              <span className="font-semibold text-[#173B63]">
                {TAB_ITEMS.find((t) => t.id === activeTab)?.label}
              </span>
            </div>
          </div>

          <Link
            to="/admission"
            className="px-3.5 py-2 rounded-xl bg-[#F5F9FD] border border-[#DCEBFA] text-xs font-semibold text-[#173B63] hover:bg-[#EAF5FF] whitespace-nowrap shrink-0"
          >
            View Admission Form
          </Link>
        </header>

        {/* Local Notification Toast */}
        {toastMessage && (
          <div className="mx-4 sm:mx-8 mt-4 rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-3 flex items-center gap-2.5 text-sm text-emerald-900">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>{toastMessage}</span>
          </div>
        )}

        <main className="p-4 sm:p-8 space-y-8 flex-1">
          {/* OVERVIEW */}
          {activeTab === 'overview' && (
            <div className="space-y-8">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h1 className="font-display font-bold text-2xl text-[#173B63]">
                    Academy Dashboard Overview
                  </h1>
                  <p className="text-sm text-[#173B63]/70 mt-1">
                    Interactive frontend preview of courses, admissions, student showcases, and site configuration.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setActiveTab('courses');
                    openNewCourseModal();
                  }}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#1677D2] text-white text-sm font-semibold hover:bg-[#1362B0] whitespace-nowrap w-fit"
                >
                  <Plus className="w-4 h-4" />
                  Add New Course
                </button>
              </div>

              {/* Statistics Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
                <div className="rounded-2xl bg-white border border-[#DCEBFA] p-5 space-y-1">
                  <p className="text-xs font-medium text-[#173B63]/65">Published Courses</p>
                  <p className="font-display font-bold text-3xl text-[#173B63] tabular-nums">
                    {publishedCoursesCount}
                  </p>
                  <p className="text-xs text-[#1677D2] tabular-nums">
                    {courses.length} total in catalog
                  </p>
                </div>
                <div className="rounded-2xl bg-white border border-[#DCEBFA] p-5 space-y-1">
                  <p className="text-xs font-medium text-[#173B63]/65">Pending Admissions</p>
                  <p className="font-display font-bold text-3xl text-[#1677D2] tabular-nums">
                    {pendingAdmissionsCount}
                  </p>
                  <p className="text-xs text-[#173B63]/70 tabular-nums">
                    {admissions.length} total applications
                  </p>
                </div>
                <div className="rounded-2xl bg-white border border-[#DCEBFA] p-5 space-y-1">
                  <p className="text-xs font-medium text-[#173B63]/65">Portfolio Projects</p>
                  <p className="font-display font-bold text-3xl text-[#173B63] tabular-nums">
                    {publishedProjectsCount}
                  </p>
                  <p className="text-xs text-[#173B63]/70 tabular-nums">
                    {stories.filter((s) => s.published).length} success stories live
                  </p>
                </div>
                <div className="rounded-2xl bg-white border border-[#DCEBFA] p-5 space-y-1">
                  <p className="text-xs font-medium text-[#173B63]/65">Published Reviews</p>
                  <p className="font-display font-bold text-3xl text-[#173B63] tabular-nums">
                    {publishedReviewsCount}
                  </p>
                  <p className="text-xs text-[#1677D2]">Moderated locally</p>
                </div>
              </div>

              {/* Recent Admissions Table */}
              <div className="rounded-2xl bg-white border border-[#DCEBFA] overflow-hidden">
                <div className="px-6 py-4 border-b border-[#DCEBFA] flex items-center justify-between gap-4">
                  <h2 className="font-display font-bold text-lg text-[#173B63]">
                    Recent Admission Applications
                  </h2>
                  <button
                    type="button"
                    onClick={() => setActiveTab('admissions')}
                    className="text-xs font-semibold text-[#1677D2] hover:underline"
                  >
                    Manage All
                  </button>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="bg-[#F5F9FD] text-xs text-[#173B63]/70 border-b border-[#DCEBFA]">
                      <tr>
                        <th className="py-3 px-6 font-semibold">Reference</th>
                        <th className="py-3 px-4 font-semibold">Applicant</th>
                        <th className="py-3 px-4 font-semibold">Course</th>
                        <th className="py-3 px-4 font-semibold">Mode</th>
                        <th className="py-3 px-6 font-semibold text-right">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#EAF5FF]">
                      {admissions.length === 0 ? (
                        <tr>
                          <td colSpan={5} className="py-10 text-center text-sm text-[#173B63]/65">
                            No admission applications in local session state yet.
                          </td>
                        </tr>
                      ) : (
                        admissions.slice(0, 5).map((app) => (
                          <tr key={app.id} className="hover:bg-[#F5F9FD]/60">
                            <td className="py-3 px-6 font-mono text-xs text-[#1677D2] tabular-nums">
                              {app.referenceCode}
                            </td>
                            <td className="py-3 px-4 font-medium text-[#173B63]">{app.fullName}</td>
                            <td className="py-3 px-4 text-[#173B63]/80">{app.courseTitle}</td>
                            <td className="py-3 px-4 text-[#173B63]/75">{app.studyMode}</td>
                            <td className="py-3 px-6 text-right font-medium text-[#173B63]">
                              {app.status}
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* COURSES MANAGEMENT */}
          {activeTab === 'courses' && (
            <div className="space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h1 className="font-display font-bold text-2xl text-[#173B63]">
                    Course Management
                  </h1>
                  <p className="text-sm text-[#173B63]/70">
                    Add, edit, publish, unpublish, or remove courses in this frontend preview.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={openNewCourseModal}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#1677D2] text-white text-sm font-semibold hover:bg-[#1362B0] whitespace-nowrap w-fit"
                >
                  <Plus className="w-4 h-4" />
                  Add Course
                </button>
              </div>

              <div className="relative max-w-sm">
                <Search className="w-4 h-4 text-[#173B63]/50 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="search"
                  value={courseSearch}
                  onChange={(e) => setCourseSearch(e.target.value)}
                  placeholder="Filter courses..."
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-white border border-[#DCEBFA] text-sm text-[#173B63] focus:border-[#1677D2] focus:outline-none"
                />
              </div>

              <div className="rounded-2xl bg-white border border-[#DCEBFA] overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="bg-[#F5F9FD] text-xs text-[#173B63]/70 border-b border-[#DCEBFA]">
                      <tr>
                        <th className="py-3.5 px-6 font-semibold">Course Title</th>
                        <th className="py-3.5 px-4 font-semibold">Category</th>
                        <th className="py-3.5 px-4 font-semibold">Duration</th>
                        <th className="py-3.5 px-4 font-semibold">Fee</th>
                        <th className="py-3.5 px-4 font-semibold">Visibility</th>
                        <th className="py-3.5 px-6 font-semibold text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#EAF5FF]">
                      {filteredCourses.length === 0 ? (
                        <tr>
                          <td colSpan={6} className="py-10 text-center text-sm text-[#173B63]/65">
                            No courses match your filter. Add a new course or clear the search input.
                          </td>
                        </tr>
                      ) : (
                        filteredCourses.map((course) => (
                          <tr key={course.id} className="hover:bg-[#F5F9FD]/60">
                            <td className="py-3.5 px-6 font-semibold text-[#173B63]">{course.title}</td>
                            <td className="py-3.5 px-4 text-[#173B63]/75">{course.category}</td>
                            <td className="py-3.5 px-4 text-[#173B63]/75 tabular-nums">{course.duration}</td>
                            <td className="py-3.5 px-4 font-medium text-[#173B63] tabular-nums">{course.fee}</td>
                            <td className="py-3.5 px-4">
                              <span
                                className={`text-xs font-semibold ${
                                  course.published ? 'text-emerald-700' : 'text-amber-700'
                                }`}
                              >
                                {course.published ? 'Published' : 'Unpublished'}
                              </span>
                            </td>
                            <td className="py-3.5 px-6">
                              <div className="flex items-center justify-end gap-2">
                                <button
                                  type="button"
                                  onClick={() => {
                                    updateCourse(course.id, { published: !course.published });
                                    notify(
                                      `Course "${course.title}" marked as ${
                                        !course.published ? 'Published' : 'Unpublished'
                                      }.`
                                    );
                                  }}
                                  className="px-2.5 py-1.5 rounded-lg bg-[#F5F9FD] border border-[#DCEBFA] text-xs font-medium text-[#173B63] hover:bg-[#EAF5FF]"
                                >
                                  {course.published ? 'Unpublish' : 'Publish'}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => openEditCourseModal(course)}
                                  aria-label={`Edit ${course.title}`}
                                  className="p-2 rounded-lg bg-[#F5F9FD] border border-[#DCEBFA] text-[#173B63] hover:bg-[#EAF5FF]"
                                >
                                  <Edit3 className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    deleteCourse(course.id);
                                    notify(`Removed "${course.title}" from local list.`);
                                  }}
                                  aria-label={`Delete ${course.title}`}
                                  className="p-2 rounded-lg bg-red-50 border border-red-200 text-red-700 hover:bg-red-100"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* ADMISSIONS TABLE */}
          {activeTab === 'admissions' && (
            <div className="space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h1 className="font-display font-bold text-2xl text-[#173B63]">
                    Admission Applications
                  </h1>
                  <p className="text-sm text-[#173B63]/70">
                    Review incoming sample and submitted applications and update their local status.
                  </p>
                </div>

                <div className="flex flex-wrap gap-1.5 p-1 bg-white border border-[#DCEBFA] rounded-xl w-fit">
                  {(['All', 'Pending Review', 'Contacted', 'Enrolled', 'Archived'] as const).map(
                    (status) => (
                      <button
                        key={status}
                        type="button"
                        onClick={() => setAdmissionFilter(status)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                          admissionFilter === status
                            ? 'bg-[#1677D2] text-white'
                            : 'text-[#173B63]/75 hover:bg-[#F5F9FD]'
                        }`}
                      >
                        {status}
                      </button>
                    )
                  )}
                </div>
              </div>

              <div className="rounded-2xl bg-white border border-[#DCEBFA] overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="bg-[#F5F9FD] text-xs text-[#173B63]/70 border-b border-[#DCEBFA]">
                      <tr>
                        <th className="py-3.5 px-6 font-semibold">Ref ID</th>
                        <th className="py-3.5 px-4 font-semibold">Applicant</th>
                        <th className="py-3.5 px-4 font-semibold">Course</th>
                        <th className="py-3.5 px-4 font-semibold">Mode / City</th>
                        <th className="py-3.5 px-4 font-semibold">Status</th>
                        <th className="py-3.5 px-6 font-semibold text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#EAF5FF]">
                      {filteredAdmissions.length === 0 ? (
                        <tr>
                          <td colSpan={6} className="py-10 text-center text-sm text-[#173B63]/65">
                            No admission applications match this filter.
                          </td>
                        </tr>
                      ) : (
                        filteredAdmissions.map((app) => (
                          <tr key={app.id} className="hover:bg-[#F5F9FD]/60">
                            <td className="py-3.5 px-6 font-mono text-xs text-[#1677D2] tabular-nums">
                              {app.referenceCode}
                            </td>
                            <td className="py-3.5 px-4">
                              <p className="font-semibold text-[#173B63]">{app.fullName}</p>
                              <p className="text-xs text-[#173B63]/65 tabular-nums">{app.whatsappNumber}</p>
                            </td>
                            <td className="py-3.5 px-4 text-[#173B63]/80">{app.courseTitle}</td>
                            <td className="py-3.5 px-4 text-[#173B63]/75">
                              {app.studyMode} · {app.city}
                            </td>
                            <td className="py-3.5 px-4">
                              <select
                                aria-label={`Status for ${app.fullName}`}
                                value={app.status}
                                onChange={(e) => {
                                  updateAdmissionStatus(app.id, e.target.value as AdmissionStatus);
                                  notify(`Updated ${app.fullName}'s status to ${e.target.value}.`);
                                }}
                                className="px-2.5 py-1.5 rounded-lg bg-[#F5F9FD] border border-[#DCEBFA] text-xs font-semibold text-[#173B63]"
                              >
                                <option value="Pending Review">Pending Review</option>
                                <option value="Contacted">Contacted</option>
                                <option value="Enrolled">Enrolled</option>
                                <option value="Archived">Archived</option>
                              </select>
                            </td>
                            <td className="py-3.5 px-6">
                              <div className="flex items-center justify-end gap-2">
                                <button
                                  type="button"
                                  onClick={() => setViewingAdmission(app)}
                                  className="px-3 py-1.5 rounded-lg bg-[#EAF5FF] text-xs font-semibold text-[#173B63] hover:bg-[#1677D2] hover:text-white transition-colors"
                                >
                                  Inspect
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    deleteAdmission(app.id);
                                    notify('Removed application from local list.');
                                  }}
                                  aria-label={`Delete ${app.fullName}`}
                                  className="p-2 rounded-lg bg-red-50 border border-red-200 text-red-700 hover:bg-red-100"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* SUCCESS STORIES MANAGEMENT */}
          {activeTab === 'stories' && (
            <div className="space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h1 className="font-display font-bold text-2xl text-[#173B63]">
                    Success Stories Management
                  </h1>
                  <p className="text-sm text-[#173B63]/70">
                    Manage alumni highlights displayed on the Success Stories page.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={openNewStoryModal}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#1677D2] text-white text-sm font-semibold hover:bg-[#1362B0] w-fit"
                >
                  <Plus className="w-4 h-4" />
                  Add Success Story
                </button>
              </div>

              {stories.length === 0 ? (
                <div className="rounded-2xl bg-white border border-[#DCEBFA] p-10 text-center text-sm text-[#173B63]/65">
                  No student success stories in local state. Click “Add Success Story” to create one.
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {stories.map((story) => (
                    <div
                      key={story.id}
                      className="rounded-2xl bg-white border border-[#DCEBFA] p-5 flex flex-col justify-between gap-4"
                    >
                      <div className="space-y-2">
                        <div className="flex items-center justify-between gap-2">
                          <h3 className="font-display font-bold text-lg text-[#173B63]">
                            {story.studentName}
                          </h3>
                          <span
                            className={`text-xs font-semibold ${
                              story.published ? 'text-emerald-700' : 'text-amber-700'
                            }`}
                          >
                            {story.published ? 'Published' : 'Unpublished'}
                          </span>
                        </div>
                        <p className="text-xs font-medium text-[#1677D2]">
                          {story.courseCompleted} · {story.cohort}
                        </p>
                        <p className="text-sm text-[#173B63]/80">{story.achievement}</p>
                      </div>
                      <div className="flex items-center justify-end gap-2 pt-3 border-t border-[#EAF5FF]">
                        <button
                          type="button"
                          onClick={() => {
                            updateStory(story.id, { published: !story.published });
                            notify('Updated story visibility.');
                          }}
                          className="px-3 py-1.5 rounded-lg bg-[#F5F9FD] border border-[#DCEBFA] text-xs font-semibold text-[#173B63]"
                        >
                          {story.published ? 'Unpublish' : 'Publish'}
                        </button>
                        <button
                          type="button"
                          onClick={() => openEditStoryModal(story)}
                          className="px-3 py-1.5 rounded-lg bg-[#EAF5FF] text-xs font-semibold text-[#173B63]"
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            deleteStory(story.id);
                            notify('Deleted story from local state.');
                          }}
                          className="px-3 py-1.5 rounded-lg bg-red-50 border border-red-200 text-xs font-semibold text-red-700"
                        >
                          Delete
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* STUDENT PROJECTS MANAGEMENT */}
          {activeTab === 'projects' && (
            <div className="space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h1 className="font-display font-bold text-2xl text-[#173B63]">
                    Student Projects Management
                  </h1>
                  <p className="text-sm text-[#173B63]/70">
                    Curate portfolio websites shown to prospective learners.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={openNewProjectModal}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#1677D2] text-white text-sm font-semibold hover:bg-[#1362B0] w-fit"
                >
                  <Plus className="w-4 h-4" />
                  Add Student Project
                </button>
              </div>

              <div className="rounded-2xl bg-white border border-[#DCEBFA] overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="bg-[#F5F9FD] text-xs text-[#173B63]/70 border-b border-[#DCEBFA]">
                      <tr>
                        <th className="py-3.5 px-6 font-semibold">Project Title</th>
                        <th className="py-3.5 px-4 font-semibold">Student</th>
                        <th className="py-3.5 px-4 font-semibold">Category</th>
                        <th className="py-3.5 px-4 font-semibold">Status</th>
                        <th className="py-3.5 px-6 font-semibold text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#EAF5FF]">
                      {projects.length === 0 ? (
                        <tr>
                          <td colSpan={5} className="py-10 text-center text-sm text-[#173B63]/65">
                            No student projects in local state. Click “Add Student Project” to add one.
                          </td>
                        </tr>
                      ) : (
                        projects.map((project) => (
                          <tr key={project.id} className="hover:bg-[#F5F9FD]/60">
                            <td className="py-3.5 px-6 font-semibold text-[#173B63]">{project.title}</td>
                            <td className="py-3.5 px-4 text-[#173B63]/75">{project.studentAuthor}</td>
                            <td className="py-3.5 px-4 text-[#173B63]/75">{project.category}</td>
                            <td className="py-3.5 px-4">
                              <span
                                className={`text-xs font-semibold ${
                                  project.published ? 'text-emerald-700' : 'text-amber-700'
                                }`}
                              >
                                {project.published ? 'Published' : 'Unpublished'}
                              </span>
                            </td>
                            <td className="py-3.5 px-6">
                              <div className="flex items-center justify-end gap-2">
                                <button
                                  type="button"
                                  onClick={() => {
                                    updateProject(project.id, { published: !project.published });
                                    notify('Project visibility updated.');
                                  }}
                                  className="px-2.5 py-1.5 rounded-lg bg-[#F5F9FD] border border-[#DCEBFA] text-xs font-medium text-[#173B63]"
                                >
                                  {project.published ? 'Unpublish' : 'Publish'}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => openEditProjectModal(project)}
                                  className="p-2 rounded-lg bg-[#F5F9FD] border border-[#DCEBFA] text-[#173B63]"
                                  aria-label={`Edit ${project.title}`}
                                >
                                  <Edit3 className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    deleteProject(project.id);
                                    notify('Removed project from local state.');
                                  }}
                                  className="p-2 rounded-lg bg-red-50 border border-red-200 text-red-700"
                                  aria-label={`Delete ${project.title}`}
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* REVIEWS MANAGEMENT */}
          {activeTab === 'reviews' && (
            <div className="space-y-6">
              <div>
                <h1 className="font-display font-bold text-2xl text-[#173B63]">
                  Reviews Moderation
                </h1>
                <p className="text-sm text-[#173B63]/70">
                  Publish, hide, or remove student reviews in local session state.
                </p>
              </div>

              {reviews.length === 0 ? (
                <div className="rounded-2xl bg-white border border-[#DCEBFA] p-10 text-center text-sm text-[#173B63]/65">
                  No student reviews remaining in local state.
                </div>
              ) : (
                <div className="space-y-4">
                  {reviews.map((rev) => (
                    <div
                      key={rev.id}
                      className="rounded-2xl bg-white border border-[#DCEBFA] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                    >
                      <div className="space-y-1.5 max-w-2xl">
                        <div className="flex flex-wrap items-center gap-3">
                          <span className="font-display font-bold text-base text-[#173B63]">
                            {rev.studentName}
                          </span>
                          <StarRating rating={rev.rating} />
                          <span
                            className={`text-xs font-semibold ${
                              rev.published ? 'text-emerald-700' : 'text-amber-700'
                            }`}
                          >
                            {rev.published ? 'Published' : 'Hidden'}
                          </span>
                        </div>
                        <p className="text-sm text-[#173B63]/80">“{rev.reviewText}”</p>
                        <p className="text-xs text-[#173B63]/60">
                          {rev.courseName} · {rev.reviewDate}
                        </p>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => {
                            updateReview(rev.id, { published: !rev.published });
                            notify('Review publication state updated.');
                          }}
                          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#F5F9FD] border border-[#DCEBFA] text-xs font-semibold text-[#173B63] hover:bg-[#EAF5FF]"
                        >
                          {rev.published ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                          {rev.published ? 'Unpublish' : 'Publish'}
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            deleteReview(rev.id);
                            notify('Review deleted from local state.');
                          }}
                          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-red-50 border border-red-200 text-xs font-semibold text-red-700 hover:bg-red-100"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          Delete
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* WEBSITE SETTINGS */}
          {activeTab === 'settings' && (
            <div className="max-w-2xl space-y-6">
              <div>
                <h1 className="font-display font-bold text-2xl text-[#173B63]">
                  Website Settings UI
                </h1>
                <p className="text-sm text-[#173B63]/70">
                  Update configurable contact placeholders and academy branding across the frontend preview.
                </p>
              </div>

              <form
                onSubmit={saveSettings}
                className="rounded-2xl bg-white border border-[#DCEBFA] p-6 sm:p-8 space-y-4"
              >
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-semibold text-[#173B63] mb-1.5">
                      Academy Name
                    </label>
                    <input
                      type="text"
                      value={settingsForm.academyName}
                      onChange={(e) =>
                        setSettingsForm((prev) => ({ ...prev, academyName: e.target.value }))
                      }
                      className="w-full px-3.5 py-2.5 rounded-xl bg-[#F5F9FD] border border-[#DCEBFA] text-sm text-[#173B63]"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-semibold text-[#173B63] mb-1.5">
                      Tagline
                    </label>
                    <input
                      type="text"
                      value={settingsForm.tagline}
                      onChange={(e) =>
                        setSettingsForm((prev) => ({ ...prev, tagline: e.target.value }))
                      }
                      className="w-full px-3.5 py-2.5 rounded-xl bg-[#F5F9FD] border border-[#DCEBFA] text-sm text-[#173B63]"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-semibold text-[#173B63] mb-1.5">
                      Academy Email
                    </label>
                    <input
                      type="email"
                      value={settingsForm.email}
                      onChange={(e) =>
                        setSettingsForm((prev) => ({ ...prev, email: e.target.value }))
                      }
                      className="w-full px-3.5 py-2.5 rounded-xl bg-[#F5F9FD] border border-[#DCEBFA] text-sm text-[#173B63]"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-semibold text-[#173B63] mb-1.5">
                      Phone Number Placeholder
                    </label>
                    <input
                      type="text"
                      value={settingsForm.phonePlaceholder}
                      onChange={(e) =>
                        setSettingsForm((prev) => ({ ...prev, phonePlaceholder: e.target.value }))
                      }
                      className="w-full px-3.5 py-2.5 rounded-xl bg-[#F5F9FD] border border-[#DCEBFA] text-sm text-[#173B63]"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-semibold text-[#173B63] mb-1.5">
                      WhatsApp Chat Number (Digits)
                    </label>
                    <input
                      type="text"
                      value={settingsForm.whatsappNumber}
                      onChange={(e) =>
                        setSettingsForm((prev) => ({ ...prev, whatsappNumber: e.target.value }))
                      }
                      className="w-full px-3.5 py-2.5 rounded-xl bg-[#F5F9FD] border border-[#DCEBFA] text-sm text-[#173B63] font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-semibold text-[#173B63] mb-1.5">
                      Office Hours
                    </label>
                    <input
                      type="text"
                      value={settingsForm.officeHours}
                      onChange={(e) =>
                        setSettingsForm((prev) => ({ ...prev, officeHours: e.target.value }))
                      }
                      className="w-full px-3.5 py-2.5 rounded-xl bg-[#F5F9FD] border border-[#DCEBFA] text-sm text-[#173B63]"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-semibold text-[#173B63] mb-1.5">
                    Campus Address Placeholder
                  </label>
                  <input
                    type="text"
                    value={settingsForm.addressPlaceholder}
                    onChange={(e) =>
                      setSettingsForm((prev) => ({ ...prev, addressPlaceholder: e.target.value }))
                    }
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#F5F9FD] border border-[#DCEBFA] text-sm text-[#173B63]"
                  />
                </div>

                <div className="pt-2">
                  <button
                    type="submit"
                    className="px-6 py-2.5 rounded-xl bg-[#1677D2] text-white text-sm font-semibold hover:bg-[#1362B0] transition-colors"
                  >
                    Save Settings Preview
                  </button>
                </div>
              </form>
            </div>
          )}
        </main>
      </div>

      {/* COURSE MODAL */}
      {(creatingCourse || editingCourse) && (
        <div
          className="fixed inset-0 z-50 bg-[#173B63]/50 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          onClick={() => {
            setCreatingCourse(false);
            setEditingCourse(null);
          }}
        >
          <div
            className="bg-white rounded-2xl border border-[#DCEBFA] max-w-lg w-full p-6 space-y-5 shadow-xl max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h2 className="font-display font-bold text-xl text-[#173B63]">
                {editingCourse ? 'Edit Course' : 'Add New Course'}
              </h2>
              <button
                type="button"
                onClick={() => {
                  setCreatingCourse(false);
                  setEditingCourse(null);
                }}
                className="p-1.5 rounded-lg bg-[#F5F9FD] text-[#173B63]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={saveCourseForm} className="space-y-4">
              <div>
                <label className="block text-sm font-semibold text-[#173B63] mb-1">Course Title *</label>
                <input
                  type="text"
                  required
                  value={courseForm.title}
                  onChange={(e) => setCourseForm((p) => ({ ...p, title: e.target.value }))}
                  className="w-full px-3.5 py-2 rounded-xl bg-[#F5F9FD] border border-[#DCEBFA] text-sm"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-semibold text-[#173B63] mb-1">Category</label>
                  <select
                    value={courseForm.category}
                    onChange={(e) =>
                      setCourseForm((p) => ({ ...p, category: e.target.value as CourseCategory }))
                    }
                    className="w-full px-3 py-2 rounded-xl bg-[#F5F9FD] border border-[#DCEBFA] text-sm"
                  >
                    <option value="Web Development">Web Development</option>
                    <option value="UI/UX & Graphic Design">UI/UX & Graphic Design</option>
                    <option value="E-commerce">E-commerce</option>
                    <option value="Digital Marketing">Digital Marketing</option>
                    <option value="Office & Freelancing">Office & Freelancing</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-semibold text-[#173B63] mb-1">Level</label>
                  <select
                    value={courseForm.level}
                    onChange={(e) =>
                      setCourseForm((p) => ({ ...p, level: e.target.value as CourseLevel }))
                    }
                    className="w-full px-3 py-2 rounded-xl bg-[#F5F9FD] border border-[#DCEBFA] text-sm"
                  >
                    <option value="Beginner">Beginner</option>
                    <option value="Intermediate">Intermediate</option>
                    <option value="Advanced">Advanced</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-semibold text-[#173B63] mb-1">Duration</label>
                  <input
                    type="text"
                    value={courseForm.duration}
                    onChange={(e) => setCourseForm((p) => ({ ...p, duration: e.target.value }))}
                    className="w-full px-3.5 py-2 rounded-xl bg-[#F5F9FD] border border-[#DCEBFA] text-sm"
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-[#173B63] mb-1">Fee</label>
                  <input
                    type="text"
                    value={courseForm.fee}
                    onChange={(e) => setCourseForm((p) => ({ ...p, fee: e.target.value }))}
                    className="w-full px-3.5 py-2 rounded-xl bg-[#F5F9FD] border border-[#DCEBFA] text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-semibold text-[#173B63] mb-1">Short Description</label>
                <textarea
                  rows={3}
                  value={courseForm.shortDescription}
                  onChange={(e) =>
                    setCourseForm((p) => ({ ...p, shortDescription: e.target.value }))
                  }
                  className="w-full px-3.5 py-2 rounded-xl bg-[#F5F9FD] border border-[#DCEBFA] text-sm"
                />
              </div>

              <label className="flex items-center gap-2 text-sm text-[#173B63]">
                <input
                  type="checkbox"
                  checked={courseForm.published}
                  onChange={(e) => setCourseForm((p) => ({ ...p, published: e.target.checked }))}
                />
                Published on public website
              </label>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setCreatingCourse(false);
                    setEditingCourse(null);
                  }}
                  className="px-4 py-2 rounded-xl bg-[#F5F9FD] text-sm font-semibold text-[#173B63]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-[#1677D2] text-white text-sm font-semibold"
                >
                  Save Course
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* STORY MODAL */}
      {(creatingStory || editingStory) && (
        <div
          className="fixed inset-0 z-50 bg-[#173B63]/50 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          onClick={() => {
            setCreatingStory(false);
            setEditingStory(null);
          }}
        >
          <div
            className="bg-white rounded-2xl border border-[#DCEBFA] max-w-lg w-full p-6 space-y-5 shadow-xl max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h2 className="font-display font-bold text-xl text-[#173B63]">
                {editingStory ? 'Edit Success Story' : 'Add Success Story'}
              </h2>
              <button
                type="button"
                onClick={() => {
                  setCreatingStory(false);
                  setEditingStory(null);
                }}
                className="p-1.5 rounded-lg bg-[#F5F9FD] text-[#173B63]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={saveStoryForm} className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-semibold text-[#173B63] mb-1">Student Name *</label>
                  <input
                    type="text"
                    required
                    value={storyForm.studentName}
                    onChange={(e) => setStoryForm((p) => ({ ...p, studentName: e.target.value }))}
                    className="w-full px-3.5 py-2 rounded-xl bg-[#F5F9FD] border border-[#DCEBFA] text-sm"
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-[#173B63] mb-1">Cohort</label>
                  <input
                    type="text"
                    value={storyForm.cohort}
                    onChange={(e) => setStoryForm((p) => ({ ...p, cohort: e.target.value }))}
                    className="w-full px-3.5 py-2 rounded-xl bg-[#F5F9FD] border border-[#DCEBFA] text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-semibold text-[#173B63] mb-1">Course Completed</label>
                <input
                  type="text"
                  value={storyForm.courseCompleted}
                  onChange={(e) => setStoryForm((p) => ({ ...p, courseCompleted: e.target.value }))}
                  className="w-full px-3.5 py-2 rounded-xl bg-[#F5F9FD] border border-[#DCEBFA] text-sm"
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-[#173B63] mb-1">Current Role</label>
                <input
                  type="text"
                  value={storyForm.currentRole}
                  onChange={(e) => setStoryForm((p) => ({ ...p, currentRole: e.target.value }))}
                  className="w-full px-3.5 py-2 rounded-xl bg-[#F5F9FD] border border-[#DCEBFA] text-sm"
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-[#173B63] mb-1">Achievement</label>
                <input
                  type="text"
                  value={storyForm.achievement}
                  onChange={(e) => setStoryForm((p) => ({ ...p, achievement: e.target.value }))}
                  className="w-full px-3.5 py-2 rounded-xl bg-[#F5F9FD] border border-[#DCEBFA] text-sm"
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-[#173B63] mb-1">Testimonial</label>
                <textarea
                  rows={3}
                  value={storyForm.shortTestimonial}
                  onChange={(e) =>
                    setStoryForm((p) => ({ ...p, shortTestimonial: e.target.value }))
                  }
                  className="w-full px-3.5 py-2 rounded-xl bg-[#F5F9FD] border border-[#DCEBFA] text-sm"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setCreatingStory(false);
                    setEditingStory(null);
                  }}
                  className="px-4 py-2 rounded-xl bg-[#F5F9FD] text-sm font-semibold text-[#173B63]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-[#1677D2] text-white text-sm font-semibold"
                >
                  Save Story
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* PROJECT MODAL */}
      {(creatingProject || editingProject) && (
        <div
          className="fixed inset-0 z-50 bg-[#173B63]/50 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          onClick={() => {
            setCreatingProject(false);
            setEditingProject(null);
          }}
        >
          <div
            className="bg-white rounded-2xl border border-[#DCEBFA] max-w-lg w-full p-6 space-y-5 shadow-xl max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h2 className="font-display font-bold text-xl text-[#173B63]">
                {editingProject ? 'Edit Student Project' : 'Add Student Project'}
              </h2>
              <button
                type="button"
                onClick={() => {
                  setCreatingProject(false);
                  setEditingProject(null);
                }}
                className="p-1.5 rounded-lg bg-[#F5F9FD] text-[#173B63]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={saveProjectForm} className="space-y-4">
              <div>
                <label className="block text-sm font-semibold text-[#173B63] mb-1">Project Title *</label>
                <input
                  type="text"
                  required
                  value={projectForm.title}
                  onChange={(e) => setProjectForm((p) => ({ ...p, title: e.target.value }))}
                  className="w-full px-3.5 py-2 rounded-xl bg-[#F5F9FD] border border-[#DCEBFA] text-sm"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-semibold text-[#173B63] mb-1">Student Author</label>
                  <input
                    type="text"
                    value={projectForm.studentAuthor}
                    onChange={(e) =>
                      setProjectForm((p) => ({ ...p, studentAuthor: e.target.value }))
                    }
                    className="w-full px-3.5 py-2 rounded-xl bg-[#F5F9FD] border border-[#DCEBFA] text-sm"
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-[#173B63] mb-1">Category</label>
                  <select
                    value={projectForm.category}
                    onChange={(e) =>
                      setProjectForm((p) => ({
                        ...p,
                        category: e.target.value as ProjectCategory,
                      }))
                    }
                    className="w-full px-3 py-2 rounded-xl bg-[#F5F9FD] border border-[#DCEBFA] text-sm"
                  >
                    <option value="Web Development">Web Development</option>
                    <option value="E-commerce">E-commerce</option>
                    <option value="Business Websites">Business Websites</option>
                    <option value="Portfolio Websites">Portfolio Websites</option>
                    <option value="Other Projects">Other Projects</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-sm font-semibold text-[#173B63] mb-1">
                  Technologies (Comma-separated)
                </label>
                <input
                  type="text"
                  value={projectForm.technologiesText}
                  onChange={(e) =>
                    setProjectForm((p) => ({ ...p, technologiesText: e.target.value }))
                  }
                  className="w-full px-3.5 py-2 rounded-xl bg-[#F5F9FD] border border-[#DCEBFA] text-sm"
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-[#173B63] mb-1">Description</label>
                <textarea
                  rows={3}
                  value={projectForm.description}
                  onChange={(e) => setProjectForm((p) => ({ ...p, description: e.target.value }))}
                  className="w-full px-3.5 py-2 rounded-xl bg-[#F5F9FD] border border-[#DCEBFA] text-sm"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setCreatingProject(false);
                    setEditingProject(null);
                  }}
                  className="px-4 py-2 rounded-xl bg-[#F5F9FD] text-sm font-semibold text-[#173B63]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-[#1677D2] text-white text-sm font-semibold"
                >
                  Save Project
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ADMISSION INSPECT MODAL */}
      {viewingAdmission && (
        <div
          className="fixed inset-0 z-50 bg-[#173B63]/50 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          onClick={() => setViewingAdmission(null)}
        >
          <div
            className="bg-white rounded-2xl border border-[#DCEBFA] max-w-lg w-full p-6 space-y-4 shadow-xl max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <div>
                <p className="font-mono text-xs text-[#1677D2]">{viewingAdmission.referenceCode}</p>
                <h2 className="font-display font-bold text-xl text-[#173B63]">
                  {viewingAdmission.fullName}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setViewingAdmission(null)}
                className="p-1.5 rounded-lg bg-[#F5F9FD] text-[#173B63]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <dl className="grid grid-cols-2 gap-3 text-sm bg-[#F5F9FD] border border-[#DCEBFA] rounded-xl p-4">
              <div>
                <dt className="text-xs text-[#173B63]/65">Father’s Name</dt>
                <dd className="font-semibold text-[#173B63]">{viewingAdmission.fatherName}</dd>
              </div>
              <div>
                <dt className="text-xs text-[#173B63]/65">WhatsApp</dt>
                <dd className="font-semibold text-[#173B63] tabular-nums">{viewingAdmission.whatsappNumber}</dd>
              </div>
              <div>
                <dt className="text-xs text-[#173B63]/65">Email</dt>
                <dd className="font-semibold text-[#173B63] break-all">{viewingAdmission.email}</dd>
              </div>
              <div>
                <dt className="text-xs text-[#173B63]/65">City</dt>
                <dd className="font-semibold text-[#173B63]">{viewingAdmission.city}</dd>
              </div>
              <div>
                <dt className="text-xs text-[#173B63]/65">Course</dt>
                <dd className="font-semibold text-[#1677D2]">{viewingAdmission.courseTitle}</dd>
              </div>
              <div>
                <dt className="text-xs text-[#173B63]/65">Qualification</dt>
                <dd className="font-semibold text-[#173B63]">{viewingAdmission.educationQualification}</dd>
              </div>
              <div>
                <dt className="text-xs text-[#173B63]/65">Preferred Timing</dt>
                <dd className="font-semibold text-[#173B63]">{viewingAdmission.preferredTiming}</dd>
              </div>
              <div>
                <dt className="text-xs text-[#173B63]/65">Study Mode</dt>
                <dd className="font-semibold text-[#173B63]">{viewingAdmission.studyMode}</dd>
              </div>
            </dl>

            {viewingAdmission.additionalMessage && (
              <div className="text-sm text-[#173B63]/80">
                <p className="text-xs font-semibold text-[#173B63]/65 mb-1">Applicant Note</p>
                <p>{viewingAdmission.additionalMessage}</p>
              </div>
            )}

            <div className="flex justify-end pt-2">
              <button
                type="button"
                onClick={() => setViewingAdmission(null)}
                className="px-4 py-2 rounded-xl bg-[#1677D2] text-white text-sm font-semibold"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
