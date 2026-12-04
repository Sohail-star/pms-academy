import React, { createContext, useContext, useState } from 'react';
import {
  INITIAL_ADMISSIONS,
  INITIAL_COURSES,
  INITIAL_PROJECTS,
  INITIAL_REVIEWS,
  INITIAL_SITE_SETTINGS,
  INITIAL_SUCCESS_STORIES,
} from '../data/academyData';
import {
  AdmissionApplication,
  AdmissionStatus,
  Course,
  SiteSettings,
  StudentProject,
  StudentReview,
  SuccessStory,
} from '../types/academy';

interface AcademyContextValue {
  courses: Course[];
  stories: SuccessStory[];
  projects: StudentProject[];
  reviews: StudentReview[];
  admissions: AdmissionApplication[];
  siteSettings: SiteSettings;
  addCourse: (course: Omit<Course, 'id' | 'slug'>) => void;
  updateCourse: (id: string, updates: Partial<Course>) => void;
  deleteCourse: (id: string) => void;
  addStory: (story: Omit<SuccessStory, 'id'>) => void;
  updateStory: (id: string, updates: Partial<SuccessStory>) => void;
  deleteStory: (id: string) => void;
  addProject: (project: Omit<StudentProject, 'id'>) => void;
  updateProject: (id: string, updates: Partial<StudentProject>) => void;
  deleteProject: (id: string) => void;
  addReview: (review: { studentName: string; rating: number; reviewText: string; courseName?: string }) => void;
  updateReview: (id: string, updates: Partial<StudentReview>) => void;
  deleteReview: (id: string) => void;
  submitAdmission: (
    data: Omit<AdmissionApplication, 'id' | 'referenceCode' | 'submittedAt' | 'status'>
  ) => AdmissionApplication;
  updateAdmissionStatus: (id: string, status: AdmissionStatus) => void;
  deleteAdmission: (id: string) => void;
  updateSiteSettings: (updates: Partial<SiteSettings>) => void;
}

const AcademyContext = createContext<AcademyContextValue | undefined>(undefined);

function slugify(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)+/g, '');
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export function AcademyProvider({ children }: { children: React.ReactNode }) {
  const [courses, setCourses] = useState<Course[]>(INITIAL_COURSES);
  const [stories, setStories] = useState<SuccessStory[]>(INITIAL_SUCCESS_STORIES);
  const [projects, setProjects] = useState<StudentProject[]>(INITIAL_PROJECTS);
  const [reviews, setReviews] = useState<StudentReview[]>(INITIAL_REVIEWS);
  const [admissions, setAdmissions] = useState<AdmissionApplication[]>(INITIAL_ADMISSIONS);
  const [siteSettings, setSiteSettings] = useState<SiteSettings>(INITIAL_SITE_SETTINGS);

  const addCourse = (course: Omit<Course, 'id' | 'slug'>) => {
    const id = `course-${Date.now()}`;
    const slug = `${slugify(course.title)}-${Date.now().toString().slice(-4)}`;
    setCourses((prev) => [{ ...course, id, slug }, ...prev]);
  };

  const updateCourse = (id: string, updates: Partial<Course>) => {
    setCourses((prev) => prev.map((c) => (c.id === id ? { ...c, ...updates } : c)));
  };

  const deleteCourse = (id: string) => {
    setCourses((prev) => prev.filter((c) => c.id !== id));
  };

  const addStory = (story: Omit<SuccessStory, 'id'>) => {
    setStories((prev) => [{ ...story, id: `story-${Date.now()}` }, ...prev]);
  };

  const updateStory = (id: string, updates: Partial<SuccessStory>) => {
    setStories((prev) => prev.map((s) => (s.id === id ? { ...s, ...updates } : s)));
  };

  const deleteStory = (id: string) => {
    setStories((prev) => prev.filter((s) => s.id !== id));
  };

  const addProject = (project: Omit<StudentProject, 'id'>) => {
    setProjects((prev) => [{ ...project, id: `proj-${Date.now()}` }, ...prev]);
  };

  const updateProject = (id: string, updates: Partial<StudentProject>) => {
    setProjects((prev) => prev.map((p) => (p.id === id ? { ...p, ...updates } : p)));
  };

  const deleteProject = (id: string) => {
    setProjects((prev) => prev.filter((p) => p.id !== id));
  };

  const addReview = (input: {
    studentName: string;
    rating: number;
    reviewText: string;
    courseName?: string;
  }) => {
    const now = new Date();
    const formattedDate = now.toLocaleDateString('en-US', {
      month: 'long',
      year: 'numeric',
    });
    const newReview: StudentReview = {
      id: `rev-${Date.now()}`,
      studentName: input.studentName.trim(),
      initials: getInitials(input.studentName),
      courseName: input.courseName?.trim() || 'Academy Student',
      rating: input.rating,
      reviewText: input.reviewText.trim(),
      reviewDate: formattedDate,
      published: true,
    };
    setReviews((prev) => [newReview, ...prev]);
  };

  const updateReview = (id: string, updates: Partial<StudentReview>) => {
    setReviews((prev) => prev.map((r) => (r.id === id ? { ...r, ...updates } : r)));
  };

  const deleteReview = (id: string) => {
    setReviews((prev) => prev.filter((r) => r.id !== id));
  };

  const submitAdmission = (
    data: Omit<AdmissionApplication, 'id' | 'referenceCode' | 'submittedAt' | 'status'>
  ): AdmissionApplication => {
    const newApp: AdmissionApplication = {
      ...data,
      id: `adm-${Date.now()}`,
      referenceCode: `PMS-2026-${Math.floor(1050 + Math.random() * 8900)}`,
      submittedAt: new Date().toISOString().split('T')[0],
      status: 'Pending Review',
    };
    setAdmissions((prev) => [newApp, ...prev]);
    return newApp;
  };

  const updateAdmissionStatus = (id: string, status: AdmissionStatus) => {
    setAdmissions((prev) => prev.map((a) => (a.id === id ? { ...a, status } : a)));
  };

  const deleteAdmission = (id: string) => {
    setAdmissions((prev) => prev.filter((a) => a.id !== id));
  };

  const updateSiteSettings = (updates: Partial<SiteSettings>) => {
    setSiteSettings((prev) => ({ ...prev, ...updates }));
  };

  return (
    <AcademyContext.Provider
      value={{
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
        addReview,
        updateReview,
        deleteReview,
        submitAdmission,
        updateAdmissionStatus,
        deleteAdmission,
        updateSiteSettings,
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
