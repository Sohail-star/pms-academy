import {
  AlertCircle,
  Award,
  BookOpen,
  Building2,
  Check,
  CheckCircle2,
  ChevronDown,
  ClipboardList,
  Code2,
  Download,
  Edit3,
  ExternalLink,
  Eye,
  EyeOff,
  Home,
  Images,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquare,
  PhoneCall,
  Plus,
  Search,
  Settings,
  ShieldCheck,
  SlidersHorizontal,
  Star,
  Tag,
  Trash2,
  Upload,
  Users,
  X,
} from 'lucide-react';
import { FormEvent, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AcademyLogo, StudentAvatar } from '../components/AcademyVisuals';
import { StarRating } from '../components/PageHeader';
import { ThemeToggleSwitch } from '../components/ThemeToggleSwitch';
import {
  AdminAboutTab,
  AdminContactTab,
  AdminGalleryTab,
  AdminHomepageTab,
  AdminWebsiteSettingsTab,
} from '../components/admin/AdminCmsAndSettingsTabs';
import { AdminWebsiteControlsTab } from '../components/admin/AdminWebsiteControlsTab';
import { useAcademy } from '../context/AcademyContext';
import { uploadAdminImage } from '../lib/api';
import {
  AdmissionApplication,
  AdmissionStatus,
  Course,
  CourseCategory,
  CourseLevel,
  ProjectCategory,
  ReviewModerationStatus,
  StudentProject,
  StudentReview,
  SuccessStory,
} from '../types/academy';

type AdminTab =
  | 'overview'
  | 'courses'
  | 'admissions'
  | 'students'
  | 'stories'
  | 'projects'
  | 'reviews'
  | 'gallery'
  | 'homepage'
  | 'about'
  | 'contact'
  | 'controls'
  | 'settings';

const TAB_ITEMS: { id: AdminTab; label: string; icon: typeof LayoutDashboard }[] = [
  { id: 'overview', label: 'Dashboard Overview', icon: LayoutDashboard },
  { id: 'courses', label: 'Course Management', icon: BookOpen },
  { id: 'admissions', label: 'Admissions', icon: ClipboardList },
  { id: 'students', label: 'Student Records', icon: Users },
  { id: 'stories', label: 'Success Stories', icon: Award },
  { id: 'projects', label: 'Student Projects', icon: Code2 },
  { id: 'reviews', label: 'Reviews Moderation', icon: MessageSquare },
  { id: 'gallery', label: 'Gallery Management', icon: Images },
  { id: 'homepage', label: 'Homepage Content', icon: Home },
  { id: 'about', label: 'About Us Content', icon: Building2 },
  { id: 'contact', label: 'Contact Settings', icon: PhoneCall },
  { id: 'controls', label: 'Website Controls', icon: SlidersHorizontal },
  { id: 'settings', label: 'Website Settings', icon: Settings },
];

export function AdminDashboardPage() {
  const navigate = useNavigate();
  const {
    courses,
    stories,
    projects,
    reviews,
    admissions,
    gallery,
    contactInquiries,
    siteSettings,
    adminAuth,
    refreshAdminData,
    logoutAdmin,
    addCourse,
    updateCourse,
    deleteCourse,
    addStory,
    updateStory,
    deleteStory,
    addProject,
    updateProject,
    deleteProject,
    moderateReview,
    updateReview,
    deleteReview,
    updateAdmissionStatus,
    deleteAdmission,
    updateSiteSettings,
  } = useAcademy();

  const [authReady, setAuthReady] = useState(false);
  const [activeTab, setActiveTab] = useState<AdminTab>('overview');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [toast, setToast] = useState<{ text: string; isError: boolean } | null>(null);

  // Filters & Category Manager
  const [courseSearch, setCourseSearch] = useState('');
  const [showCategoryManager, setShowCategoryManager] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState('');
  const [savingCategories, setSavingCategories] = useState(false);
  const [admissionFilter, setAdmissionFilter] = useState<'All' | AdmissionStatus>('All');
  const [studentSearch, setStudentSearch] = useState('');
  const [studentModeFilter, setStudentModeFilter] = useState<'All' | 'Online' | 'Physical'>('All');
  const [studentStatusFilter, setStudentStatusFilter] = useState<'Enrolled & Approved' | 'All'>(
    'Enrolled & Approved'
  );
  const [reviewFilter, setReviewFilter] = useState<'all' | ReviewModerationStatus>('all');

  // Modals
  const [editingCourse, setEditingCourse] = useState<Course | null>(null);
  const [creatingCourse, setCreatingCourse] = useState(false);
  const [uploadingCourseImage, setUploadingCourseImage] = useState(false);
  const [viewingAdmission, setViewingAdmission] = useState<AdmissionApplication | null>(null);
  const [adminNoteDraft, setAdminNoteDraft] = useState('');
  const [editingStory, setEditingStory] = useState<SuccessStory | null>(null);
  const [creatingStory, setCreatingStory] = useState(false);
  const [uploadingStoryPhoto, setUploadingStoryPhoto] = useState(false);
  const [editingProject, setEditingProject] = useState<StudentProject | null>(null);
  const [creatingProject, setCreatingProject] = useState(false);
  const [uploadingScreenshot, setUploadingScreenshot] = useState(false);
  const [editingReview, setEditingReview] = useState<StudentReview | null>(null);

  // Course Form State
  const [courseForm, setCourseForm] = useState<{
    title: string;
    category: CourseCategory;
    duration: string;
    fee: string;
    level: CourseLevel;
    schedule: string;
    format: Course['format'];
    visualTheme: Course['visualTheme'];
    imageUrl: string;
    shortDescription: string;
    fullDescription: string;
    outcomesText: string;
    curriculum: { module: string; topicsText: string }[];
    featured: boolean;
    published: boolean;
  }>({
    title: '',
    category: 'Web Development',
    duration: '12 Weeks',
    fee: 'PKR 22,000',
    level: 'Beginner',
    schedule: 'Mon / Wed / Fri · Evening Batch',
    format: 'Online & On-Campus',
    visualTheme: 'fullstack',
    imageUrl: '',
    shortDescription: '',
    fullDescription: '',
    outcomesText: 'Complete real portfolio projects\nMaster modern tools and workflows',
    curriculum: [
      {
        module: '01. Core Foundations & Lab Practice',
        topicsText: 'Structured Fundamentals, Weekly Assignments, Capstone Project',
      },
    ],
    featured: false,
    published: true,
  });

  // Story Form State
  const [storyForm, setStoryForm] = useState<{
    studentName: string;
    courseCompleted: string;
    cohort: string;
    currentRole: string;
    achievement: string;
    shortTestimonial: string;
    fullStory: string;
    beforeText: string;
    outcomeText: string;
    photoUrl: string;
    avatarTone: SuccessStory['avatarTone'];
    featured: boolean;
    published: boolean;
  }>({
    studentName: '',
    courseCompleted: '',
    cohort: 'Batch 2026',
    currentRole: '',
    achievement: '',
    shortTestimonial: '',
    fullStory: '',
    beforeText: '',
    outcomeText: '',
    photoUrl: '',
    avatarTone: 'blue',
    featured: false,
    published: true,
  });

  // Project Form State
  const [projectForm, setProjectForm] = useState<{
    title: string;
    studentAuthor: string;
    category: ProjectCategory;
    description: string;
    technologiesText: string;
    highlightsText: string;
    visualScheme: StudentProject['visualScheme'];
    liveUrl: string;
    githubUrl: string;
    screenshotUrl: string;
    featured: boolean;
    published: boolean;
  }>({
    title: '',
    studentAuthor: '',
    category: 'Web Development',
    description: '',
    technologiesText: 'React, TypeScript, Tailwind CSS',
    highlightsText: 'Responsive desktop & mobile layout\nClean UI components',
    visualScheme: 'saas',
    liveUrl: 'https://example.com/demo',
    githubUrl: '',
    screenshotUrl: '',
    featured: false,
    published: true,
  });

  // Review Edit Form State
  const [reviewForm, setReviewForm] = useState<{
    studentName: string;
    courseName: string;
    rating: number;
    reviewDate: string;
    reviewText: string;
    status: ReviewModerationStatus;
    published: boolean;
    featured: boolean;
  }>({
    studentName: '',
    courseName: '',
    rating: 5,
    reviewDate: '',
    reviewText: '',
    status: 'approved',
    published: true,
    featured: false,
  });

  const toastTimerRef = useRef<number | null>(null);
  const profileMenuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    let active = true;
    async function verifyAndLoad() {
      try {
        await refreshAdminData();
        if (active) setAuthReady(true);
      } catch {
        if (active) navigate('/admin/login', { replace: true });
      }
    }
    void verifyAndLoad();
    return () => {
      active = false;
    };
  }, [navigate, refreshAdminData]);

  useEffect(() => {
    if (viewingAdmission) {
      setAdminNoteDraft(viewingAdmission.adminNotes || '');
    }
  }, [viewingAdmission]);

  useEffect(() => {
    if (!profileMenuOpen) return;
    const handleOutside = (e: MouseEvent) => {
      if (profileMenuRef.current && !profileMenuRef.current.contains(e.target as Node)) {
        setProfileMenuOpen(false);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setProfileMenuOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    window.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      window.removeEventListener('keydown', handleEsc);
    };
  }, [profileMenuOpen]);

  useEffect(() => {
    const anyModalOpen =
      creatingCourse ||
      !!editingCourse ||
      !!viewingAdmission ||
      creatingStory ||
      !!editingStory ||
      creatingProject ||
      !!editingProject ||
      !!editingReview;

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
        setEditingReview(null);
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
    editingReview,
  ]);

  const notify = (text: string, isError = false) => {
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    setToast({ text, isError });
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null);
      toastTimerRef.current = null;
    }, 3600);
  };

  const handleLogout = async () => {
    await logoutAdmin();
    navigate('/admin/login', { replace: true });
  };

  // Course Category Handlers
  const availableCategories = useMemo(() => {
    const list = [...siteSettings.courseCategories];
    if (courseForm.category && !list.includes(courseForm.category)) {
      list.push(courseForm.category);
    }
    return list;
  }, [siteSettings.courseCategories, courseForm.category]);

  const handleAddCategory = async (e: FormEvent) => {
    e.preventDefault();
    const cleaned = newCategoryName.trim();
    if (!cleaned) return;
    if (siteSettings.courseCategories.some((c) => c.toLowerCase() === cleaned.toLowerCase())) {
      notify('This course category already exists.', true);
      return;
    }
    setSavingCategories(true);
    try {
      await updateSiteSettings({
        ...siteSettings,
        courseCategories: [...siteSettings.courseCategories, cleaned],
      });
      setNewCategoryName('');
      notify(`Added category "${cleaned}".`);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Unable to add category.', true);
    } finally {
      setSavingCategories(false);
    }
  };

  const handleDeleteCategory = async (categoryName: string) => {
    if (siteSettings.courseCategories.length <= 1) {
      notify('At least one course category must remain.', true);
      return;
    }
    setSavingCategories(true);
    try {
      await updateSiteSettings({
        ...siteSettings,
        courseCategories: siteSettings.courseCategories.filter((c) => c !== categoryName),
      });
      notify(`Removed category "${categoryName}".`);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Unable to remove category.', true);
    } finally {
      setSavingCategories(false);
    }
  };

  // Course Handlers
  const openNewCourseModal = () => {
    setCourseForm({
      title: '',
      category: siteSettings.courseCategories[0] || 'Web Development',
      duration: '12 Weeks',
      fee: 'PKR 22,000',
      level: 'Beginner',
      schedule: 'Mon / Wed / Fri · Evening Batch',
      format: 'Online & On-Campus',
      visualTheme: 'fullstack',
      imageUrl: '',
      shortDescription: '',
      fullDescription: '',
      outcomesText: 'Complete real portfolio projects\nMaster modern tools and workflows',
      curriculum: [
        {
          module: '01. Core Foundations & Lab Practice',
          topicsText: 'Structured Fundamentals, Weekly Assignments, Capstone Project',
        },
      ],
      featured: false,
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
      schedule: course.schedule,
      format: course.format,
      visualTheme: course.visualTheme || 'fullstack',
      imageUrl: course.imageUrl || '',
      shortDescription: course.shortDescription,
      fullDescription: course.fullDescription,
      outcomesText: course.outcomes.join('\n'),
      curriculum:
        course.curriculum.length > 0
          ? course.curriculum.map((m) => ({
              module: m.module,
              topicsText: m.topics.join(', '),
            }))
          : [{ module: '01. Core Foundations & Lab Practice', topicsText: 'Fundamentals, Weekly Labs' }],
      featured: Boolean(course.featured),
      published: course.published,
    });
    setCreatingCourse(false);
    setEditingCourse(course);
  };

  const handleCourseImageUpload = async (file: File | undefined) => {
    if (!file) return;
    setUploadingCourseImage(true);
    try {
      const url = await uploadAdminImage(file);
      setCourseForm((prev) => ({ ...prev, imageUrl: url }));
      notify('Course thumbnail uploaded.');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to upload course thumbnail.', true);
    } finally {
      setUploadingCourseImage(false);
    }
  };

  const saveCourseForm = async (e: FormEvent) => {
    e.preventDefault();
    if (!courseForm.title.trim()) return;
    const parsedOutcomes = courseForm.outcomesText
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean);
    const parsedCurriculum = courseForm.curriculum
      .map((item) => ({
        module: item.module.trim(),
        topics: item.topicsText
          .split(',')
          .map((t) => t.trim())
          .filter(Boolean),
      }))
      .filter((item) => item.module.length > 0);

    try {
      if (editingCourse) {
        await updateCourse(editingCourse.id, {
          title: courseForm.title.trim(),
          category: courseForm.category,
          duration: courseForm.duration.trim(),
          fee: courseForm.fee.trim(),
          level: courseForm.level,
          schedule: courseForm.schedule.trim(),
          format: courseForm.format,
          visualTheme: courseForm.visualTheme,
          imageUrl: courseForm.imageUrl.trim(),
          shortDescription: courseForm.shortDescription.trim(),
          fullDescription:
            courseForm.fullDescription.trim() ||
            courseForm.shortDescription.trim() ||
            editingCourse.fullDescription,
          outcomes:
            parsedOutcomes.length > 0
              ? parsedOutcomes
              : ['Complete real portfolio projects', 'Master modern tools and workflows'],
          curriculum:
            parsedCurriculum.length > 0
              ? parsedCurriculum
              : [
                  {
                    module: '01. Core Foundations & Lab Practice',
                    topics: ['Structured Fundamentals', 'Weekly Assignments', 'Capstone Project'],
                  },
                ],
          featured: courseForm.featured,
          published: courseForm.published,
        });
        setEditingCourse(null);
        notify('Course updated and saved.');
      } else {
        await addCourse({
          title: courseForm.title.trim(),
          category: courseForm.category,
          duration: courseForm.duration.trim(),
          fee: courseForm.fee.trim(),
          level: courseForm.level,
          shortDescription:
            courseForm.shortDescription.trim() ||
            'Practical mentor-led track with real project deliverables.',
          fullDescription:
            courseForm.fullDescription.trim() ||
            courseForm.shortDescription.trim() ||
            'Practical mentor-led track with weekly portfolio labs and code reviews.',
          schedule: courseForm.schedule.trim() || 'Mon / Wed / Fri · Evening Batch',
          format: courseForm.format,
          visualTheme: courseForm.visualTheme,
          imageUrl: courseForm.imageUrl.trim() || undefined,
          featured: courseForm.featured,
          outcomes:
            parsedOutcomes.length > 0
              ? parsedOutcomes
              : ['Complete real portfolio projects', 'Master modern tools and workflows'],
          curriculum:
            parsedCurriculum.length > 0
              ? parsedCurriculum
              : [
                  {
                    module: '01. Core Foundations & Lab Practice',
                    topics: ['Structured Fundamentals', 'Weekly Assignments', 'Capstone Project'],
                  },
                ],
          published: courseForm.published,
        });
        setCreatingCourse(false);
        notify('New course created and saved.');
      }
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Unable to save course.', true);
    }
  };

  // Story Handlers
  const openNewStoryModal = () => {
    setStoryForm({
      studentName: '',
      courseCompleted: courses[0]?.title || 'Full-Stack Web Development',
      cohort: 'Batch 2026',
      currentRole: '',
      achievement: '',
      shortTestimonial: '',
      fullStory: '',
      beforeText: 'Aspiring learner building foundational skills',
      outcomeText: '',
      photoUrl: '',
      avatarTone: 'blue',
      featured: false,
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
      fullStory: story.fullStory,
      beforeText: story.beforeAfter?.before || '',
      outcomeText: story.beforeAfter?.outcome || '',
      photoUrl: story.photoUrl || '',
      avatarTone: story.avatarTone || 'blue',
      featured: Boolean(story.featured),
      published: story.published,
    });
    setCreatingStory(false);
    setEditingStory(story);
  };

  const handleStoryPhotoUpload = async (file: File | undefined) => {
    if (!file) return;
    setUploadingStoryPhoto(true);
    try {
      const url = await uploadAdminImage(file);
      setStoryForm((prev) => ({ ...prev, photoUrl: url }));
      notify('Student photo uploaded.');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to upload student photo.', true);
    } finally {
      setUploadingStoryPhoto(false);
    }
  };

  const saveStoryForm = async (e: FormEvent) => {
    e.preventDefault();
    if (!storyForm.studentName.trim()) return;
    const payload = {
      studentName: storyForm.studentName.trim(),
      courseCompleted: storyForm.courseCompleted.trim() || 'Full-Stack Web Development',
      cohort: storyForm.cohort.trim() || 'Batch 2026',
      currentRole: storyForm.currentRole.trim() || 'Academy Graduate',
      achievement: storyForm.achievement.trim() || 'Completed capstone project and portfolio',
      shortTestimonial:
        storyForm.shortTestimonial.trim() ||
        'Practical mentorship helped me launch my digital career.',
      fullStory:
        storyForm.fullStory.trim() ||
        storyForm.shortTestimonial.trim() ||
        'Completed structured hands-on modules and built a full portfolio at PMS Academy.',
      beforeAfter: {
        before: storyForm.beforeText.trim() || 'Aspiring learner building foundational skills',
        outcome:
          storyForm.outcomeText.trim() ||
          storyForm.achievement.trim() ||
          'Graduated with completed portfolio projects',
      },
      photoUrl: storyForm.photoUrl.trim(),
      avatarTone: storyForm.avatarTone,
      featured: storyForm.featured,
      published: storyForm.published,
    };

    try {
      if (editingStory) {
        await updateStory(editingStory.id, payload);
        setEditingStory(null);
        notify('Success story updated.');
      } else {
        await addStory(payload);
        setCreatingStory(false);
        notify('Success story created.');
      }
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Unable to save success story.', true);
    }
  };

  // Project Handlers
  const openNewProjectModal = () => {
    setProjectForm({
      title: '',
      studentAuthor: '',
      category: 'Web Development',
      description: '',
      technologiesText: 'React, TypeScript, Tailwind CSS',
      highlightsText: 'Responsive desktop & mobile layout\nClean UI components',
      visualScheme: 'saas',
      liveUrl: '',
      githubUrl: '',
      screenshotUrl: '',
      featured: false,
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
      highlightsText: (project.highlights || []).join('\n'),
      visualScheme: project.visualScheme || 'saas',
      liveUrl: project.liveUrl,
      githubUrl: project.githubUrl || '',
      screenshotUrl: project.screenshotUrl || '',
      featured: Boolean(project.featured),
      published: project.published,
    });
    setCreatingProject(false);
    setEditingProject(project);
  };

  const handleProjectScreenshotUpload = async (file: File | undefined) => {
    if (!file) return;
    setUploadingScreenshot(true);
    try {
      const url = await uploadAdminImage(file);
      setProjectForm((prev) => ({ ...prev, screenshotUrl: url }));
      notify('Project screenshot uploaded.');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to upload screenshot.', true);
    } finally {
      setUploadingScreenshot(false);
    }
  };

  const saveProjectForm = async (e: FormEvent) => {
    e.preventDefault();
    if (!projectForm.title.trim()) return;
    const technologies = projectForm.technologiesText
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean);
    const highlights = projectForm.highlightsText
      .split('\n')
      .map((h) => h.trim())
      .filter(Boolean);

    try {
      if (editingProject) {
        await updateProject(editingProject.id, {
          title: projectForm.title.trim(),
          studentAuthor: projectForm.studentAuthor.trim() || 'PMS Student',
          category: projectForm.category,
          description: projectForm.description.trim(),
          technologies: technologies.length > 0 ? technologies : ['React', 'Tailwind CSS'],
          highlights:
            highlights.length > 0
              ? highlights
              : ['Responsive desktop & mobile layout', 'Clean UI components'],
          visualScheme: projectForm.visualScheme,
          liveUrl: projectForm.liveUrl.trim(),
          githubUrl: projectForm.githubUrl.trim(),
          screenshotUrl: projectForm.screenshotUrl.trim(),
          featured: projectForm.featured,
          published: projectForm.published,
        });
        setEditingProject(null);
        notify('Student project updated.');
      } else {
        await addProject({
          title: projectForm.title.trim(),
          studentAuthor: projectForm.studentAuthor.trim() || 'PMS Student',
          category: projectForm.category,
          description:
            projectForm.description.trim() || 'Responsive student portfolio website project.',
          technologies: technologies.length > 0 ? technologies : ['React', 'Tailwind CSS'],
          liveUrl: projectForm.liveUrl.trim() || 'https://example.com/demo',
          githubUrl: projectForm.githubUrl.trim() || undefined,
          screenshotUrl: projectForm.screenshotUrl.trim() || undefined,
          visualScheme: projectForm.visualScheme,
          highlights:
            highlights.length > 0
              ? highlights
              : ['Responsive desktop & mobile layout', 'Clean UI components'],
          featured: projectForm.featured,
          published: projectForm.published,
        });
        setCreatingProject(false);
        notify('Student project created.');
      }
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Unable to save project.', true);
    }
  };

  // Review Edit Handlers
  const openEditReviewModal = (rev: StudentReview) => {
    setReviewForm({
      studentName: rev.studentName,
      courseName: rev.courseName || '',
      rating: rev.rating,
      reviewDate: rev.reviewDate,
      reviewText: rev.reviewText,
      status: rev.status,
      published: rev.published,
      featured: Boolean(rev.featured),
    });
    setEditingReview(rev);
  };

  const saveReviewForm = async (e: FormEvent) => {
    e.preventDefault();
    if (!editingReview || !reviewForm.studentName.trim() || !reviewForm.reviewText.trim()) return;
    try {
      await updateReview(editingReview.id, {
        studentName: reviewForm.studentName.trim(),
        courseName: reviewForm.courseName.trim(),
        rating: reviewForm.rating,
        reviewDate: reviewForm.reviewDate.trim(),
        reviewText: reviewForm.reviewText.trim(),
        status: reviewForm.status,
        published: reviewForm.published,
        featured: reviewForm.featured,
      });
      setEditingReview(null);
      notify(`Updated review by ${reviewForm.studentName.trim()}.`);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Unable to save review changes.', true);
    }
  };

  const filteredCourses = useMemo(
    () =>
      courses.filter((c) => {
        const q = courseSearch.trim().toLowerCase();
        return (
          !q ||
          c.title.toLowerCase().includes(q) ||
          c.category.toLowerCase().includes(q)
        );
      }),
    [courses, courseSearch]
  );

  const filteredAdmissions = useMemo(
    () =>
      admissions.filter(
        (a) => admissionFilter === 'All' || a.status === admissionFilter
      ),
    [admissions, admissionFilter]
  );

  const filteredStudents = useMemo(() => {
    const q = studentSearch.trim().toLowerCase();
    return admissions.filter((a) => {
      const statusOk =
        studentStatusFilter === 'All' ||
        a.status === 'Enrolled' ||
        a.status === 'Approved';
      const modeOk = studentModeFilter === 'All' || a.studyMode === studentModeFilter;
      const searchOk =
        !q ||
        a.fullName.toLowerCase().includes(q) ||
        a.referenceCode.toLowerCase().includes(q) ||
        a.courseTitle.toLowerCase().includes(q) ||
        a.city.toLowerCase().includes(q);
      return statusOk && modeOk && searchOk;
    });
  }, [admissions, studentSearch, studentModeFilter, studentStatusFilter]);

  const filteredReviews = useMemo(
    () => reviews.filter((r) => reviewFilter === 'all' || r.status === reviewFilter),
    [reviews, reviewFilter]
  );

  const exportStudentsCsv = () => {
    const header = [
      'Reference Code',
      'Full Name',
      'Father Name',
      'WhatsApp',
      'Email',
      'City',
      'Course',
      'Study Mode',
      'Timing',
      'Status',
      'Submitted Date',
    ];
    const escapeCsv = (val: string) => `"${val.replace(/"/g, '""')}"`;
    const rows = filteredStudents.map((s) =>
      [
        s.referenceCode,
        s.fullName,
        s.fatherName,
        s.whatsappNumber,
        s.email,
        s.city,
        s.courseTitle,
        s.studyMode,
        s.preferredTiming,
        s.status,
        s.submittedAt,
      ]
        .map(escapeCsv)
        .join(',')
    );
    const csv = [header.join(','), ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `pms-academy-students-${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  if (!authReady) {
    return (
      <div className="min-h-screen bg-[#F5F9FD] dark:bg-[#0B1320] flex items-center justify-center p-6">
        <div className="text-center space-y-3">
          <div className="w-9 h-9 border-2 border-[#1677D2] border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="text-sm font-medium text-[#173B63]/75 dark:text-slate-300">
            Verifying Super Admin session...
          </p>
        </div>
      </div>
    );
  }

  const pendingAdmissionsCount = admissions.filter((a) => a.status === 'Pending Review').length;
  const enrolledStudentsCount = admissions.filter(
    (a) => a.status === 'Enrolled' || a.status === 'Approved'
  ).length;
  const publishedCoursesCount = courses.filter((c) => c.published).length;
  const publishedProjectsCount = projects.filter((p) => p.published).length;
  const pendingReviewsCount = reviews.filter((r) => r.status === 'pending').length;
  const approvedReviewsCount = reviews.filter((r) => r.status === 'approved').length;
  const newInquiriesCount = contactInquiries.filter((i) => i.status === 'New').length;

  return (
    <div className="min-h-screen bg-[#F5F9FD] dark:bg-[#0B1320] text-[#173B63] dark:text-slate-100 flex flex-col lg:flex-row">
      {/* Mobile Sidebar Backdrop */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-[#173B63]/40 dark:bg-black/65 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed lg:sticky top-0 left-0 z-50 h-screen w-68 bg-white dark:bg-[#111C2E] border-r border-[#DCEBFA] dark:border-[#243652] flex flex-col justify-between transition-transform duration-200 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        <div className="flex flex-col min-h-0 flex-1">
          <div className="h-16 px-5 border-b border-[#DCEBFA] dark:border-[#243652] flex items-center justify-between gap-2 shrink-0">
            <Link to="/" className="flex items-center gap-2.5 min-w-0 bg-transparent">
              <AcademyLogo className="w-7 h-7 shrink-0 bg-transparent" logoUrl={siteSettings.logoUrl} />
              <div className="min-w-0">
                <span className="font-display font-bold text-base text-[#173B63] dark:text-white block leading-tight truncate">
                  {siteSettings.academyName}
                </span>
                <span className="text-[11px] font-semibold text-[#1677D2] dark:text-[#69B7F7] block leading-tight">
                  Super Admin
                </span>
              </div>
            </Link>
            <button
              type="button"
              onClick={() => setSidebarOpen(false)}
              className="lg:hidden p-1.5 rounded-lg text-[#173B63] dark:text-slate-200 hover:bg-[#F5F9FD] dark:hover:bg-[#17263D]"
              aria-label="Close sidebar"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <nav
            aria-label="Super Admin dashboard navigation"
            className="p-3 space-y-1 overflow-y-auto flex-1"
          >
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
                  className={`w-full flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors ${
                    active
                      ? 'bg-[#EAF5FF] dark:bg-[#172C49] text-[#1677D2] dark:text-[#69B7F7] font-semibold'
                      : 'text-[#173B63]/80 dark:text-slate-300 hover:bg-[#F5F9FD] dark:hover:bg-[#17263D] hover:text-[#173B63] dark:hover:text-white'
                  }`}
                >
                  <span className="flex items-center gap-3 min-w-0">
                    <Icon className="w-4 h-4 shrink-0" />
                    <span className="truncate">{item.label}</span>
                  </span>
                  {item.id === 'admissions' && pendingAdmissionsCount > 0 && (
                    <span className="px-1.5 py-0.5 rounded-md bg-[#1677D2] text-white text-[11px] font-semibold tabular-nums">
                      {pendingAdmissionsCount}
                    </span>
                  )}
                  {item.id === 'reviews' && pendingReviewsCount > 0 && (
                    <span className="px-1.5 py-0.5 rounded-md bg-amber-500 text-white text-[11px] font-semibold tabular-nums">
                      {pendingReviewsCount}
                    </span>
                  )}
                  {item.id === 'contact' && newInquiriesCount > 0 && (
                    <span className="px-1.5 py-0.5 rounded-md bg-[#173B63] dark:bg-[#1677D2] text-white text-[11px] font-semibold tabular-nums">
                      {newInquiriesCount}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        <div className="p-4 border-t border-[#DCEBFA] dark:border-[#243652] space-y-2.5 shrink-0">
          <div className="rounded-xl bg-[#EAF5FF] dark:bg-[#162742] border border-[#CFE3F8] dark:border-[#2B4163] p-3 text-xs text-[#173B63] dark:text-slate-100">
            <p className="font-semibold flex items-center gap-1.5 text-[#1677D2] dark:text-[#69B7F7]">
              <ShieldCheck className="w-3.5 h-3.5" />
              Single Super Admin
            </p>
            <p className="truncate text-[#173B63]/80 dark:text-slate-300 mt-0.5">{adminAuth.email}</p>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <Link
              to="/"
              className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-[#F5F9FD] dark:bg-[#17263D] border border-[#DCEBFA] dark:border-[#2B4163] text-[#173B63] dark:text-slate-100 text-xs font-semibold hover:bg-[#EAF5FF] dark:hover:bg-[#1D314F] transition-colors"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              Public Site
            </Link>
            <button
              type="button"
              onClick={() => void handleLogout()}
              className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-[#173B63] dark:bg-red-950/60 dark:border dark:border-red-800/70 text-white dark:text-red-200 text-xs font-semibold hover:bg-red-700 transition-colors"
            >
              <LogOut className="w-3.5 h-3.5" />
              Sign Out
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Bar */}
        <header className="sticky top-0 z-30 h-16 bg-white dark:bg-[#111C2E] border-b border-[#DCEBFA] dark:border-[#243652] px-3 sm:px-8 flex items-center justify-between gap-2 sm:gap-3">
          <div className="flex items-center gap-2 sm:gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-2 rounded-xl border border-[#DCEBFA] dark:border-[#243652] text-[#173B63] dark:text-slate-200 shrink-0"
              aria-label="Open admin menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 text-sm text-[#173B63]/70 dark:text-slate-400 min-w-0">
              <span className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md bg-[#EAF5FF] dark:bg-[#172C49] text-[#1677D2] dark:text-[#69B7F7] text-xs font-semibold shrink-0">
                <ShieldCheck className="w-3.5 h-3.5" />
                Super Admin
              </span>
              <span aria-hidden="true" className="hidden sm:inline">/</span>
              <span className="font-semibold text-[#173B63] dark:text-white truncate">
                {TAB_ITEMS.find((t) => t.id === activeTab)?.label}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
            <ThemeToggleSwitch compact />

            <Link
              to="/"
              className="hidden xl:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#F5F9FD] dark:bg-[#17263D] border border-[#DCEBFA] dark:border-[#2B4163] text-xs font-semibold text-[#173B63] dark:text-slate-200 hover:bg-[#EAF5FF] dark:hover:bg-[#1D314F] whitespace-nowrap transition-colors"
            >
              <ExternalLink className="w-3.5 h-3.5 text-[#1677D2] dark:text-[#69B7F7]" />
              View Website
            </Link>

            {/* Super Admin Profile & Quick Menu */}
            <div ref={profileMenuRef} className="relative">
              <button
                type="button"
                onClick={() => setProfileMenuOpen((prev) => !prev)}
                aria-expanded={profileMenuOpen}
                aria-haspopup="menu"
                aria-label="Super Admin account menu"
                className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-[#EAF5FF] dark:bg-[#17263D] border border-[#CFE3F8] dark:border-[#2B4163] text-xs font-semibold text-[#173B63] dark:text-slate-100 hover:border-[#69B7F7] transition-colors"
              >
                <span className="w-6 h-6 rounded-lg bg-[#1677D2] text-white flex items-center justify-center shrink-0">
                  <ShieldCheck className="w-3.5 h-3.5" />
                </span>
                <span className="hidden sm:flex flex-col items-start leading-tight max-w-[140px]">
                  <span className="text-[11px] font-bold text-[#1677D2] dark:text-[#69B7F7]">
                    Super Admin
                  </span>
                  <span className="text-[11px] text-[#173B63]/80 dark:text-slate-300 truncate w-full">
                    {adminAuth.email}
                  </span>
                </span>
                <ChevronDown
                  className={`w-3.5 h-3.5 text-[#173B63]/70 dark:text-slate-300 transition-transform ${
                    profileMenuOpen ? 'rotate-180' : ''
                  }`}
                />
              </button>

              {profileMenuOpen && (
                <div
                  role="menu"
                  aria-label="Super Admin profile options"
                  className="absolute right-0 mt-2 w-64 rounded-2xl bg-white dark:bg-[#111C2E] border border-[#DCEBFA] dark:border-[#243652] shadow-xl py-2 z-50"
                >
                  <div className="px-4 py-2.5 border-b border-[#EAF5FF] dark:border-[#243652]">
                    <p className="text-xs font-bold text-[#1677D2] dark:text-[#69B7F7] flex items-center gap-1.5">
                      <ShieldCheck className="w-3.5 h-3.5" />
                      Signed in as Super Admin
                    </p>
                    <p className="text-xs text-[#173B63]/80 dark:text-slate-300 truncate mt-0.5">
                      {adminAuth.email}
                    </p>
                  </div>

                  <div className="py-1">
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setActiveTab('controls');
                        setProfileMenuOpen(false);
                      }}
                      className="w-full px-4 py-2 text-left text-xs font-semibold text-[#173B63] dark:text-slate-200 hover:bg-[#F5F9FD] dark:hover:bg-[#17263D] flex items-center gap-2.5"
                    >
                      <SlidersHorizontal className="w-3.5 h-3.5 text-[#1677D2] dark:text-[#69B7F7]" />
                      Website Controls (12 Switches)
                    </button>
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setActiveTab('settings');
                        setProfileMenuOpen(false);
                      }}
                      className="w-full px-4 py-2 text-left text-xs font-semibold text-[#173B63] dark:text-slate-200 hover:bg-[#F5F9FD] dark:hover:bg-[#17263D] flex items-center gap-2.5"
                    >
                      <Settings className="w-3.5 h-3.5 text-[#1677D2] dark:text-[#69B7F7]" />
                      Website Settings & Security
                    </button>
                    <Link
                      to="/"
                      role="menuitem"
                      onClick={() => setProfileMenuOpen(false)}
                      className="w-full px-4 py-2 text-left text-xs font-semibold text-[#173B63] dark:text-slate-200 hover:bg-[#F5F9FD] dark:hover:bg-[#17263D] flex items-center gap-2.5"
                    >
                      <ExternalLink className="w-3.5 h-3.5 text-[#1677D2] dark:text-[#69B7F7]" />
                      Open Public Website
                    </Link>
                  </div>

                  <div className="pt-1 border-t border-[#EAF5FF] dark:border-[#243652]">
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setProfileMenuOpen(false);
                        void handleLogout();
                      }}
                      className="w-full px-4 py-2 text-left text-xs font-semibold text-red-700 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 flex items-center gap-2.5"
                    >
                      <LogOut className="w-3.5 h-3.5" />
                      Sign Out
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Notification Toast */}
        {toast && (
          <div
            role={toast.isError ? 'alert' : 'status'}
            className={`mx-4 sm:mx-8 mt-4 rounded-xl border px-4 py-3 flex items-center gap-2.5 text-sm ${
              toast.isError
                ? 'bg-red-50 dark:bg-red-950/50 border-red-200 dark:border-red-800/70 text-red-900 dark:text-red-200'
                : 'bg-emerald-50 dark:bg-emerald-950/50 border-emerald-200 dark:border-emerald-800/70 text-emerald-900 dark:text-emerald-200'
            }`}
          >
            {toast.isError ? (
              <AlertCircle className="w-4 h-4 text-red-600 dark:text-red-400 shrink-0" />
            ) : (
              <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
            )}
            <span>{toast.text}</span>
          </div>
        )}

        <main className="p-4 sm:p-8 space-y-8 flex-1">
          {/* 1. OVERVIEW */}
          {activeTab === 'overview' && (
            <div className="space-y-8">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h1 className="font-display font-bold text-2xl text-[#173B63] dark:text-white">
                    Super Admin Dashboard Overview
                  </h1>
                  <p className="text-sm text-[#173B63]/70 dark:text-slate-300 mt-1">
                    Full control over PMS Academy courses, admissions, student showcases, gallery, pages, and website settings.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => setActiveTab('homepage')}
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white dark:bg-[#111C2E] border border-[#DCEBFA] dark:border-[#243652] text-[#173B63] dark:text-slate-100 text-sm font-semibold hover:bg-[#EAF5FF] dark:hover:bg-[#17263D] whitespace-nowrap"
                  >
                    <Home className="w-4 h-4 text-[#1677D2] dark:text-[#69B7F7]" />
                    Edit Homepage
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTab('controls')}
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white dark:bg-[#111C2E] border border-[#DCEBFA] dark:border-[#243652] text-[#173B63] dark:text-slate-100 text-sm font-semibold hover:bg-[#EAF5FF] dark:hover:bg-[#17263D] whitespace-nowrap"
                  >
                    <SlidersHorizontal className="w-4 h-4 text-[#1677D2] dark:text-[#69B7F7]" />
                    Website Controls
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setActiveTab('courses');
                      openNewCourseModal();
                    }}
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#1677D2] text-white text-sm font-semibold hover:bg-[#1362B0] whitespace-nowrap"
                  >
                    <Plus className="w-4 h-4" />
                    Add New Course
                  </button>
                </div>
              </div>

              {/* Statistics Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <button
                  type="button"
                  onClick={() => setActiveTab('courses')}
                  className="text-left rounded-2xl bg-white dark:bg-[#111C2E] border border-[#DCEBFA] dark:border-[#243652] hover:border-[#69B7F7] p-5 space-y-1 transition-colors"
                >
                  <p className="text-xs font-medium text-[#173B63]/65 dark:text-slate-400">Total Courses</p>
                  <p className="font-display font-bold text-3xl text-[#173B63] dark:text-white tabular-nums">
                    {courses.length}
                  </p>
                  <p className="text-xs text-[#1677D2] dark:text-[#69B7F7] tabular-nums">
                    {publishedCoursesCount} published on website
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => setActiveTab('admissions')}
                  className="text-left rounded-2xl bg-white dark:bg-[#111C2E] border border-[#DCEBFA] dark:border-[#243652] hover:border-[#69B7F7] p-5 space-y-1 transition-colors"
                >
                  <p className="text-xs font-medium text-[#173B63]/65 dark:text-slate-400">Total Admissions</p>
                  <p className="font-display font-bold text-3xl text-[#1677D2] dark:text-[#69B7F7] tabular-nums">
                    {admissions.length}
                  </p>
                  <p className="text-xs text-[#173B63]/70 dark:text-slate-400 tabular-nums">
                    {pendingAdmissionsCount} pending · {enrolledStudentsCount} approved/enrolled
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => setActiveTab('stories')}
                  className="text-left rounded-2xl bg-white dark:bg-[#111C2E] border border-[#DCEBFA] dark:border-[#243652] hover:border-[#69B7F7] p-5 space-y-1 transition-colors"
                >
                  <p className="text-xs font-medium text-[#173B63]/65 dark:text-slate-400">Total Success Stories</p>
                  <p className="font-display font-bold text-3xl text-[#173B63] dark:text-white tabular-nums">
                    {stories.length}
                  </p>
                  <p className="text-xs text-[#173B63]/70 dark:text-slate-400 tabular-nums">
                    {stories.filter((s) => s.published).length} published · {stories.filter((s) => s.featured).length} featured
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => setActiveTab('projects')}
                  className="text-left rounded-2xl bg-white dark:bg-[#111C2E] border border-[#DCEBFA] dark:border-[#243652] hover:border-[#69B7F7] p-5 space-y-1 transition-colors"
                >
                  <p className="text-xs font-medium text-[#173B63]/65 dark:text-slate-400">Total Student Projects</p>
                  <p className="font-display font-bold text-3xl text-[#173B63] dark:text-white tabular-nums">
                    {projects.length}
                  </p>
                  <p className="text-xs text-[#173B63]/70 dark:text-slate-400 tabular-nums">
                    {publishedProjectsCount} published · {gallery.length} gallery photos
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => setActiveTab('reviews')}
                  className="text-left rounded-2xl bg-white dark:bg-[#111C2E] border border-[#DCEBFA] dark:border-[#243652] hover:border-[#69B7F7] p-5 space-y-1 transition-colors"
                >
                  <p className="text-xs font-medium text-[#173B63]/65 dark:text-slate-400">Total Reviews</p>
                  <p className="font-display font-bold text-3xl text-[#173B63] dark:text-white tabular-nums">
                    {reviews.length}
                  </p>
                  <p className="text-xs text-[#1677D2] dark:text-[#69B7F7] tabular-nums">
                    {approvedReviewsCount} approved · {reviews.filter((r) => r.published).length} visible
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setReviewFilter('pending');
                    setActiveTab('reviews');
                  }}
                  className="text-left rounded-2xl bg-white dark:bg-[#111C2E] border border-[#DCEBFA] dark:border-[#243652] hover:border-[#69B7F7] p-5 space-y-1 transition-colors"
                >
                  <p className="text-xs font-medium text-[#173B63]/65 dark:text-slate-400">Pending Reviews</p>
                  <p className="font-display font-bold text-3xl text-amber-600 dark:text-amber-400 tabular-nums">
                    {pendingReviewsCount}
                  </p>
                  <p className="text-xs text-[#173B63]/70 dark:text-slate-400">
                    {pendingReviewsCount > 0 ? 'Click to moderate queue' : 'All reviews moderated'}
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => setActiveTab('contact')}
                  className="text-left rounded-2xl bg-white dark:bg-[#111C2E] border border-[#DCEBFA] dark:border-[#243652] hover:border-[#69B7F7] p-5 space-y-1 transition-colors"
                >
                  <p className="text-xs font-medium text-[#173B63]/65 dark:text-slate-400">Contact Inquiries</p>
                  <p className="font-display font-bold text-3xl text-[#173B63] dark:text-white tabular-nums">
                    {contactInquiries.length}
                  </p>
                  <p className="text-xs text-[#1677D2] dark:text-[#69B7F7] tabular-nums">
                    {newInquiriesCount} new awaiting response
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => setActiveTab('gallery')}
                  className="text-left rounded-2xl bg-white dark:bg-[#111C2E] border border-[#DCEBFA] dark:border-[#243652] hover:border-[#69B7F7] p-5 space-y-1 transition-colors"
                >
                  <p className="text-xs font-medium text-[#173B63]/65 dark:text-slate-400">Campus Gallery</p>
                  <p className="font-display font-bold text-3xl text-[#173B63] dark:text-white tabular-nums">
                    {gallery.length}
                  </p>
                  <p className="text-xs text-[#173B63]/70 dark:text-slate-400 tabular-nums">
                    {gallery.filter((g) => g.published).length} published photos
                  </p>
                </button>
              </div>

              {/* Website Section Statuses */}
              <div className="rounded-2xl bg-white dark:bg-[#111C2E] border border-[#DCEBFA] dark:border-[#243652] p-6 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <h2 className="font-display font-bold text-lg text-[#173B63] dark:text-white">
                      Website Section Statuses
                    </h2>
                    <p className="text-xs text-[#173B63]/65 dark:text-slate-400">
                      Live ON/OFF status of public sections, contact channels, and interactive forms.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveTab('controls')}
                    className="text-xs font-semibold text-[#1677D2] dark:text-[#69B7F7] hover:underline w-fit"
                  >
                    Configure Website Controls
                  </button>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5">
                  {[
                    { label: 'Courses Section', on: siteSettings.controls.showCoursesSection },
                    { label: 'Success Stories', on: siteSettings.controls.showSuccessStoriesSection },
                    { label: 'Student Projects', on: siteSettings.controls.showStudentProjectsSection },
                    { label: 'Reviews Section', on: siteSettings.controls.showReviewsSection },
                    { label: 'Admission Form', on: siteSettings.controls.showAdmissionForm },
                    { label: 'Gallery Section', on: siteSettings.controls.showGallerySection },
                    { label: 'Contact Section', on: siteSettings.controls.showContactSection },
                    { label: 'WhatsApp Button', on: siteSettings.controls.showWhatsappButton },
                    { label: 'Phone Display', on: siteSettings.controls.showPhone },
                    { label: 'Email Display', on: siteSettings.controls.showEmail },
                    { label: 'LinkedIn Icon', on: siteSettings.controls.showLinkedin },
                    { label: 'TikTok Icon', on: siteSettings.controls.showTiktok },
                    { label: 'Review Intake', on: siteSettings.allowReviewSubmissions },
                    { label: 'Contact Intake', on: siteSettings.allowContactSubmissions },
                    { label: 'Website Footer', on: siteSettings.showFooter },
                  ].map((item) => (
                    <div
                      key={item.label}
                      className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-[#F5F9FD] dark:bg-[#0E1829] border border-[#DCEBFA] dark:border-[#243652] text-xs"
                    >
                      <span className="font-medium text-[#173B63] dark:text-slate-200 truncate">
                        {item.label}
                      </span>
                      <span
                        className={`font-bold shrink-0 ${
                          item.on
                            ? 'text-emerald-700 dark:text-emerald-400'
                            : 'text-[#173B63]/45 dark:text-slate-500'
                        }`}
                      >
                        {item.on ? 'ON' : 'OFF'}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Recent Admissions Table */}
              <div className="rounded-2xl bg-white dark:bg-[#111C2E] border border-[#DCEBFA] dark:border-[#243652] overflow-hidden">
                <div className="px-6 py-4 border-b border-[#DCEBFA] dark:border-[#243652] flex items-center justify-between gap-4">
                  <h2 className="font-display font-bold text-lg text-[#173B63] dark:text-white">
                    Recent Admission Applications
                  </h2>
                  <button
                    type="button"
                    onClick={() => setActiveTab('admissions')}
                    className="text-xs font-semibold text-[#1677D2] dark:text-[#69B7F7] hover:underline"
                  >
                    Manage All Admissions
                  </button>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="bg-[#F5F9FD] dark:bg-[#0E1829] text-xs text-[#173B63]/70 dark:text-slate-400 border-b border-[#DCEBFA] dark:border-[#243652]">
                      <tr>
                        <th className="py-3 px-6 font-semibold">Reference</th>
                        <th className="py-3 px-4 font-semibold">Applicant</th>
                        <th className="py-3 px-4 font-semibold">Course</th>
                        <th className="py-3 px-4 font-semibold">Mode</th>
                        <th className="py-3 px-6 font-semibold text-right">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#EAF5FF] dark:divide-[#1E2E47]">
                      {admissions.length === 0 ? (
                        <tr>
                          <td colSpan={5} className="py-10 text-center text-sm text-[#173B63]/65 dark:text-slate-400">
                            No admission applications recorded yet.
                          </td>
                        </tr>
                      ) : (
                        admissions.slice(0, 5).map((app) => (
                          <tr key={app.id} className="hover:bg-[#F5F9FD]/60 dark:hover:bg-[#17263D]/60">
                            <td className="py-3 px-6 font-mono text-xs text-[#1677D2] dark:text-[#69B7F7] tabular-nums">
                              {app.referenceCode}
                            </td>
                            <td className="py-3 px-4 font-medium text-[#173B63] dark:text-white">{app.fullName}</td>
                            <td className="py-3 px-4 text-[#173B63]/80 dark:text-slate-300">{app.courseTitle}</td>
                            <td className="py-3 px-4 text-[#173B63]/75 dark:text-slate-300">{app.studyMode}</td>
                            <td className="py-3 px-6 text-right font-semibold text-[#173B63] dark:text-slate-100">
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

          {/* 2. COURSES MANAGEMENT */}
          {activeTab === 'courses' && (
            <div className="space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h1 className="font-display font-bold text-2xl text-[#173B63] dark:text-white">
                    Course Management
                  </h1>
                  <p className="text-sm text-[#173B63]/70 dark:text-slate-300">
                    Add, edit, upload thumbnails, manage syllabus & categories, feature on homepage, or publish courses.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => setShowCategoryManager((prev) => !prev)}
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white dark:bg-[#111C2E] border border-[#DCEBFA] dark:border-[#243652] text-sm font-semibold text-[#173B63] dark:text-slate-100 hover:bg-[#EAF5FF] dark:hover:bg-[#17263D] whitespace-nowrap"
                  >
                    <Tag className="w-4 h-4 text-[#1677D2] dark:text-[#69B7F7]" />
                    Manage Categories ({siteSettings.courseCategories.length})
                  </button>
                  <button
                    type="button"
                    onClick={openNewCourseModal}
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#1677D2] text-white text-sm font-semibold hover:bg-[#1362B0] whitespace-nowrap"
                  >
                    <Plus className="w-4 h-4" />
                    Add Course
                  </button>
                </div>
              </div>

              {showCategoryManager && (
                <div className="rounded-2xl bg-white dark:bg-[#111C2E] border border-[#DCEBFA] dark:border-[#243652] p-5 space-y-4">
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <h2 className="font-display font-bold text-base text-[#173B63] dark:text-white">
                        Course Categories
                      </h2>
                      <p className="text-xs text-[#173B63]/65 dark:text-slate-400">
                        Categories appear in both the course editor and public Courses filter tabs.
                      </p>
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {siteSettings.courseCategories.map((cat) => (
                      <span
                        key={cat}
                        className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-[#F5F9FD] dark:bg-[#0E1829] border border-[#DCEBFA] dark:border-[#2B4163] text-xs font-semibold text-[#173B63] dark:text-slate-200"
                      >
                        {cat}
                        {siteSettings.courseCategories.length > 1 && (
                          <button
                            type="button"
                            disabled={savingCategories}
                            onClick={() => void handleDeleteCategory(cat)}
                            aria-label={`Remove ${cat}`}
                            className="text-red-600 dark:text-red-400 hover:text-red-800"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </span>
                    ))}
                  </div>
                  <form onSubmit={handleAddCategory} className="flex flex-wrap items-center gap-2 max-w-md">
                    <input
                      type="text"
                      value={newCategoryName}
                      onChange={(e) => setNewCategoryName(e.target.value)}
                      placeholder="New category name (e.g., AI & Data)"
                      className="flex-1 min-w-[200px] px-3.5 py-2 rounded-xl bg-[#F5F9FD] dark:bg-[#0E1829] border border-[#DCEBFA] dark:border-[#2B4163] text-sm text-[#173B63] dark:text-slate-100"
                    />
                    <button
                      type="submit"
                      disabled={savingCategories || !newCategoryName.trim()}
                      className="px-4 py-2 rounded-xl bg-[#1677D2] text-white text-xs font-semibold hover:bg-[#1362B0] disabled:opacity-50"
                    >
                      Add Category
                    </button>
                  </form>
                </div>
              )}

              <div className="relative max-w-sm">
                <Search className="w-4 h-4 text-[#173B63]/50 dark:text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="search"
                  value={courseSearch}
                  onChange={(e) => setCourseSearch(e.target.value)}
                  placeholder="Filter courses..."
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-white dark:bg-[#111C2E] border border-[#DCEBFA] dark:border-[#243652] text-sm text-[#173B63] dark:text-slate-100 dark:placeholder:text-slate-500 focus:border-[#1677D2] focus:outline-none"
                />
              </div>

              <div className="rounded-2xl bg-white dark:bg-[#111C2E] border border-[#DCEBFA] dark:border-[#243652] overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="bg-[#F5F9FD] dark:bg-[#0E1829] text-xs text-[#173B63]/70 dark:text-slate-400 border-b border-[#DCEBFA] dark:border-[#243652]">
                      <tr>
                        <th className="py-3.5 px-6 font-semibold">Course Title</th>
                        <th className="py-3.5 px-4 font-semibold">Category</th>
                        <th className="py-3.5 px-4 font-semibold">Duration</th>
                        <th className="py-3.5 px-4 font-semibold">Fee</th>
                        <th className="py-3.5 px-4 font-semibold">Visibility</th>
                        <th className="py-3.5 px-6 font-semibold text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#EAF5FF] dark:divide-[#1E2E47]">
                      {filteredCourses.length === 0 ? (
                        <tr>
                          <td colSpan={6} className="py-10 text-center text-sm text-[#173B63]/65 dark:text-slate-400">
                            No courses match your filter.
                          </td>
                        </tr>
                      ) : (
                        filteredCourses.map((course) => (
                          <tr key={course.id} className="hover:bg-[#F5F9FD]/60 dark:hover:bg-[#17263D]/60">
                            <td className="py-3.5 px-6">
                              <div className="flex items-center gap-3">
                                {course.imageUrl && (
                                  <img
                                    src={course.imageUrl}
                                    alt={course.title}
                                    referrerPolicy="no-referrer"
                                    onError={(e) => {
                                      e.currentTarget.style.display = 'none';
                                    }}
                                    className="w-10 h-7 rounded-md object-cover border border-[#DCEBFA] dark:border-[#243652] shrink-0"
                                  />
                                )}
                                <div>
                                  <p className="font-semibold text-[#173B63] dark:text-white">{course.title}</p>
                                  {course.featured && (
                                    <span className="text-[11px] font-semibold text-[#1677D2] dark:text-[#69B7F7]">
                                      Featured on Homepage
                                    </span>
                                  )}
                                </div>
                              </div>
                            </td>
                            <td className="py-3.5 px-4 text-[#173B63]/75 dark:text-slate-300">{course.category}</td>
                            <td className="py-3.5 px-4 text-[#173B63]/75 dark:text-slate-300 tabular-nums">{course.duration}</td>
                            <td className="py-3.5 px-4 font-medium text-[#173B63] dark:text-slate-100 tabular-nums">{course.fee}</td>
                            <td className="py-3.5 px-4">
                              <span
                                className={`text-xs font-semibold ${
                                  course.published
                                    ? 'text-emerald-700 dark:text-emerald-400'
                                    : 'text-amber-700 dark:text-amber-400'
                                }`}
                              >
                                {course.published ? 'Published' : 'Unpublished'}
                              </span>
                            </td>
                            <td className="py-3.5 px-6">
                              <div className="flex items-center justify-end gap-2">
                                <button
                                  type="button"
                                  onClick={async () => {
                                    try {
                                      await updateCourse(course.id, { featured: !course.featured });
                                      notify(
                                        `"${course.title}" ${
                                          !course.featured ? 'featured on Homepage.' : 'removed from Homepage featured.'
                                        }`
                                      );
                                    } catch (err) {
                                      notify(err instanceof Error ? err.message : 'Unable to update featured status.', true);
                                    }
                                  }}
                                  title={course.featured ? 'Unfeature course' : 'Feature on homepage'}
                                  className={`p-2 rounded-lg border text-xs font-medium transition-colors ${
                                    course.featured
                                      ? 'bg-[#EAF5FF] dark:bg-[#172C49] border-[#69B7F7] text-[#1677D2] dark:text-[#69B7F7]'
                                      : 'bg-[#F5F9FD] dark:bg-[#17263D] border-[#DCEBFA] dark:border-[#2B4163] text-[#173B63]/60 dark:text-slate-400 hover:text-[#1677D2]'
                                  }`}
                                >
                                  <Star className={`w-3.5 h-3.5 ${course.featured ? 'fill-current' : ''}`} />
                                </button>
                                <button
                                  type="button"
                                  onClick={async () => {
                                    try {
                                      await updateCourse(course.id, { published: !course.published });
                                      notify(
                                        `Course "${course.title}" is now ${
                                          !course.published ? 'Published' : 'Unpublished'
                                        }.`
                                      );
                                    } catch (err) {
                                      notify(err instanceof Error ? err.message : 'Unable to update course visibility.', true);
                                    }
                                  }}
                                  className="px-2.5 py-1.5 rounded-lg bg-[#F5F9FD] dark:bg-[#17263D] border border-[#DCEBFA] dark:border-[#2B4163] text-xs font-medium text-[#173B63] dark:text-slate-200 hover:bg-[#EAF5FF] dark:hover:bg-[#1D314F]"
                                >
                                  {course.published ? 'Unpublish' : 'Publish'}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => openEditCourseModal(course)}
                                  aria-label={`Edit ${course.title}`}
                                  className="p-2 rounded-lg bg-[#F5F9FD] dark:bg-[#17263D] border border-[#DCEBFA] dark:border-[#2B4163] text-[#173B63] dark:text-slate-200 hover:bg-[#EAF5FF] dark:hover:bg-[#1D314F]"
                                >
                                  <Edit3 className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  disabled={deletingId === course.id}
                                  onClick={async () => {
                                    setDeletingId(course.id);
                                    try {
                                      await deleteCourse(course.id);
                                      notify(`Permanently deleted "${course.title}".`);
                                    } catch (err) {
                                      notify(err instanceof Error ? err.message : 'Unable to delete course.', true);
                                    } finally {
                                      setDeletingId((cur) => (cur === course.id ? null : cur));
                                    }
                                  }}
                                  aria-label={`Delete ${course.title}`}
                                  className="p-2 rounded-lg bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-800/70 text-red-700 dark:text-red-300 hover:bg-red-100 dark:hover:bg-red-900/60 disabled:opacity-50"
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

          {/* 3. ADMISSION MANAGEMENT */}
          {activeTab === 'admissions' && (
            <div className="space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h1 className="font-display font-bold text-2xl text-[#173B63] dark:text-white">
                    Admission Management
                  </h1>
                  <p className="text-sm text-[#173B63]/70 dark:text-slate-300">
                    Review incoming applications, approve or reject applicants, and update admission statuses.
                  </p>
                </div>

                <div className="flex flex-wrap gap-1.5 p-1 bg-white dark:bg-[#111C2E] border border-[#DCEBFA] dark:border-[#243652] rounded-xl w-fit">
                  {(
                    [
                      'All',
                      'Pending Review',
                      'Contacted',
                      'Approved',
                      'Enrolled',
                      'Rejected',
                      'Archived',
                    ] as const
                  ).map((status) => (
                    <button
                      key={status}
                      type="button"
                      onClick={() => setAdmissionFilter(status)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                        admissionFilter === status
                          ? 'bg-[#1677D2] text-white'
                          : 'text-[#173B63]/75 dark:text-slate-300 hover:bg-[#F5F9FD] dark:hover:bg-[#17263D]'
                      }`}
                    >
                      {status}
                    </button>
                  ))}
                </div>
              </div>

              <div className="rounded-2xl bg-white dark:bg-[#111C2E] border border-[#DCEBFA] dark:border-[#243652] overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="bg-[#F5F9FD] dark:bg-[#0E1829] text-xs text-[#173B63]/70 dark:text-slate-400 border-b border-[#DCEBFA] dark:border-[#243652]">
                      <tr>
                        <th className="py-3.5 px-6 font-semibold">Ref ID</th>
                        <th className="py-3.5 px-4 font-semibold">Applicant</th>
                        <th className="py-3.5 px-4 font-semibold">Course</th>
                        <th className="py-3.5 px-4 font-semibold">Mode / City</th>
                        <th className="py-3.5 px-4 font-semibold">Status</th>
                        <th className="py-3.5 px-6 font-semibold text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#EAF5FF] dark:divide-[#1E2E47]">
                      {filteredAdmissions.length === 0 ? (
                        <tr>
                          <td colSpan={6} className="py-10 text-center text-sm text-[#173B63]/65 dark:text-slate-400">
                            No admission applications match this filter.
                          </td>
                        </tr>
                      ) : (
                        filteredAdmissions.map((app) => (
                          <tr key={app.id} className="hover:bg-[#F5F9FD]/60 dark:hover:bg-[#17263D]/60">
                            <td className="py-3.5 px-6 font-mono text-xs text-[#1677D2] dark:text-[#69B7F7] tabular-nums">
                              {app.referenceCode}
                            </td>
                            <td className="py-3.5 px-4">
                              <p className="font-semibold text-[#173B63] dark:text-white">{app.fullName}</p>
                              <p className="text-xs text-[#173B63]/65 dark:text-slate-400 tabular-nums">{app.whatsappNumber}</p>
                            </td>
                            <td className="py-3.5 px-4 text-[#173B63]/80 dark:text-slate-300">{app.courseTitle}</td>
                            <td className="py-3.5 px-4 text-[#173B63]/75 dark:text-slate-300">
                              {app.studyMode} · {app.city}
                            </td>
                            <td className="py-3.5 px-4">
                              <select
                                aria-label={`Status for ${app.fullName}`}
                                value={app.status}
                                onChange={async (e) => {
                                  const nextStatus = e.target.value as AdmissionStatus;
                                  try {
                                    await updateAdmissionStatus(app.id, nextStatus);
                                    notify(`Updated ${app.fullName}'s status to ${nextStatus}.`);
                                  } catch (err) {
                                    notify(err instanceof Error ? err.message : 'Unable to update admission status.', true);
                                  }
                                }}
                                className="px-2.5 py-1.5 rounded-lg bg-[#F5F9FD] dark:bg-[#0E1829] border border-[#DCEBFA] dark:border-[#2B4163] text-xs font-semibold text-[#173B63] dark:text-slate-100"
                              >
                                <option value="Pending Review">Pending Review</option>
                                <option value="Contacted">Contacted</option>
                                <option value="Approved">Approved</option>
                                <option value="Enrolled">Enrolled</option>
                                <option value="Rejected">Rejected</option>
                                <option value="Archived">Archived</option>
                              </select>
                            </td>
                            <td className="py-3.5 px-6">
                              <div className="flex items-center justify-end gap-1.5">
                                {app.status !== 'Approved' && app.status !== 'Enrolled' && (
                                  <button
                                    type="button"
                                    onClick={async () => {
                                      try {
                                        await updateAdmissionStatus(app.id, 'Approved');
                                        notify(`Approved ${app.fullName}'s admission application.`);
                                      } catch (err) {
                                        notify(err instanceof Error ? err.message : 'Unable to approve application.', true);
                                      }
                                    }}
                                    title="Approve application"
                                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800/70 text-xs font-semibold text-emerald-700 dark:text-emerald-300 hover:bg-emerald-100 dark:hover:bg-emerald-900/60"
                                  >
                                    <Check className="w-3.5 h-3.5" />
                                    Approve
                                  </button>
                                )}
                                {app.status !== 'Rejected' && (
                                  <button
                                    type="button"
                                    onClick={async () => {
                                      try {
                                        await updateAdmissionStatus(app.id, 'Rejected');
                                        notify(`Rejected ${app.fullName}'s admission application.`);
                                      } catch (err) {
                                        notify(err instanceof Error ? err.message : 'Unable to reject application.', true);
                                      }
                                    }}
                                    title="Reject application"
                                    className="px-2.5 py-1.5 rounded-lg bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-800/70 text-xs font-semibold text-amber-800 dark:text-amber-300 hover:bg-amber-100 dark:hover:bg-amber-900/60"
                                  >
                                    Reject
                                  </button>
                                )}
                                <button
                                  type="button"
                                  onClick={() => setViewingAdmission(app)}
                                  className="px-2.5 py-1.5 rounded-lg bg-[#EAF5FF] dark:bg-[#17263D] text-xs font-semibold text-[#173B63] dark:text-slate-100 hover:bg-[#1677D2] hover:text-white transition-colors"
                                >
                                  Inspect
                                </button>
                                <button
                                  type="button"
                                  disabled={deletingId === app.id}
                                  onClick={async () => {
                                    setDeletingId(app.id);
                                    try {
                                      await deleteAdmission(app.id);
                                      notify('Permanently deleted admission application.');
                                    } catch (err) {
                                      notify(err instanceof Error ? err.message : 'Unable to delete application.', true);
                                    } finally {
                                      setDeletingId((cur) => (cur === app.id ? null : cur));
                                    }
                                  }}
                                  aria-label={`Delete ${app.fullName}`}
                                  className="p-2 rounded-lg bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-800/70 text-red-700 dark:text-red-300 hover:bg-red-100 dark:hover:bg-red-900/60 disabled:opacity-50"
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

          {/* 4. STUDENT MANAGEMENT / ADMISSION RECORDS */}
          {activeTab === 'students' && (
            <div className="space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h1 className="font-display font-bold text-2xl text-[#173B63] dark:text-white">
                    Student Management & Admission Records
                  </h1>
                  <p className="text-sm text-[#173B63]/70 dark:text-slate-300">
                    Search enrolled and approved student records, manage cohort notes, and export rosters.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={exportStudentsCsv}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white dark:bg-[#111C2E] border border-[#DCEBFA] dark:border-[#243652] text-sm font-semibold text-[#173B63] dark:text-slate-100 hover:bg-[#EAF5FF] dark:hover:bg-[#17263D] w-fit"
                >
                  <Download className="w-4 h-4 text-[#1677D2] dark:text-[#69B7F7]" />
                  Export CSV ({filteredStudents.length})
                </button>
              </div>

              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                <div className="relative flex-1 max-w-sm">
                  <Search className="w-4 h-4 text-[#173B63]/50 dark:text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="search"
                    value={studentSearch}
                    onChange={(e) => setStudentSearch(e.target.value)}
                    placeholder="Search student name, ID, course, or city..."
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-white dark:bg-[#111C2E] border border-[#DCEBFA] dark:border-[#243652] text-sm text-[#173B63] dark:text-slate-100 dark:placeholder:text-slate-500"
                  />
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <div className="flex gap-1 p-1 bg-white dark:bg-[#111C2E] border border-[#DCEBFA] dark:border-[#243652] rounded-xl">
                    {(['Enrolled & Approved', 'All'] as const).map((scope) => (
                      <button
                        key={scope}
                        type="button"
                        onClick={() => setStudentStatusFilter(scope)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-semibold ${
                          studentStatusFilter === scope
                            ? 'bg-[#1677D2] text-white'
                            : 'text-[#173B63]/75 dark:text-slate-300'
                        }`}
                      >
                        {scope}
                      </button>
                    ))}
                  </div>
                  <div className="flex gap-1 p-1 bg-white dark:bg-[#111C2E] border border-[#DCEBFA] dark:border-[#243652] rounded-xl">
                    {(['All', 'Physical', 'Online'] as const).map((mode) => (
                      <button
                        key={mode}
                        type="button"
                        onClick={() => setStudentModeFilter(mode)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-semibold ${
                          studentModeFilter === mode
                            ? 'bg-[#173B63] dark:bg-[#1677D2] text-white'
                            : 'text-[#173B63]/75 dark:text-slate-300'
                        }`}
                      >
                        {mode}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="rounded-2xl bg-white dark:bg-[#111C2E] border border-[#DCEBFA] dark:border-[#243652] overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="bg-[#F5F9FD] dark:bg-[#0E1829] text-xs text-[#173B63]/70 dark:text-slate-400 border-b border-[#DCEBFA] dark:border-[#243652]">
                      <tr>
                        <th className="py-3.5 px-6 font-semibold">Student ID</th>
                        <th className="py-3.5 px-4 font-semibold">Student & Father</th>
                        <th className="py-3.5 px-4 font-semibold">Contact</th>
                        <th className="py-3.5 px-4 font-semibold">Program & Timing</th>
                        <th className="py-3.5 px-4 font-semibold">Status</th>
                        <th className="py-3.5 px-6 font-semibold text-right">Record</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#EAF5FF] dark:divide-[#1E2E47]">
                      {filteredStudents.length === 0 ? (
                        <tr>
                          <td colSpan={6} className="py-10 text-center text-sm text-[#173B63]/65 dark:text-slate-400">
                            No matching student records found. Approve or enroll applicants from Admissions.
                          </td>
                        </tr>
                      ) : (
                        filteredStudents.map((stu) => (
                          <tr key={stu.id} className="hover:bg-[#F5F9FD]/60 dark:hover:bg-[#17263D]/60">
                            <td className="py-3.5 px-6 font-mono text-xs text-[#1677D2] dark:text-[#69B7F7]">
                              {stu.referenceCode}
                            </td>
                            <td className="py-3.5 px-4">
                              <p className="font-semibold text-[#173B63] dark:text-white">{stu.fullName}</p>
                              <p className="text-xs text-[#173B63]/65 dark:text-slate-400">S/O {stu.fatherName}</p>
                            </td>
                            <td className="py-3.5 px-4">
                              <p className="text-xs font-medium text-[#173B63] dark:text-slate-200 tabular-nums">
                                {stu.whatsappNumber}
                              </p>
                              <p className="text-xs text-[#173B63]/65 dark:text-slate-400">{stu.email}</p>
                            </td>
                            <td className="py-3.5 px-4">
                              <p className="font-medium text-[#173B63] dark:text-slate-100">{stu.courseTitle}</p>
                              <p className="text-xs text-[#173B63]/65 dark:text-slate-400">
                                {stu.studyMode} · {stu.preferredTiming}
                              </p>
                            </td>
                            <td className="py-3.5 px-4">
                              <span
                                className={`text-xs font-semibold ${
                                  stu.status === 'Enrolled' || stu.status === 'Approved'
                                    ? 'text-emerald-700 dark:text-emerald-400'
                                    : 'text-[#173B63]/75 dark:text-slate-300'
                                }`}
                              >
                                {stu.status}
                              </span>
                            </td>
                            <td className="py-3.5 px-6 text-right">
                              <button
                                type="button"
                                onClick={() => setViewingAdmission(stu)}
                                className="px-3 py-1.5 rounded-lg bg-[#EAF5FF] dark:bg-[#17263D] text-xs font-semibold text-[#173B63] dark:text-slate-100 hover:bg-[#1677D2] hover:text-white transition-colors"
                              >
                                View / Edit Notes
                              </button>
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

          {/* 5. SUCCESS STORIES MANAGEMENT */}
          {activeTab === 'stories' && (
            <div className="space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h1 className="font-display font-bold text-2xl text-[#173B63] dark:text-white">
                    Success Stories Management
                  </h1>
                  <p className="text-sm text-[#173B63]/70 dark:text-slate-300">
                    Manage student photos, achievements, full stories, and featured alumni highlights.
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
                <div className="rounded-2xl bg-white dark:bg-[#111C2E] border border-[#DCEBFA] dark:border-[#243652] p-10 text-center text-sm text-[#173B63]/65 dark:text-slate-400">
                  No student success stories yet. Click “Add Success Story” to create one.
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {stories.map((story) => (
                    <div
                      key={story.id}
                      className="rounded-2xl bg-white dark:bg-[#111C2E] border border-[#DCEBFA] dark:border-[#243652] p-5 flex flex-col justify-between gap-4"
                    >
                      <div className="space-y-3">
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex items-center gap-3 min-w-0">
                            <StudentAvatar
                              initials={story.initials}
                              tone={story.avatarTone}
                              photoUrl={story.photoUrl}
                              name={story.studentName}
                              size="sm"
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
                          <div className="flex items-center gap-2 shrink-0">
                            {story.featured && (
                              <span className="text-[11px] font-semibold text-[#1677D2] dark:text-[#69B7F7]">
                                Featured
                              </span>
                            )}
                            <span
                              className={`text-xs font-semibold ${
                                story.published
                                  ? 'text-emerald-700 dark:text-emerald-400'
                                  : 'text-amber-700 dark:text-amber-400'
                              }`}
                            >
                              {story.published ? 'Published' : 'Unpublished'}
                            </span>
                          </div>
                        </div>
                        <p className="text-sm text-[#173B63]/80 dark:text-slate-300">{story.achievement}</p>
                      </div>
                      <div className="flex flex-wrap items-center justify-end gap-2 pt-3 border-t border-[#EAF5FF] dark:border-[#243652]">
                        <button
                          type="button"
                          onClick={async () => {
                            try {
                              await updateStory(story.id, { featured: !story.featured });
                              notify(
                                `${story.studentName}'s story ${
                                  !story.featured ? 'featured on Homepage.' : 'removed from featured.'
                                }`
                              );
                            } catch (err) {
                              notify(err instanceof Error ? err.message : 'Unable to update story.', true);
                            }
                          }}
                          className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border text-xs font-semibold ${
                            story.featured
                              ? 'bg-[#EAF5FF] dark:bg-[#172C49] border-[#69B7F7] text-[#1677D2] dark:text-[#69B7F7]'
                              : 'bg-[#F5F9FD] dark:bg-[#17263D] border-[#DCEBFA] dark:border-[#2B4163] text-[#173B63]/75 dark:text-slate-300'
                          }`}
                        >
                          <Star className={`w-3.5 h-3.5 ${story.featured ? 'fill-current' : ''}`} />
                          {story.featured ? 'Featured' : 'Feature'}
                        </button>
                        <button
                          type="button"
                          onClick={async () => {
                            try {
                              await updateStory(story.id, { published: !story.published });
                              notify('Updated story visibility.');
                            } catch (err) {
                              notify(err instanceof Error ? err.message : 'Unable to update story visibility.', true);
                            }
                          }}
                          className="px-3 py-1.5 rounded-lg bg-[#F5F9FD] dark:bg-[#17263D] border border-[#DCEBFA] dark:border-[#2B4163] text-xs font-semibold text-[#173B63] dark:text-slate-200"
                        >
                          {story.published ? 'Unpublish' : 'Publish'}
                        </button>
                        <button
                          type="button"
                          onClick={() => openEditStoryModal(story)}
                          className="px-3 py-1.5 rounded-lg bg-[#EAF5FF] dark:bg-[#172C49] text-xs font-semibold text-[#173B63] dark:text-[#69B7F7]"
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          disabled={deletingId === story.id}
                          onClick={async () => {
                            setDeletingId(story.id);
                            try {
                              await deleteStory(story.id);
                              notify(`Permanently deleted "${story.studentName}" success story.`);
                            } catch (err) {
                              notify(err instanceof Error ? err.message : 'Unable to delete story.', true);
                            } finally {
                              setDeletingId((cur) => (cur === story.id ? null : cur));
                            }
                          }}
                          className="px-3 py-1.5 rounded-lg bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-800/70 text-xs font-semibold text-red-700 dark:text-red-300 disabled:opacity-50"
                        >
                          {deletingId === story.id ? 'Deleting...' : 'Delete'}
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* 6. STUDENT PROJECTS / PORTFOLIO MANAGEMENT */}
          {activeTab === 'projects' && (
            <div className="space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h1 className="font-display font-bold text-2xl text-[#173B63] dark:text-white">
                    Student Projects & Portfolio Management
                  </h1>
                  <p className="text-sm text-[#173B63]/70 dark:text-slate-300">
                    Upload project screenshots, manage live/GitHub URLs, feature projects on homepage, and curate portfolio entries.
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

              <div className="rounded-2xl bg-white dark:bg-[#111C2E] border border-[#DCEBFA] dark:border-[#243652] overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="bg-[#F5F9FD] dark:bg-[#0E1829] text-xs text-[#173B63]/70 dark:text-slate-400 border-b border-[#DCEBFA] dark:border-[#243652]">
                      <tr>
                        <th className="py-3.5 px-6 font-semibold">Project Title</th>
                        <th className="py-3.5 px-4 font-semibold">Student</th>
                        <th className="py-3.5 px-4 font-semibold">Category</th>
                        <th className="py-3.5 px-4 font-semibold">Links & Media</th>
                        <th className="py-3.5 px-4 font-semibold">Status</th>
                        <th className="py-3.5 px-6 font-semibold text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#EAF5FF] dark:divide-[#1E2E47]">
                      {projects.length === 0 ? (
                        <tr>
                          <td colSpan={6} className="py-10 text-center text-sm text-[#173B63]/65 dark:text-slate-400">
                            No student projects yet. Click “Add Student Project” to add one.
                          </td>
                        </tr>
                      ) : (
                        projects.map((project) => (
                          <tr key={project.id} className="hover:bg-[#F5F9FD]/60 dark:hover:bg-[#17263D]/60">
                            <td className="py-3.5 px-6">
                              <p className="font-semibold text-[#173B63] dark:text-white">{project.title}</p>
                              {project.featured && (
                                <span className="text-[11px] font-semibold text-[#1677D2] dark:text-[#69B7F7]">
                                  Featured on Homepage
                                </span>
                              )}
                            </td>
                            <td className="py-3.5 px-4 text-[#173B63]/75 dark:text-slate-300">{project.studentAuthor}</td>
                            <td className="py-3.5 px-4 text-[#173B63]/75 dark:text-slate-300">{project.category}</td>
                            <td className="py-3.5 px-4 text-xs text-[#1677D2] dark:text-[#69B7F7]">
                              {project.screenshotUrl ? 'Screenshot attached' : 'Vector mockup'}
                            </td>
                            <td className="py-3.5 px-4">
                              <span
                                className={`text-xs font-semibold ${
                                  project.published
                                    ? 'text-emerald-700 dark:text-emerald-400'
                                    : 'text-amber-700 dark:text-amber-400'
                                }`}
                              >
                                {project.published ? 'Published' : 'Unpublished'}
                              </span>
                            </td>
                            <td className="py-3.5 px-6">
                              <div className="flex items-center justify-end gap-2">
                                <button
                                  type="button"
                                  onClick={async () => {
                                    try {
                                      await updateProject(project.id, { featured: !project.featured });
                                      notify(
                                        `Project "${project.title}" ${
                                          !project.featured ? 'featured on Homepage.' : 'removed from featured.'
                                        }`
                                      );
                                    } catch (err) {
                                      notify(err instanceof Error ? err.message : 'Unable to update project.', true);
                                    }
                                  }}
                                  title={project.featured ? 'Unfeature project' : 'Feature on homepage'}
                                  className={`p-2 rounded-lg border text-xs font-medium transition-colors ${
                                    project.featured
                                      ? 'bg-[#EAF5FF] dark:bg-[#172C49] border-[#69B7F7] text-[#1677D2] dark:text-[#69B7F7]'
                                      : 'bg-[#F5F9FD] dark:bg-[#17263D] border-[#DCEBFA] dark:border-[#2B4163] text-[#173B63]/60 dark:text-slate-400 hover:text-[#1677D2]'
                                  }`}
                                >
                                  <Star className={`w-3.5 h-3.5 ${project.featured ? 'fill-current' : ''}`} />
                                </button>
                                <button
                                  type="button"
                                  onClick={async () => {
                                    try {
                                      await updateProject(project.id, { published: !project.published });
                                      notify('Project visibility updated.');
                                    } catch (err) {
                                      notify(err instanceof Error ? err.message : 'Unable to update project visibility.', true);
                                    }
                                  }}
                                  className="px-2.5 py-1.5 rounded-lg bg-[#F5F9FD] dark:bg-[#17263D] border border-[#DCEBFA] dark:border-[#2B4163] text-xs font-medium text-[#173B63] dark:text-slate-200"
                                >
                                  {project.published ? 'Unpublish' : 'Publish'}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => openEditProjectModal(project)}
                                  className="p-2 rounded-lg bg-[#F5F9FD] dark:bg-[#17263D] border border-[#DCEBFA] dark:border-[#2B4163] text-[#173B63] dark:text-slate-200"
                                  aria-label={`Edit ${project.title}`}
                                >
                                  <Edit3 className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  disabled={deletingId === project.id}
                                  onClick={async () => {
                                    setDeletingId(project.id);
                                    try {
                                      await deleteProject(project.id);
                                      notify(`Permanently deleted "${project.title}".`);
                                    } catch (err) {
                                      notify(err instanceof Error ? err.message : 'Unable to delete project.', true);
                                    } finally {
                                      setDeletingId((cur) => (cur === project.id ? null : cur));
                                    }
                                  }}
                                  className="p-2 rounded-lg bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-800/70 text-red-700 dark:text-red-300 disabled:opacity-50"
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

          {/* 7. REVIEWS MANAGEMENT */}
          {activeTab === 'reviews' && (
            <div className="space-y-6">
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div>
                  <h1 className="font-display font-bold text-2xl text-[#173B63] dark:text-white">
                    Reviews Moderation & Publishing
                  </h1>
                  <p className="text-sm text-[#173B63]/70 dark:text-slate-300">
                    Approve, edit, publish/hide, feature on homepage, or delete student reviews and control public intake.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    role="switch"
                    aria-checked={siteSettings.allowReviewSubmissions}
                    onClick={async () => {
                      const nextVal = !siteSettings.allowReviewSubmissions;
                      try {
                        await updateSiteSettings({
                          ...siteSettings,
                          allowReviewSubmissions: nextVal,
                        });
                        notify(
                          nextVal
                            ? 'Public review submissions enabled.'
                            : 'Public review submissions paused.'
                        );
                      } catch (err) {
                        notify(err instanceof Error ? err.message : 'Unable to update review intake.', true);
                      }
                    }}
                    className={`inline-flex items-center gap-2.5 px-3.5 py-2 rounded-xl border text-xs font-semibold transition-colors ${
                      siteSettings.allowReviewSubmissions
                        ? 'bg-[#EAF5FF] dark:bg-[#172C49] border-[#69B7F7] text-[#1677D2] dark:text-[#69B7F7]'
                        : 'bg-white dark:bg-[#111C2E] border-[#DCEBFA] dark:border-[#243652] text-[#173B63]/75 dark:text-slate-300'
                    }`}
                  >
                    <span>Public Review Intake:</span>
                    <span className="font-bold">
                      {siteSettings.allowReviewSubmissions ? 'ON' : 'OFF'}
                    </span>
                  </button>

                  <div className="flex gap-1.5 p-1 bg-white dark:bg-[#111C2E] border border-[#DCEBFA] dark:border-[#243652] rounded-xl w-fit">
                    {(['all', 'pending', 'approved', 'rejected'] as const).map((status) => (
                      <button
                        key={status}
                        type="button"
                        onClick={() => setReviewFilter(status)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-semibold capitalize transition-colors ${
                          reviewFilter === status
                            ? 'bg-[#1677D2] text-white'
                            : 'text-[#173B63]/75 dark:text-slate-300 hover:bg-[#F5F9FD] dark:hover:bg-[#17263D]'
                        }`}
                      >
                        {status}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {filteredReviews.length === 0 ? (
                <div className="rounded-2xl bg-white dark:bg-[#111C2E] border border-[#DCEBFA] dark:border-[#243652] p-10 text-center text-sm text-[#173B63]/65 dark:text-slate-400">
                  No student reviews match this filter.
                </div>
              ) : (
                <div className="space-y-4">
                  {filteredReviews.map((rev) => (
                    <div
                      key={rev.id}
                      className="rounded-2xl bg-white dark:bg-[#111C2E] border border-[#DCEBFA] dark:border-[#243652] p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
                    >
                      <div className="space-y-1.5 max-w-2xl">
                        <div className="flex flex-wrap items-center gap-3">
                          <span className="font-display font-bold text-base text-[#173B63] dark:text-white">
                            {rev.studentName}
                          </span>
                          <StarRating rating={rev.rating} />
                          <span
                            className={`text-xs font-semibold capitalize ${
                              rev.status === 'approved'
                                ? 'text-emerald-700 dark:text-emerald-400'
                                : rev.status === 'pending'
                                ? 'text-amber-700 dark:text-amber-400'
                                : 'text-red-700 dark:text-red-400'
                            }`}
                          >
                            {rev.status}
                          </span>
                          <span
                            className={`text-xs font-semibold ${
                              rev.published
                                ? 'text-[#1677D2] dark:text-[#69B7F7]'
                                : 'text-[#173B63]/50 dark:text-slate-500'
                            }`}
                          >
                            {rev.published ? 'Published' : 'Hidden'}
                          </span>
                          {rev.featured && (
                            <span className="text-xs font-semibold text-[#1677D2] dark:text-[#69B7F7]">
                              Featured
                            </span>
                          )}
                        </div>
                        <p className="text-sm text-[#173B63]/80 dark:text-slate-300">“{rev.reviewText}”</p>
                        <p className="text-xs text-[#173B63]/60 dark:text-slate-400">
                          {rev.courseName || 'General Track'} · {rev.reviewDate}
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        {rev.status !== 'approved' && (
                          <button
                            type="button"
                            onClick={async () => {
                              try {
                                await moderateReview(rev.id, 'approved');
                                notify(`Approved review by ${rev.studentName}.`);
                              } catch (err) {
                                notify(err instanceof Error ? err.message : 'Unable to approve review.', true);
                              }
                            }}
                            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800/70 text-xs font-semibold text-emerald-700 dark:text-emerald-300 hover:bg-emerald-100 dark:hover:bg-emerald-900/60"
                          >
                            <Check className="w-3.5 h-3.5" />
                            Approve
                          </button>
                        )}
                        {rev.status !== 'rejected' && (
                          <button
                            type="button"
                            onClick={async () => {
                              try {
                                await moderateReview(rev.id, 'rejected');
                                notify(`Rejected review by ${rev.studentName}.`);
                              } catch (err) {
                                notify(err instanceof Error ? err.message : 'Unable to reject review.', true);
                              }
                            }}
                            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-800/70 text-xs font-semibold text-amber-800 dark:text-amber-300 hover:bg-amber-100 dark:hover:bg-amber-900/60"
                          >
                            Reject
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={async () => {
                            try {
                              await updateReview(rev.id, { published: !rev.published });
                              notify(
                                `Review by ${rev.studentName} is now ${
                                  !rev.published ? 'Published' : 'Hidden'
                                }.`
                              );
                            } catch (err) {
                              notify(err instanceof Error ? err.message : 'Unable to update review visibility.', true);
                            }
                          }}
                          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#F5F9FD] dark:bg-[#17263D] border border-[#DCEBFA] dark:border-[#2B4163] text-xs font-semibold text-[#173B63] dark:text-slate-200"
                        >
                          {rev.published ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                          {rev.published ? 'Hide' : 'Publish'}
                        </button>
                        <button
                          type="button"
                          onClick={async () => {
                            try {
                              await updateReview(rev.id, { featured: !rev.featured });
                              notify(
                                `Review by ${rev.studentName} ${
                                  !rev.featured ? 'featured on Homepage.' : 'removed from featured.'
                                }`
                              );
                            } catch (err) {
                              notify(err instanceof Error ? err.message : 'Unable to feature review.', true);
                            }
                          }}
                          title={rev.featured ? 'Unfeature review' : 'Feature on homepage'}
                          className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border text-xs font-semibold ${
                            rev.featured
                              ? 'bg-[#EAF5FF] dark:bg-[#172C49] border-[#69B7F7] text-[#1677D2] dark:text-[#69B7F7]'
                              : 'bg-[#F5F9FD] dark:bg-[#17263D] border-[#DCEBFA] dark:border-[#2B4163] text-[#173B63]/75 dark:text-slate-300'
                          }`}
                        >
                          <Star className={`w-3.5 h-3.5 ${rev.featured ? 'fill-current' : ''}`} />
                          {rev.featured ? 'Featured' : 'Feature'}
                        </button>
                        <button
                          type="button"
                          onClick={() => openEditReviewModal(rev)}
                          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#EAF5FF] dark:bg-[#172C49] text-xs font-semibold text-[#173B63] dark:text-[#69B7F7]"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                          Edit
                        </button>
                        <button
                          type="button"
                          disabled={deletingId === rev.id}
                          onClick={async () => {
                            setDeletingId(rev.id);
                            try {
                              await deleteReview(rev.id);
                              notify('Permanently deleted review.');
                            } catch (err) {
                              notify(err instanceof Error ? err.message : 'Unable to delete review.', true);
                            } finally {
                              setDeletingId((cur) => (cur === rev.id ? null : cur));
                            }
                          }}
                          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-800/70 text-xs font-semibold text-red-700 dark:text-red-300 hover:bg-red-100 dark:hover:bg-red-900/60 disabled:opacity-50"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          {deletingId === rev.id ? 'Deleting...' : 'Delete'}
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* 8. GALLERY MANAGEMENT */}
          {activeTab === 'gallery' && <AdminGalleryTab notify={notify} />}

          {/* 9. HOMEPAGE CONTENT MANAGEMENT */}
          {activeTab === 'homepage' && <AdminHomepageTab notify={notify} />}

          {/* 10. ABOUT US MANAGEMENT */}
          {activeTab === 'about' && <AdminAboutTab notify={notify} />}

          {/* 11. CONTACT INFORMATION SETTINGS */}
          {activeTab === 'contact' && <AdminContactTab notify={notify} />}

          {/* 12. WEBSITE CONTROLS (12 TOGGLE SWITCHES) */}
          {activeTab === 'controls' && <AdminWebsiteControlsTab notify={notify} />}

          {/* 13. WEBSITE SETTINGS */}
          {activeTab === 'settings' && <AdminWebsiteSettingsTab notify={notify} />}
        </main>
      </div>

      {/* COURSE MODAL */}
      {(creatingCourse || editingCourse) && (
        <div
          className="fixed inset-0 z-50 bg-[#173B63]/50 dark:bg-black/70 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          onClick={() => {
            setCreatingCourse(false);
            setEditingCourse(null);
          }}
        >
          <div
            className="bg-white dark:bg-[#111C2E] rounded-2xl border border-[#DCEBFA] dark:border-[#243652] max-w-2xl w-full p-6 space-y-5 shadow-xl max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h2 className="font-display font-bold text-xl text-[#173B63] dark:text-white">
                {editingCourse ? 'Edit Course' : 'Add New Course'}
              </h2>
              <button
                type="button"
                onClick={() => {
                  setCreatingCourse(false);
                  setEditingCourse(null);
                }}
                className="p-1.5 rounded-lg bg-[#F5F9FD] dark:bg-[#17263D] text-[#173B63] dark:text-slate-200"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={saveCourseForm} className="space-y-4">
              <div>
                <label className="block text-sm font-semibold text-[#173B63] dark:text-slate-200 mb-1">Course Title *</label>
                <input
                  type="text"
                  required
                  value={courseForm.title}
                  onChange={(e) => setCourseForm((p) => ({ ...p, title: e.target.value }))}
                  className="w-full px-3.5 py-2 rounded-xl bg-[#F5F9FD] dark:bg-[#0E1829] border border-[#DCEBFA] dark:border-[#2B4163] text-sm text-[#173B63] dark:text-slate-100"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-sm font-semibold text-[#173B63] dark:text-slate-200 mb-1">Category</label>
                  <select
                    value={courseForm.category}
                    onChange={(e) =>
                      setCourseForm((p) => ({ ...p, category: e.target.value as CourseCategory }))
                    }
                    className="w-full px-3 py-2 rounded-xl bg-[#F5F9FD] dark:bg-[#0E1829] border border-[#DCEBFA] dark:border-[#2B4163] text-sm text-[#173B63] dark:text-slate-100"
                  >
                    {availableCategories.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-semibold text-[#173B63] dark:text-slate-200 mb-1">Level</label>
                  <select
                    value={courseForm.level}
                    onChange={(e) =>
                      setCourseForm((p) => ({ ...p, level: e.target.value as CourseLevel }))
                    }
                    className="w-full px-3 py-2 rounded-xl bg-[#F5F9FD] dark:bg-[#0E1829] border border-[#DCEBFA] dark:border-[#2B4163] text-sm text-[#173B63] dark:text-slate-100"
                  >
                    <option value="Beginner">Beginner</option>
                    <option value="Intermediate">Intermediate</option>
                    <option value="Advanced">Advanced</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-semibold text-[#173B63] dark:text-slate-200 mb-1">Visual Theme</label>
                  <select
                    value={courseForm.visualTheme}
                    onChange={(e) =>
                      setCourseForm((p) => ({
                        ...p,
                        visualTheme: e.target.value as Course['visualTheme'],
                      }))
                    }
                    className="w-full px-3 py-2 rounded-xl bg-[#F5F9FD] dark:bg-[#0E1829] border border-[#DCEBFA] dark:border-[#2B4163] text-sm text-[#173B63] dark:text-slate-100"
                  >
                    <option value="fullstack">Full-Stack</option>
                    <option value="frontend">Frontend</option>
                    <option value="design">UI/UX Design</option>
                    <option value="ecommerce">E-commerce</option>
                    <option value="marketing">Digital Marketing</option>
                    <option value="freelancing">Office & Freelancing</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-semibold text-[#173B63] dark:text-slate-200 mb-1">Duration</label>
                  <input
                    type="text"
                    value={courseForm.duration}
                    onChange={(e) => setCourseForm((p) => ({ ...p, duration: e.target.value }))}
                    className="w-full px-3.5 py-2 rounded-xl bg-[#F5F9FD] dark:bg-[#0E1829] border border-[#DCEBFA] dark:border-[#2B4163] text-sm text-[#173B63] dark:text-slate-100"
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-[#173B63] dark:text-slate-200 mb-1">Fee</label>
                  <input
                    type="text"
                    value={courseForm.fee}
                    onChange={(e) => setCourseForm((p) => ({ ...p, fee: e.target.value }))}
                    className="w-full px-3.5 py-2 rounded-xl bg-[#F5F9FD] dark:bg-[#0E1829] border border-[#DCEBFA] dark:border-[#2B4163] text-sm text-[#173B63] dark:text-slate-100"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-semibold text-[#173B63] dark:text-slate-200 mb-1">Schedule</label>
                  <input
                    type="text"
                    value={courseForm.schedule}
                    onChange={(e) => setCourseForm((p) => ({ ...p, schedule: e.target.value }))}
                    className="w-full px-3.5 py-2 rounded-xl bg-[#F5F9FD] dark:bg-[#0E1829] border border-[#DCEBFA] dark:border-[#2B4163] text-sm text-[#173B63] dark:text-slate-100"
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-[#173B63] dark:text-slate-200 mb-1">Format</label>
                  <select
                    value={courseForm.format}
                    onChange={(e) =>
                      setCourseForm((p) => ({
                        ...p,
                        format: e.target.value as Course['format'],
                      }))
                    }
                    className="w-full px-3 py-2 rounded-xl bg-[#F5F9FD] dark:bg-[#0E1829] border border-[#DCEBFA] dark:border-[#2B4163] text-sm text-[#173B63] dark:text-slate-100"
                  >
                    <option value="Online & On-Campus">Online & On-Campus</option>
                    <option value="On-Campus">On-Campus</option>
                    <option value="Online Live">Online Live</option>
                  </select>
                </div>
              </div>

              {/* Course Thumbnail Upload */}
              <div className="space-y-2">
                <label className="block text-sm font-semibold text-[#173B63] dark:text-slate-200">
                  Course Thumbnail Image (Optional)
                </label>
                <div className="flex flex-wrap items-center gap-3">
                  <label className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-[#EAF5FF] dark:bg-[#17263D] border border-[#CFE3F8] dark:border-[#2B4163] text-xs font-semibold text-[#1677D2] dark:text-[#69B7F7] hover:bg-[#DCEBFA] dark:hover:bg-[#1D314F] cursor-pointer">
                    <Upload className="w-3.5 h-3.5" />
                    {uploadingCourseImage ? 'Uploading...' : 'Upload Course Image'}
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp,image/gif"
                      className="sr-only"
                      disabled={uploadingCourseImage}
                      onChange={(e) => void handleCourseImageUpload(e.target.files?.[0])}
                    />
                  </label>
                  {courseForm.imageUrl && (
                    <button
                      type="button"
                      onClick={() => setCourseForm((p) => ({ ...p, imageUrl: '' }))}
                      className="text-xs font-semibold text-red-700 dark:text-red-400 hover:underline"
                    >
                      Remove Image
                    </button>
                  )}
                </div>
                {courseForm.imageUrl && (
                  <div className="w-48 aspect-[16/10] rounded-xl overflow-hidden border border-[#DCEBFA] dark:border-[#243652]">
                    <img
                      src={courseForm.imageUrl}
                      alt="Course thumbnail preview"
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  </div>
                )}
              </div>

              <div>
                <label className="block text-sm font-semibold text-[#173B63] dark:text-slate-200 mb-1">Short Description</label>
                <textarea
                  rows={2}
                  value={courseForm.shortDescription}
                  onChange={(e) =>
                    setCourseForm((p) => ({ ...p, shortDescription: e.target.value }))
                  }
                  className="w-full px-3.5 py-2 rounded-xl bg-[#F5F9FD] dark:bg-[#0E1829] border border-[#DCEBFA] dark:border-[#2B4163] text-sm text-[#173B63] dark:text-slate-100"
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-[#173B63] dark:text-slate-200 mb-1">Full Course Overview</label>
                <textarea
                  rows={3}
                  value={courseForm.fullDescription}
                  onChange={(e) =>
                    setCourseForm((p) => ({ ...p, fullDescription: e.target.value }))
                  }
                  className="w-full px-3.5 py-2 rounded-xl bg-[#F5F9FD] dark:bg-[#0E1829] border border-[#DCEBFA] dark:border-[#2B4163] text-sm text-[#173B63] dark:text-slate-100"
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-[#173B63] dark:text-slate-200 mb-1">
                  Learning Outcomes (One per line)
                </label>
                <textarea
                  rows={3}
                  value={courseForm.outcomesText}
                  onChange={(e) =>
                    setCourseForm((p) => ({ ...p, outcomesText: e.target.value }))
                  }
                  className="w-full px-3.5 py-2 rounded-xl bg-[#F5F9FD] dark:bg-[#0E1829] border border-[#DCEBFA] dark:border-[#2B4163] text-sm text-[#173B63] dark:text-slate-100"
                />
              </div>

              {/* Syllabus Modules Editor */}
              <div className="space-y-2.5 pt-2 border-t border-[#EAF5FF] dark:border-[#243652]">
                <div className="flex items-center justify-between">
                  <label className="block text-sm font-semibold text-[#173B63] dark:text-slate-200">
                    Course Syllabus Modules
                  </label>
                  <button
                    type="button"
                    onClick={() =>
                      setCourseForm((p) => ({
                        ...p,
                        curriculum: [
                          ...p.curriculum,
                          {
                            module: `0${p.curriculum.length + 1}. New Module`,
                            topicsText: 'Topic 1, Topic 2',
                          },
                        ],
                      }))
                    }
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#EAF5FF] dark:bg-[#172C49] text-xs font-semibold text-[#1677D2] dark:text-[#69B7F7]"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Add Module
                  </button>
                </div>

                <div className="space-y-2.5">
                  {courseForm.curriculum.map((mod, idx) => (
                    <div
                      key={idx}
                      className="rounded-xl bg-[#F5F9FD] dark:bg-[#0E1829] border border-[#DCEBFA] dark:border-[#243652] p-3 space-y-2"
                    >
                      <div className="flex items-center gap-2">
                        <input
                          type="text"
                          value={mod.module}
                          onChange={(e) => {
                            const val = e.target.value;
                            setCourseForm((p) => ({
                              ...p,
                              curriculum: p.curriculum.map((m, i) =>
                                i === idx ? { ...m, module: val } : m
                              ),
                            }));
                          }}
                          placeholder="Module title (e.g., 01. HTML & CSS Foundations)"
                          className="flex-1 px-3 py-1.5 rounded-lg bg-white dark:bg-[#111C2E] border border-[#DCEBFA] dark:border-[#2B4163] text-xs font-semibold text-[#173B63] dark:text-slate-100"
                        />
                        {courseForm.curriculum.length > 1 && (
                          <button
                            type="button"
                            onClick={() =>
                              setCourseForm((p) => ({
                                ...p,
                                curriculum: p.curriculum.filter((_, i) => i !== idx),
                              }))
                            }
                            aria-label="Remove module"
                            className="p-1.5 rounded-lg bg-red-50 dark:bg-red-950/50 text-red-700 dark:text-red-300"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                      <input
                        type="text"
                        value={mod.topicsText}
                        onChange={(e) => {
                          const val = e.target.value;
                          setCourseForm((p) => ({
                            ...p,
                            curriculum: p.curriculum.map((m, i) =>
                              i === idx ? { ...m, topicsText: val } : m
                            ),
                          }));
                        }}
                        placeholder="Topics (comma-separated)"
                        className="w-full px-3 py-1.5 rounded-lg bg-white dark:bg-[#111C2E] border border-[#DCEBFA] dark:border-[#2B4163] text-xs text-[#173B63] dark:text-slate-200"
                      />
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-5 pt-1">
                <label className="flex items-center gap-2 text-sm text-[#173B63] dark:text-slate-200">
                  <input
                    type="checkbox"
                    checked={courseForm.published}
                    onChange={(e) => setCourseForm((p) => ({ ...p, published: e.target.checked }))}
                  />
                  Published on public website
                </label>
                <label className="flex items-center gap-2 text-sm text-[#173B63] dark:text-slate-200">
                  <input
                    type="checkbox"
                    checked={courseForm.featured}
                    onChange={(e) => setCourseForm((p) => ({ ...p, featured: e.target.checked }))}
                  />
                  Feature on Homepage
                </label>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setCreatingCourse(false);
                    setEditingCourse(null);
                  }}
                  className="px-4 py-2 rounded-xl bg-[#F5F9FD] dark:bg-[#17263D] text-sm font-semibold text-[#173B63] dark:text-slate-200"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={uploadingCourseImage}
                  className="px-5 py-2 rounded-xl bg-[#1677D2] text-white text-sm font-semibold hover:bg-[#1362B0] disabled:opacity-60"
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
          className="fixed inset-0 z-50 bg-[#173B63]/50 dark:bg-black/70 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          onClick={() => {
            setCreatingStory(false);
            setEditingStory(null);
          }}
        >
          <div
            className="bg-white dark:bg-[#111C2E] rounded-2xl border border-[#DCEBFA] dark:border-[#243652] max-w-xl w-full p-6 space-y-5 shadow-xl max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h2 className="font-display font-bold text-xl text-[#173B63] dark:text-white">
                {editingStory ? 'Edit Success Story' : 'Add Success Story'}
              </h2>
              <button
                type="button"
                onClick={() => {
                  setCreatingStory(false);
                  setEditingStory(null);
                }}
                className="p-1.5 rounded-lg bg-[#F5F9FD] dark:bg-[#17263D] text-[#173B63] dark:text-slate-200"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={saveStoryForm} className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-semibold text-[#173B63] dark:text-slate-200 mb-1">Student Name *</label>
                  <input
                    type="text"
                    required
                    value={storyForm.studentName}
                    onChange={(e) => setStoryForm((p) => ({ ...p, studentName: e.target.value }))}
                    className="w-full px-3.5 py-2 rounded-xl bg-[#F5F9FD] dark:bg-[#0E1829] border border-[#DCEBFA] dark:border-[#2B4163] text-sm text-[#173B63] dark:text-slate-100"
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-[#173B63] dark:text-slate-200 mb-1">Cohort</label>
                  <input
                    type="text"
                    value={storyForm.cohort}
                    onChange={(e) => setStoryForm((p) => ({ ...p, cohort: e.target.value }))}
                    className="w-full px-3.5 py-2 rounded-xl bg-[#F5F9FD] dark:bg-[#0E1829] border border-[#DCEBFA] dark:border-[#2B4163] text-sm text-[#173B63] dark:text-slate-100"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-semibold text-[#173B63] dark:text-slate-200 mb-1">Course Completed</label>
                  <input
                    type="text"
                    value={storyForm.courseCompleted}
                    onChange={(e) => setStoryForm((p) => ({ ...p, courseCompleted: e.target.value }))}
                    className="w-full px-3.5 py-2 rounded-xl bg-[#F5F9FD] dark:bg-[#0E1829] border border-[#DCEBFA] dark:border-[#2B4163] text-sm text-[#173B63] dark:text-slate-100"
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-[#173B63] dark:text-slate-200 mb-1">Avatar Tone (Fallback)</label>
                  <select
                    value={storyForm.avatarTone}
                    onChange={(e) =>
                      setStoryForm((p) => ({
                        ...p,
                        avatarTone: e.target.value as SuccessStory['avatarTone'],
                      }))
                    }
                    className="w-full px-3 py-2 rounded-xl bg-[#F5F9FD] dark:bg-[#0E1829] border border-[#DCEBFA] dark:border-[#2B4163] text-sm text-[#173B63] dark:text-slate-100"
                  >
                    <option value="blue">Primary Blue</option>
                    <option value="navy">Dark Navy</option>
                    <option value="sky">Soft Sky</option>
                    <option value="teal">Deep Teal</option>
                    <option value="indigo">Indigo</option>
                  </select>
                </div>
              </div>

              {/* Student Photo Upload */}
              <div className="space-y-2">
                <label className="block text-sm font-semibold text-[#173B63] dark:text-slate-200">
                  Student Photo (Optional)
                </label>
                <div className="flex flex-wrap items-center gap-3">
                  <label className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-[#EAF5FF] dark:bg-[#17263D] border border-[#CFE3F8] dark:border-[#2B4163] text-xs font-semibold text-[#1677D2] dark:text-[#69B7F7] hover:bg-[#DCEBFA] dark:hover:bg-[#1D314F] cursor-pointer">
                    <Upload className="w-3.5 h-3.5" />
                    {uploadingStoryPhoto ? 'Uploading...' : 'Upload Student Photo'}
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp,image/gif"
                      className="sr-only"
                      disabled={uploadingStoryPhoto}
                      onChange={(e) => void handleStoryPhotoUpload(e.target.files?.[0])}
                    />
                  </label>
                  {storyForm.photoUrl && (
                    <button
                      type="button"
                      onClick={() => setStoryForm((p) => ({ ...p, photoUrl: '' }))}
                      className="text-xs font-semibold text-red-700 dark:text-red-400 hover:underline"
                    >
                      Remove Photo
                    </button>
                  )}
                </div>
                {storyForm.photoUrl && (
                  <img
                    src={storyForm.photoUrl}
                    alt="Student preview"
                    referrerPolicy="no-referrer"
                    className="w-16 h-16 rounded-2xl object-cover border border-[#DCEBFA] dark:border-[#243652]"
                  />
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-semibold text-[#173B63] dark:text-slate-200 mb-1">Current Role</label>
                  <input
                    type="text"
                    value={storyForm.currentRole}
                    onChange={(e) => setStoryForm((p) => ({ ...p, currentRole: e.target.value }))}
                    className="w-full px-3.5 py-2 rounded-xl bg-[#F5F9FD] dark:bg-[#0E1829] border border-[#DCEBFA] dark:border-[#2B4163] text-sm text-[#173B63] dark:text-slate-100"
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-[#173B63] dark:text-slate-200 mb-1">Key Achievement</label>
                  <input
                    type="text"
                    value={storyForm.achievement}
                    onChange={(e) => setStoryForm((p) => ({ ...p, achievement: e.target.value }))}
                    className="w-full px-3.5 py-2 rounded-xl bg-[#F5F9FD] dark:bg-[#0E1829] border border-[#DCEBFA] dark:border-[#2B4163] text-sm text-[#173B63] dark:text-slate-100"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-semibold text-[#173B63] dark:text-slate-200 mb-1">Short Testimonial</label>
                <textarea
                  rows={2}
                  value={storyForm.shortTestimonial}
                  onChange={(e) =>
                    setStoryForm((p) => ({ ...p, shortTestimonial: e.target.value }))
                  }
                  className="w-full px-3.5 py-2 rounded-xl bg-[#F5F9FD] dark:bg-[#0E1829] border border-[#DCEBFA] dark:border-[#2B4163] text-sm text-[#173B63] dark:text-slate-100"
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-[#173B63] dark:text-slate-200 mb-1">Full Story Narrative</label>
                <textarea
                  rows={3}
                  value={storyForm.fullStory}
                  onChange={(e) => setStoryForm((p) => ({ ...p, fullStory: e.target.value }))}
                  className="w-full px-3.5 py-2 rounded-xl bg-[#F5F9FD] dark:bg-[#0E1829] border border-[#DCEBFA] dark:border-[#2B4163] text-sm text-[#173B63] dark:text-slate-100"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-semibold text-[#173B63] dark:text-slate-200 mb-1">Before Joining</label>
                  <input
                    type="text"
                    value={storyForm.beforeText}
                    onChange={(e) => setStoryForm((p) => ({ ...p, beforeText: e.target.value }))}
                    className="w-full px-3.5 py-2 rounded-xl bg-[#F5F9FD] dark:bg-[#0E1829] border border-[#DCEBFA] dark:border-[#2B4163] text-sm text-[#173B63] dark:text-slate-100"
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-[#173B63] dark:text-slate-200 mb-1">After Graduation</label>
                  <input
                    type="text"
                    value={storyForm.outcomeText}
                    onChange={(e) => setStoryForm((p) => ({ ...p, outcomeText: e.target.value }))}
                    className="w-full px-3.5 py-2 rounded-xl bg-[#F5F9FD] dark:bg-[#0E1829] border border-[#DCEBFA] dark:border-[#2B4163] text-sm text-[#173B63] dark:text-slate-100"
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-5 pt-1">
                <label className="flex items-center gap-2 text-sm text-[#173B63] dark:text-slate-200">
                  <input
                    type="checkbox"
                    checked={storyForm.published}
                    onChange={(e) => setStoryForm((p) => ({ ...p, published: e.target.checked }))}
                  />
                  Published on public website
                </label>
                <label className="flex items-center gap-2 text-sm text-[#173B63] dark:text-slate-200">
                  <input
                    type="checkbox"
                    checked={storyForm.featured}
                    onChange={(e) => setStoryForm((p) => ({ ...p, featured: e.target.checked }))}
                  />
                  Feature on Homepage
                </label>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setCreatingStory(false);
                    setEditingStory(null);
                  }}
                  className="px-4 py-2 rounded-xl bg-[#F5F9FD] dark:bg-[#17263D] text-sm font-semibold text-[#173B63] dark:text-slate-200"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={uploadingStoryPhoto}
                  className="px-5 py-2 rounded-xl bg-[#1677D2] text-white text-sm font-semibold hover:bg-[#1362B0] disabled:opacity-60"
                >
                  Save Story
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* PROJECT MODAL (WITH SCREENSHOT UPLOAD + LIVE/GITHUB LINKS + HIGHLIGHTS) */}
      {(creatingProject || editingProject) && (
        <div
          className="fixed inset-0 z-50 bg-[#173B63]/50 dark:bg-black/70 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          onClick={() => {
            setCreatingProject(false);
            setEditingProject(null);
          }}
        >
          <div
            className="bg-white dark:bg-[#111C2E] rounded-2xl border border-[#DCEBFA] dark:border-[#243652] max-w-xl w-full p-6 space-y-5 shadow-xl max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h2 className="font-display font-bold text-xl text-[#173B63] dark:text-white">
                {editingProject ? 'Edit Student Project' : 'Add Student Project'}
              </h2>
              <button
                type="button"
                onClick={() => {
                  setCreatingProject(false);
                  setEditingProject(null);
                }}
                className="p-1.5 rounded-lg bg-[#F5F9FD] dark:bg-[#17263D] text-[#173B63] dark:text-slate-200"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={saveProjectForm} className="space-y-4">
              <div>
                <label className="block text-sm font-semibold text-[#173B63] dark:text-slate-200 mb-1">Project Title *</label>
                <input
                  type="text"
                  required
                  value={projectForm.title}
                  onChange={(e) => setProjectForm((p) => ({ ...p, title: e.target.value }))}
                  className="w-full px-3.5 py-2 rounded-xl bg-[#F5F9FD] dark:bg-[#0E1829] border border-[#DCEBFA] dark:border-[#2B4163] text-sm text-[#173B63] dark:text-slate-100"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-sm font-semibold text-[#173B63] dark:text-slate-200 mb-1">Student Author</label>
                  <input
                    type="text"
                    value={projectForm.studentAuthor}
                    onChange={(e) =>
                      setProjectForm((p) => ({ ...p, studentAuthor: e.target.value }))
                    }
                    className="w-full px-3.5 py-2 rounded-xl bg-[#F5F9FD] dark:bg-[#0E1829] border border-[#DCEBFA] dark:border-[#2B4163] text-sm text-[#173B63] dark:text-slate-100"
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-[#173B63] dark:text-slate-200 mb-1">Category</label>
                  <select
                    value={projectForm.category}
                    onChange={(e) =>
                      setProjectForm((p) => ({
                        ...p,
                        category: e.target.value as ProjectCategory,
                      }))
                    }
                    className="w-full px-3 py-2 rounded-xl bg-[#F5F9FD] dark:bg-[#0E1829] border border-[#DCEBFA] dark:border-[#2B4163] text-sm text-[#173B63] dark:text-slate-100"
                  >
                    <option value="Web Development">Web Development</option>
                    <option value="E-commerce">E-commerce</option>
                    <option value="Business Websites">Business Websites</option>
                    <option value="Portfolio Websites">Portfolio Websites</option>
                    <option value="Other Projects">Other Projects</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-semibold text-[#173B63] dark:text-slate-200 mb-1">Mockup Style</label>
                  <select
                    value={projectForm.visualScheme}
                    onChange={(e) =>
                      setProjectForm((p) => ({
                        ...p,
                        visualScheme: e.target.value as StudentProject['visualScheme'],
                      }))
                    }
                    className="w-full px-3 py-2 rounded-xl bg-[#F5F9FD] dark:bg-[#0E1829] border border-[#DCEBFA] dark:border-[#2B4163] text-sm text-[#173B63] dark:text-slate-100"
                  >
                    <option value="saas">SaaS Dashboard</option>
                    <option value="storefront">E-commerce Storefront</option>
                    <option value="agency">Digital Agency</option>
                    <option value="portfolio">Creative Portfolio</option>
                    <option value="clinic">Clinic / Booking</option>
                    <option value="lms">Learning Platform</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-semibold text-[#173B63] dark:text-slate-200 mb-1">
                    Live Website URL
                  </label>
                  <input
                    type="url"
                    value={projectForm.liveUrl}
                    onChange={(e) => setProjectForm((p) => ({ ...p, liveUrl: e.target.value }))}
                    placeholder="https://student-project.com"
                    className="w-full px-3.5 py-2 rounded-xl bg-[#F5F9FD] dark:bg-[#0E1829] border border-[#DCEBFA] dark:border-[#2B4163] text-sm text-[#173B63] dark:text-slate-100"
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-[#173B63] dark:text-slate-200 mb-1">
                    GitHub URL (Optional)
                  </label>
                  <input
                    type="url"
                    value={projectForm.githubUrl}
                    onChange={(e) => setProjectForm((p) => ({ ...p, githubUrl: e.target.value }))}
                    placeholder="https://github.com/..."
                    className="w-full px-3.5 py-2 rounded-xl bg-[#F5F9FD] dark:bg-[#0E1829] border border-[#DCEBFA] dark:border-[#2B4163] text-sm text-[#173B63] dark:text-slate-100"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <label className="block text-sm font-semibold text-[#173B63] dark:text-slate-200">
                  Project Screenshot (Optional)
                </label>
                <div className="flex flex-wrap items-center gap-3">
                  <label className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-[#EAF5FF] dark:bg-[#17263D] border border-[#CFE3F8] dark:border-[#2B4163] text-xs font-semibold text-[#1677D2] dark:text-[#69B7F7] hover:bg-[#DCEBFA] dark:hover:bg-[#1D314F] cursor-pointer">
                    <Upload className="w-3.5 h-3.5" />
                    {uploadingScreenshot ? 'Uploading...' : 'Upload Screenshot'}
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp,image/gif"
                      className="sr-only"
                      disabled={uploadingScreenshot}
                      onChange={(e) => void handleProjectScreenshotUpload(e.target.files?.[0])}
                    />
                  </label>
                  {projectForm.screenshotUrl && (
                    <button
                      type="button"
                      onClick={() => setProjectForm((p) => ({ ...p, screenshotUrl: '' }))}
                      className="text-xs font-semibold text-red-700 dark:text-red-400 hover:underline"
                    >
                      Remove Screenshot
                    </button>
                  )}
                </div>
                {projectForm.screenshotUrl && (
                  <div className="w-48 aspect-[16/10] rounded-xl overflow-hidden border border-[#DCEBFA] dark:border-[#243652]">
                    <img
                      src={projectForm.screenshotUrl}
                      alt="Project screenshot preview"
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  </div>
                )}
              </div>

              <div>
                <label className="block text-sm font-semibold text-[#173B63] dark:text-slate-200 mb-1">
                  Technologies (Comma-separated)
                </label>
                <input
                  type="text"
                  value={projectForm.technologiesText}
                  onChange={(e) =>
                    setProjectForm((p) => ({ ...p, technologiesText: e.target.value }))
                  }
                  className="w-full px-3.5 py-2 rounded-xl bg-[#F5F9FD] dark:bg-[#0E1829] border border-[#DCEBFA] dark:border-[#2B4163] text-sm text-[#173B63] dark:text-slate-100"
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-[#173B63] dark:text-slate-200 mb-1">
                  Key Project Highlights (One per line)
                </label>
                <textarea
                  rows={2}
                  value={projectForm.highlightsText}
                  onChange={(e) =>
                    setProjectForm((p) => ({ ...p, highlightsText: e.target.value }))
                  }
                  className="w-full px-3.5 py-2 rounded-xl bg-[#F5F9FD] dark:bg-[#0E1829] border border-[#DCEBFA] dark:border-[#2B4163] text-sm text-[#173B63] dark:text-slate-100"
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-[#173B63] dark:text-slate-200 mb-1">Description</label>
                <textarea
                  rows={3}
                  value={projectForm.description}
                  onChange={(e) => setProjectForm((p) => ({ ...p, description: e.target.value }))}
                  className="w-full px-3.5 py-2 rounded-xl bg-[#F5F9FD] dark:bg-[#0E1829] border border-[#DCEBFA] dark:border-[#2B4163] text-sm text-[#173B63] dark:text-slate-100"
                />
              </div>

              <div className="flex flex-wrap items-center gap-5 pt-1">
                <label className="flex items-center gap-2 text-sm text-[#173B63] dark:text-slate-200">
                  <input
                    type="checkbox"
                    checked={projectForm.published}
                    onChange={(e) => setProjectForm((p) => ({ ...p, published: e.target.checked }))}
                  />
                  Published on public website
                </label>
                <label className="flex items-center gap-2 text-sm text-[#173B63] dark:text-slate-200">
                  <input
                    type="checkbox"
                    checked={projectForm.featured}
                    onChange={(e) => setProjectForm((p) => ({ ...p, featured: e.target.checked }))}
                  />
                  Feature on Homepage
                </label>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setCreatingProject(false);
                    setEditingProject(null);
                  }}
                  className="px-4 py-2 rounded-xl bg-[#F5F9FD] dark:bg-[#17263D] text-sm font-semibold text-[#173B63] dark:text-slate-200"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={uploadingScreenshot}
                  className="px-5 py-2 rounded-xl bg-[#1677D2] text-white text-sm font-semibold hover:bg-[#1362B0] disabled:opacity-60"
                >
                  Save Project
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* EDIT REVIEW MODAL */}
      {editingReview && (
        <div
          className="fixed inset-0 z-50 bg-[#173B63]/50 dark:bg-black/70 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          onClick={() => setEditingReview(null)}
        >
          <div
            className="bg-white dark:bg-[#111C2E] rounded-2xl border border-[#DCEBFA] dark:border-[#243652] max-w-lg w-full p-6 space-y-5 shadow-xl max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h2 className="font-display font-bold text-xl text-[#173B63] dark:text-white">
                Edit Student Review
              </h2>
              <button
                type="button"
                onClick={() => setEditingReview(null)}
                className="p-1.5 rounded-lg bg-[#F5F9FD] dark:bg-[#17263D] text-[#173B63] dark:text-slate-200"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={saveReviewForm} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-semibold text-[#173B63] dark:text-slate-200 mb-1">Student Name *</label>
                  <input
                    type="text"
                    required
                    value={reviewForm.studentName}
                    onChange={(e) => setReviewForm((p) => ({ ...p, studentName: e.target.value }))}
                    className="w-full px-3.5 py-2 rounded-xl bg-[#F5F9FD] dark:bg-[#0E1829] border border-[#DCEBFA] dark:border-[#2B4163] text-sm text-[#173B63] dark:text-slate-100"
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-[#173B63] dark:text-slate-200 mb-1">Course / Track</label>
                  <input
                    type="text"
                    value={reviewForm.courseName}
                    onChange={(e) => setReviewForm((p) => ({ ...p, courseName: e.target.value }))}
                    className="w-full px-3.5 py-2 rounded-xl bg-[#F5F9FD] dark:bg-[#0E1829] border border-[#DCEBFA] dark:border-[#2B4163] text-sm text-[#173B63] dark:text-slate-100"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-sm font-semibold text-[#173B63] dark:text-slate-200 mb-1">Rating</label>
                  <select
                    value={reviewForm.rating}
                    onChange={(e) =>
                      setReviewForm((p) => ({ ...p, rating: Number(e.target.value) }))
                    }
                    className="w-full px-3 py-2 rounded-xl bg-[#F5F9FD] dark:bg-[#0E1829] border border-[#DCEBFA] dark:border-[#2B4163] text-sm text-[#173B63] dark:text-slate-100"
                  >
                    {[5, 4, 3, 2, 1].map((n) => (
                      <option key={n} value={n}>
                        {n} Stars
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-semibold text-[#173B63] dark:text-slate-200 mb-1">Date Label</label>
                  <input
                    type="text"
                    value={reviewForm.reviewDate}
                    onChange={(e) => setReviewForm((p) => ({ ...p, reviewDate: e.target.value }))}
                    className="w-full px-3 py-2 rounded-xl bg-[#F5F9FD] dark:bg-[#0E1829] border border-[#DCEBFA] dark:border-[#2B4163] text-sm text-[#173B63] dark:text-slate-100"
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-[#173B63] dark:text-slate-200 mb-1">Moderation Status</label>
                  <select
                    value={reviewForm.status}
                    onChange={(e) =>
                      setReviewForm((p) => ({
                        ...p,
                        status: e.target.value as ReviewModerationStatus,
                      }))
                    }
                    className="w-full px-3 py-2 rounded-xl bg-[#F5F9FD] dark:bg-[#0E1829] border border-[#DCEBFA] dark:border-[#2B4163] text-sm text-[#173B63] dark:text-slate-100"
                  >
                    <option value="approved">Approved</option>
                    <option value="pending">Pending</option>
                    <option value="rejected">Rejected</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-sm font-semibold text-[#173B63] dark:text-slate-200 mb-1">Review Text *</label>
                <textarea
                  rows={4}
                  required
                  value={reviewForm.reviewText}
                  onChange={(e) => setReviewForm((p) => ({ ...p, reviewText: e.target.value }))}
                  className="w-full px-3.5 py-2 rounded-xl bg-[#F5F9FD] dark:bg-[#0E1829] border border-[#DCEBFA] dark:border-[#2B4163] text-sm text-[#173B63] dark:text-slate-100"
                />
              </div>

              <div className="flex flex-wrap items-center gap-5">
                <label className="flex items-center gap-2 text-sm text-[#173B63] dark:text-slate-200">
                  <input
                    type="checkbox"
                    checked={reviewForm.published}
                    onChange={(e) => setReviewForm((p) => ({ ...p, published: e.target.checked }))}
                  />
                  Published on public website
                </label>
                <label className="flex items-center gap-2 text-sm text-[#173B63] dark:text-slate-200">
                  <input
                    type="checkbox"
                    checked={reviewForm.featured}
                    onChange={(e) => setReviewForm((p) => ({ ...p, featured: e.target.checked }))}
                  />
                  Feature on Homepage
                </label>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingReview(null)}
                  className="px-4 py-2 rounded-xl bg-[#F5F9FD] dark:bg-[#17263D] text-sm font-semibold text-[#173B63] dark:text-slate-200"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-[#1677D2] text-white text-sm font-semibold hover:bg-[#1362B0]"
                >
                  Save Review
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ADMISSION & STUDENT RECORD INSPECT MODAL */}
      {viewingAdmission && (
        <div
          className="fixed inset-0 z-50 bg-[#173B63]/50 dark:bg-black/70 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          onClick={() => setViewingAdmission(null)}
        >
          <div
            className="bg-white dark:bg-[#111C2E] rounded-2xl border border-[#DCEBFA] dark:border-[#243652] max-w-lg w-full p-6 space-y-4 shadow-xl max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <div>
                <p className="font-mono text-xs text-[#1677D2] dark:text-[#69B7F7]">{viewingAdmission.referenceCode}</p>
                <h2 className="font-display font-bold text-xl text-[#173B63] dark:text-white">
                  {viewingAdmission.fullName}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setViewingAdmission(null)}
                className="p-1.5 rounded-lg bg-[#F5F9FD] dark:bg-[#17263D] text-[#173B63] dark:text-slate-200"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <dl className="grid grid-cols-2 gap-3 text-sm bg-[#F5F9FD] dark:bg-[#0E1829] border border-[#DCEBFA] dark:border-[#243652] rounded-xl p-4">
              <div>
                <dt className="text-xs text-[#173B63]/65 dark:text-slate-400">Father’s Name</dt>
                <dd className="font-semibold text-[#173B63] dark:text-white">{viewingAdmission.fatherName}</dd>
              </div>
              <div>
                <dt className="text-xs text-[#173B63]/65 dark:text-slate-400">WhatsApp</dt>
                <dd className="font-semibold text-[#173B63] dark:text-white tabular-nums">{viewingAdmission.whatsappNumber}</dd>
              </div>
              <div>
                <dt className="text-xs text-[#173B63]/65 dark:text-slate-400">Email</dt>
                <dd className="font-semibold text-[#173B63] dark:text-white break-all">{viewingAdmission.email}</dd>
              </div>
              <div>
                <dt className="text-xs text-[#173B63]/65 dark:text-slate-400">City</dt>
                <dd className="font-semibold text-[#173B63] dark:text-white">{viewingAdmission.city}</dd>
              </div>
              <div>
                <dt className="text-xs text-[#173B63]/65 dark:text-slate-400">Course</dt>
                <dd className="font-semibold text-[#1677D2] dark:text-[#69B7F7]">{viewingAdmission.courseTitle}</dd>
              </div>
              <div>
                <dt className="text-xs text-[#173B63]/65 dark:text-slate-400">Qualification</dt>
                <dd className="font-semibold text-[#173B63] dark:text-white">{viewingAdmission.educationQualification}</dd>
              </div>
              <div>
                <dt className="text-xs text-[#173B63]/65 dark:text-slate-400">Preferred Timing</dt>
                <dd className="font-semibold text-[#173B63] dark:text-white">{viewingAdmission.preferredTiming}</dd>
              </div>
              <div>
                <dt className="text-xs text-[#173B63]/65 dark:text-slate-400">Study Mode</dt>
                <dd className="font-semibold text-[#173B63] dark:text-white">{viewingAdmission.studyMode}</dd>
              </div>
            </dl>

            {viewingAdmission.additionalMessage && (
              <div className="text-sm text-[#173B63]/80 dark:text-slate-300">
                <p className="text-xs font-semibold text-[#173B63]/65 dark:text-slate-400 mb-1">Applicant Note</p>
                <p>{viewingAdmission.additionalMessage}</p>
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-[#173B63]/75 dark:text-slate-300 mb-1">
                Super Admin Notes / Batch Assignment
              </label>
              <textarea
                rows={2}
                value={adminNoteDraft}
                onChange={(e) => setAdminNoteDraft(e.target.value)}
                placeholder="e.g., Fee verified, assigned to Batch 2026 Evening..."
                className="w-full px-3 py-2 rounded-xl bg-[#F5F9FD] dark:bg-[#0E1829] border border-[#DCEBFA] dark:border-[#2B4163] text-sm text-[#173B63] dark:text-slate-100"
              />
            </div>

            <div className="flex flex-wrap justify-between gap-2 pt-2">
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={async () => {
                    try {
                      await updateAdmissionStatus(viewingAdmission.id, 'Approved', adminNoteDraft);
                      setViewingAdmission(null);
                      notify(`Approved ${viewingAdmission.fullName}.`);
                    } catch (err) {
                      notify(err instanceof Error ? err.message : 'Unable to approve application.', true);
                    }
                  }}
                  className="px-3.5 py-2 rounded-xl bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-700"
                >
                  Approve
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    try {
                      await updateAdmissionStatus(viewingAdmission.id, 'Enrolled', adminNoteDraft);
                      setViewingAdmission(null);
                      notify(`Enrolled ${viewingAdmission.fullName}.`);
                    } catch (err) {
                      notify(err instanceof Error ? err.message : 'Unable to enroll applicant.', true);
                    }
                  }}
                  className="px-3.5 py-2 rounded-xl bg-[#1677D2] text-white text-xs font-semibold hover:bg-[#1362B0]"
                >
                  Mark Enrolled
                </button>
              </div>
              <button
                type="button"
                onClick={async () => {
                  try {
                    await updateAdmissionStatus(
                      viewingAdmission.id,
                      viewingAdmission.status,
                      adminNoteDraft
                    );
                    setViewingAdmission(null);
                    notify('Student notes saved.');
                  } catch (err) {
                    notify(err instanceof Error ? err.message : 'Unable to save student notes.', true);
                  }
                }}
                className="px-4 py-2 rounded-xl bg-[#F5F9FD] dark:bg-[#17263D] border border-[#DCEBFA] dark:border-[#2B4163] text-[#173B63] dark:text-slate-200 text-xs font-semibold"
              >
                Save Notes & Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
