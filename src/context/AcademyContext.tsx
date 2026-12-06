import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import {
  INITIAL_ABOUT_CONTENT,
  INITIAL_HOMEPAGE_CONTENT,
  INITIAL_SITE_SETTINGS,
  INITIAL_WEBSITE_CONTROLS,
} from '../data/academyData';
import { apiRequest } from '../lib/api';
import {
  AboutContent,
  AcademyBootstrapPayload,
  AdmissionApplication,
  AdmissionStatus,
  AdminBootstrapPayload,
  ContactInquiry,
  Course,
  GalleryItem,
  HomepageContent,
  ReviewModerationStatus,
  SiteSettings,
  StudentProject,
  StudentReview,
  SuccessStory,
  WebsiteControls,
} from '../types/academy';

interface AdminAuthState {
  checked: boolean;
  authenticated: boolean;
  email: string;
  setupRequired: boolean;
}

interface AcademyContextValue {
  courses: Course[];
  stories: SuccessStory[];
  projects: StudentProject[];
  reviews: StudentReview[];
  gallery: GalleryItem[];
  homepageContent: HomepageContent;
  aboutContent: AboutContent;
  siteSettings: SiteSettings;
  admissions: AdmissionApplication[];
  contactInquiries: ContactInquiry[];
  publicLoaded: boolean;
  adminAuth: AdminAuthState;
  refreshPublicData: () => Promise<void>;
  refreshAdminData: () => Promise<void>;
  checkAdminAuth: () => Promise<{ authenticated: boolean; setupRequired: boolean }>;
  logoutAdmin: () => Promise<void>;
  buildWhatsAppUrl: (customMessage?: string) => string;
  submitAdmission: (
    data: Omit<AdmissionApplication, 'id' | 'referenceCode' | 'submittedAt' | 'status' | 'courseTitle'>
  ) => Promise<AdmissionApplication>;
  addReview: (review: {
    studentName: string;
    rating: number;
    reviewText: string;
    courseName?: string;
  }) => Promise<{ message: string }>;
  submitContactInquiry: (inquiry: {
    name: string;
    email: string;
    subject: string;
    message: string;
  }) => Promise<ContactInquiry>;
  // Super Admin actions
  addCourse: (course: Omit<Course, 'id' | 'slug'>) => Promise<void>;
  updateCourse: (id: string, updates: Partial<Course>) => Promise<void>;
  deleteCourse: (id: string) => Promise<void>;
  addStory: (story: Omit<SuccessStory, 'id' | 'initials'>) => Promise<void>;
  updateStory: (id: string, updates: Partial<SuccessStory>) => Promise<void>;
  deleteStory: (id: string) => Promise<void>;
  addProject: (project: Omit<StudentProject, 'id'>) => Promise<void>;
  updateProject: (id: string, updates: Partial<StudentProject>) => Promise<void>;
  deleteProject: (id: string) => Promise<void>;
  moderateReview: (id: string, status: ReviewModerationStatus) => Promise<void>;
  updateReview: (id: string, updates: Partial<StudentReview>) => Promise<void>;
  deleteReview: (id: string) => Promise<void>;
  updateAdmissionStatus: (id: string, status: AdmissionStatus, adminNotes?: string) => Promise<void>;
  deleteAdmission: (id: string) => Promise<void>;
  addGalleryItem: (item: Omit<GalleryItem, 'id' | 'createdAt'>) => Promise<void>;
  updateGalleryItem: (id: string, updates: Partial<GalleryItem>) => Promise<void>;
  deleteGalleryItem: (id: string) => Promise<void>;
  updateInquiryStatus: (id: string, status: 'New' | 'Reviewed') => Promise<void>;
  replyInquiry: (id: string, updates: { status?: 'New' | 'Reviewed'; adminReply?: string }) => Promise<void>;
  deleteInquiry: (id: string) => Promise<void>;
  updateHomepageContent: (updates: HomepageContent) => Promise<void>;
  updateAboutContent: (updates: AboutContent) => Promise<void>;
  updateSiteSettings: (updates: SiteSettings) => Promise<void>;
  updateWebsiteControls: (controls: WebsiteControls) => Promise<void>;
}

const AcademyContext = createContext<AcademyContextValue | undefined>(undefined);

export function AcademyProvider({ children }: { children: React.ReactNode }) {
  const [courses, setCourses] = useState<Course[]>([]);
  const [stories, setStories] = useState<SuccessStory[]>([]);
  const [projects, setProjects] = useState<StudentProject[]>([]);
  const [reviews, setReviews] = useState<StudentReview[]>([]);
  const [gallery, setGallery] = useState<GalleryItem[]>([]);
  const [homepageContent, setHomepageContent] = useState<HomepageContent>(INITIAL_HOMEPAGE_CONTENT);
  const [aboutContent, setAboutContent] = useState<AboutContent>(INITIAL_ABOUT_CONTENT);
  const [siteSettings, setSiteSettings] = useState<SiteSettings>(INITIAL_SITE_SETTINGS);
  const [admissions, setAdmissions] = useState<AdmissionApplication[]>([]);
  const [contactInquiries, setContactInquiries] = useState<ContactInquiry[]>([]);
  const [publicLoaded, setPublicLoaded] = useState(false);

  const mutationEpochRef = useRef(0);
  const publicReqSeqRef = useRef(0);
  const adminReqSeqRef = useRef(0);

  const [adminAuth, setAdminAuth] = useState<AdminAuthState>({
    checked: false,
    authenticated: false,
    email: '',
    setupRequired: false,
  });

  const mergeHomepage = (incoming?: HomepageContent): HomepageContent => ({
    ...INITIAL_HOMEPAGE_CONTENT,
    ...(incoming || {}),
    promoBanner: {
      ...INITIAL_HOMEPAGE_CONTENT.promoBanner,
      ...(incoming?.promoBanner || {}),
    },
    sections:
      Array.isArray(incoming?.sections) && incoming.sections.length > 0
        ? incoming.sections
        : INITIAL_HOMEPAGE_CONTENT.sections,
  });

  const mergeAbout = (incoming?: AboutContent): AboutContent => ({
    ...INITIAL_ABOUT_CONTENT,
    ...(incoming || {}),
    achievements:
      Array.isArray(incoming?.achievements) && incoming.achievements.length > 0
        ? incoming.achievements
        : INITIAL_ABOUT_CONTENT.achievements,
    teamMembers: Array.isArray(incoming?.teamMembers)
      ? incoming.teamMembers
      : INITIAL_ABOUT_CONTENT.teamMembers,
    pillars:
      Array.isArray(incoming?.pillars) && incoming.pillars.length > 0
        ? incoming.pillars
        : INITIAL_ABOUT_CONTENT.pillars,
    sectionVisibility: {
      ...INITIAL_ABOUT_CONTENT.sectionVisibility,
      ...(incoming?.sectionVisibility || {}),
    },
  });

  const mergeSettings = (incoming?: SiteSettings): SiteSettings => ({
    ...INITIAL_SITE_SETTINGS,
    ...(incoming || {}),
    courseCategories:
      Array.isArray(incoming?.courseCategories) && incoming.courseCategories.length > 0
        ? incoming.courseCategories
        : INITIAL_SITE_SETTINGS.courseCategories,
    navLinks:
      Array.isArray(incoming?.navLinks) && incoming.navLinks.length > 0
        ? incoming.navLinks
        : INITIAL_SITE_SETTINGS.navLinks,
    footerQuickLinks:
      Array.isArray(incoming?.footerQuickLinks) && incoming.footerQuickLinks.length > 0
        ? incoming.footerQuickLinks
        : INITIAL_SITE_SETTINGS.footerQuickLinks,
    controls: {
      ...INITIAL_WEBSITE_CONTROLS,
      ...(incoming?.controls || {}),
    },
  });

  const refreshPublicData = useCallback(async () => {
    const startEpoch = mutationEpochRef.current;
    const reqSeq = ++publicReqSeqRef.current;
    try {
      const data = await apiRequest<AcademyBootstrapPayload>('/api/public/bootstrap');
      if (startEpoch !== mutationEpochRef.current || reqSeq !== publicReqSeqRef.current) {
        return;
      }
      setCourses(data.courses);
      setStories(data.stories);
      setProjects(data.projects);
      setReviews(data.reviews);
      setGallery(data.gallery);
      setHomepageContent(mergeHomepage(data.homepageContent));
      setAboutContent(mergeAbout(data.aboutContent));
      setSiteSettings(mergeSettings(data.siteSettings));
    } catch {
      // Do not repopulate deleted sample records on transient network failure
    } finally {
      setPublicLoaded(true);
    }
  }, []);

  const refreshAdminData = useCallback(async () => {
    const reqSeq = ++adminReqSeqRef.current;
    const data = await apiRequest<AdminBootstrapPayload>('/api/admin/bootstrap');
    if (reqSeq !== adminReqSeqRef.current) {
      return;
    }
    mutationEpochRef.current += 1;
    setCourses(data.courses);
    setStories(data.stories);
    setProjects(data.projects);
    setReviews(data.reviews);
    setGallery(data.gallery);
    setHomepageContent(mergeHomepage(data.homepageContent));
    setAboutContent(mergeAbout(data.aboutContent));
    setSiteSettings(mergeSettings(data.siteSettings));
    setAdmissions(data.admissions);
    setContactInquiries(data.contactInquiries);
    setAdminAuth({
      checked: true,
      authenticated: true,
      email: data.adminEmail,
      setupRequired: false,
    });
    setPublicLoaded(true);
  }, []);

  const checkAdminAuth = useCallback(async (): Promise<{
    authenticated: boolean;
    setupRequired: boolean;
  }> => {
    const res = await apiRequest<{
      authenticated: boolean;
      email: string | null;
      setupRequired: boolean;
    }>('/api/admin/auth/status');
    const nextState: AdminAuthState = {
      checked: true,
      authenticated: Boolean(res.authenticated),
      email: res.email || '',
      setupRequired: Boolean(res.setupRequired),
    };
    setAdminAuth(nextState);
    return {
      authenticated: nextState.authenticated,
      setupRequired: nextState.setupRequired,
    };
  }, []);

  const logoutAdmin = useCallback(async () => {
    mutationEpochRef.current += 1;
    await apiRequest('/api/admin/auth/logout', { method: 'POST', body: {} });
    setAdminAuth({
      checked: true,
      authenticated: false,
      email: '',
      setupRequired: false,
    });
    setAdmissions([]);
    setContactInquiries([]);
    await refreshPublicData();
  }, [refreshPublicData]);

  useEffect(() => {
    void refreshPublicData();
    void checkAdminAuth();
  }, [refreshPublicData, checkAdminAuth]);

  useEffect(() => {
    const onVisibility = () => {
      if (document.visibilityState === 'visible' && !window.location.pathname.startsWith('/admin')) {
        void refreshPublicData();
      }
    };
    const onFocus = () => {
      if (!window.location.pathname.startsWith('/admin')) {
        void refreshPublicData();
      }
    };
    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('focus', onFocus);
    return () => {
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('focus', onFocus);
    };
  }, [refreshPublicData]);

  const buildWhatsAppUrl = useCallback(
    (customMessage?: string) => {
      const cleanNumber = siteSettings.whatsappNumber.replace(/\D/g, '') || '923285490043';
      const msg =
        customMessage ||
        siteSettings.whatsappDefaultMessage ||
        `Hello ${siteSettings.academyName}, I would like information about courses and admission.`;
      return `https://wa.me/${cleanNumber}?text=${encodeURIComponent(msg)}`;
    },
    [siteSettings]
  );

  // Public submissions
  const submitAdmission = async (
    data: Omit<AdmissionApplication, 'id' | 'referenceCode' | 'submittedAt' | 'status' | 'courseTitle'>
  ): Promise<AdmissionApplication> => {
    return apiRequest<AdmissionApplication>('/api/public/admissions', {
      method: 'POST',
      body: data,
    });
  };

  const addReview = async (input: {
    studentName: string;
    rating: number;
    reviewText: string;
    courseName?: string;
  }) => {
    return apiRequest<{ message: string }>('/api/public/reviews', {
      method: 'POST',
      body: input,
    });
  };

  const submitContactInquiry = async (inquiry: {
    name: string;
    email: string;
    subject: string;
    message: string;
  }) => {
    return apiRequest<ContactInquiry>('/api/public/contact', {
      method: 'POST',
      body: inquiry,
    });
  };

  // Protected Admin CRUD
  const addCourse = async (course: Omit<Course, 'id' | 'slug'>) => {
    mutationEpochRef.current += 1;
    const created = await apiRequest<Course>('/api/admin/courses', {
      method: 'POST',
      body: course,
    });
    setCourses((prev) => [created, ...prev]);
    setSiteSettings((prev) =>
      prev.courseCategories.includes(created.category)
        ? prev
        : { ...prev, courseCategories: [...prev.courseCategories, created.category] }
    );
  };

  const updateCourse = async (id: string, updates: Partial<Course>) => {
    mutationEpochRef.current += 1;
    const updated = await apiRequest<Course>(`/api/admin/courses/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: updates,
    });
    setCourses((prev) => prev.map((c) => (c.id === id ? updated : c)));
  };

  const deleteCourse = async (id: string) => {
    mutationEpochRef.current += 1;
    await apiRequest(`/api/admin/courses/${encodeURIComponent(id)}`, { method: 'DELETE', body: {} });
    setCourses((prev) => prev.filter((c) => c.id !== id));
    await refreshAdminData();
  };

  const addStory = async (story: Omit<SuccessStory, 'id' | 'initials'>) => {
    mutationEpochRef.current += 1;
    const created = await apiRequest<SuccessStory>('/api/admin/stories', {
      method: 'POST',
      body: story,
    });
    setStories((prev) => [created, ...prev]);
  };

  const updateStory = async (id: string, updates: Partial<SuccessStory>) => {
    mutationEpochRef.current += 1;
    const updated = await apiRequest<SuccessStory>(`/api/admin/stories/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: updates,
    });
    setStories((prev) => prev.map((s) => (s.id === id ? updated : s)));
  };

  const deleteStory = async (id: string) => {
    mutationEpochRef.current += 1;
    await apiRequest(`/api/admin/stories/${encodeURIComponent(id)}`, { method: 'DELETE', body: {} });
    setStories((prev) => prev.filter((s) => s.id !== id));
    await refreshAdminData();
  };

  const addProject = async (project: Omit<StudentProject, 'id'>) => {
    mutationEpochRef.current += 1;
    const created = await apiRequest<StudentProject>('/api/admin/projects', {
      method: 'POST',
      body: project,
    });
    setProjects((prev) => [created, ...prev]);
  };

  const updateProject = async (id: string, updates: Partial<StudentProject>) => {
    mutationEpochRef.current += 1;
    const updated = await apiRequest<StudentProject>(`/api/admin/projects/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: updates,
    });
    setProjects((prev) => prev.map((p) => (p.id === id ? updated : p)));
  };

  const deleteProject = async (id: string) => {
    mutationEpochRef.current += 1;
    await apiRequest(`/api/admin/projects/${encodeURIComponent(id)}`, { method: 'DELETE', body: {} });
    setProjects((prev) => prev.filter((p) => p.id !== id));
    await refreshAdminData();
  };

  const moderateReview = async (id: string, status: ReviewModerationStatus) => {
    mutationEpochRef.current += 1;
    const updated = await apiRequest<StudentReview>(`/api/admin/reviews/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: { status },
    });
    setReviews((prev) => prev.map((r) => (r.id === id ? updated : r)));
  };

  const updateReview = async (id: string, updates: Partial<StudentReview>) => {
    mutationEpochRef.current += 1;
    const updated = await apiRequest<StudentReview>(`/api/admin/reviews/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: updates,
    });
    setReviews((prev) => prev.map((r) => (r.id === id ? updated : r)));
  };

  const deleteReview = async (id: string) => {
    mutationEpochRef.current += 1;
    await apiRequest(`/api/admin/reviews/${encodeURIComponent(id)}`, { method: 'DELETE', body: {} });
    setReviews((prev) => prev.filter((r) => r.id !== id));
    await refreshAdminData();
  };

  const updateAdmissionStatus = async (id: string, status: AdmissionStatus, adminNotes?: string) => {
    mutationEpochRef.current += 1;
    const updated = await apiRequest<AdmissionApplication>(
      `/api/admin/admissions/${encodeURIComponent(id)}`,
      {
        method: 'PATCH',
        body: { status, ...(adminNotes !== undefined ? { adminNotes } : {}) },
      }
    );
    setAdmissions((prev) => prev.map((a) => (a.id === id ? updated : a)));
  };

  const deleteAdmission = async (id: string) => {
    mutationEpochRef.current += 1;
    await apiRequest(`/api/admin/admissions/${encodeURIComponent(id)}`, { method: 'DELETE', body: {} });
    setAdmissions((prev) => prev.filter((a) => a.id !== id));
    await refreshAdminData();
  };

  const addGalleryItem = async (item: Omit<GalleryItem, 'id' | 'createdAt'>) => {
    mutationEpochRef.current += 1;
    const created = await apiRequest<GalleryItem>('/api/admin/gallery', {
      method: 'POST',
      body: item,
    });
    setGallery((prev) => [created, ...prev]);
  };

  const updateGalleryItem = async (id: string, updates: Partial<GalleryItem>) => {
    mutationEpochRef.current += 1;
    const updated = await apiRequest<GalleryItem>(`/api/admin/gallery/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: updates,
    });
    setGallery((prev) => prev.map((g) => (g.id === id ? updated : g)));
  };

  const deleteGalleryItem = async (id: string) => {
    mutationEpochRef.current += 1;
    await apiRequest(`/api/admin/gallery/${encodeURIComponent(id)}`, { method: 'DELETE', body: {} });
    setGallery((prev) => prev.filter((g) => g.id !== id));
    await refreshAdminData();
  };

  const updateInquiryStatus = async (id: string, status: 'New' | 'Reviewed') => {
    mutationEpochRef.current += 1;
    const updated = await apiRequest<ContactInquiry>(
      `/api/admin/inquiries/${encodeURIComponent(id)}`,
      { method: 'PATCH', body: { status } }
    );
    setContactInquiries((prev) => prev.map((i) => (i.id === id ? updated : i)));
  };

  const replyInquiry = async (
    id: string,
    updates: { status?: 'New' | 'Reviewed'; adminReply?: string }
  ) => {
    mutationEpochRef.current += 1;
    const updated = await apiRequest<ContactInquiry>(
      `/api/admin/inquiries/${encodeURIComponent(id)}`,
      { method: 'PATCH', body: updates }
    );
    setContactInquiries((prev) => prev.map((i) => (i.id === id ? updated : i)));
  };

  const deleteInquiry = async (id: string) => {
    mutationEpochRef.current += 1;
    await apiRequest(`/api/admin/inquiries/${encodeURIComponent(id)}`, { method: 'DELETE', body: {} });
    setContactInquiries((prev) => prev.filter((i) => i.id !== id));
    await refreshAdminData();
  };

  const updateHomepageContent = async (updates: HomepageContent) => {
    mutationEpochRef.current += 1;
    const updated = await apiRequest<HomepageContent>('/api/admin/homepage', {
      method: 'PUT',
      body: updates,
    });
    setHomepageContent(mergeHomepage(updated));
  };

  const updateAboutContent = async (updates: AboutContent) => {
    mutationEpochRef.current += 1;
    const updated = await apiRequest<AboutContent>('/api/admin/about', {
      method: 'PUT',
      body: updates,
    });
    setAboutContent(mergeAbout(updated));
  };

  const updateSiteSettings = async (updates: SiteSettings) => {
    mutationEpochRef.current += 1;
    const updated = await apiRequest<SiteSettings>('/api/admin/settings', {
      method: 'PUT',
      body: updates,
    });
    setSiteSettings(mergeSettings(updated));
  };

  const updateWebsiteControls = async (controls: WebsiteControls) => {
    mutationEpochRef.current += 1;
    const updated = await apiRequest<WebsiteControls>('/api/admin/controls', {
      method: 'PUT',
      body: controls,
    });
    setSiteSettings((prev) => ({
      ...prev,
      admissionsOpen: updated.showAdmissionForm,
      controls: {
        ...INITIAL_WEBSITE_CONTROLS,
        ...updated,
      },
    }));
  };

  return (
    <AcademyContext.Provider
      value={{
        courses,
        stories,
        projects,
        reviews,
        gallery,
        homepageContent,
        aboutContent,
        siteSettings,
        admissions,
        contactInquiries,
        publicLoaded,
        adminAuth,
        refreshPublicData,
        refreshAdminData,
        checkAdminAuth,
        logoutAdmin,
        buildWhatsAppUrl,
        submitAdmission,
        addReview,
        submitContactInquiry,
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
        addGalleryItem,
        updateGalleryItem,
        deleteGalleryItem,
        updateInquiryStatus,
        replyInquiry,
        deleteInquiry,
        updateHomepageContent,
        updateAboutContent,
        updateSiteSettings,
        updateWebsiteControls,
      }}
    >
      {children}
    </AcademyContext.Provider>
  );
}

export function useAcademy() {
  const ctx = useContext(AcademyContext);
  if (!ctx) {
    throw new Error('useAcademy must be used inside AcademyProvider');
  }
  return ctx;
}
