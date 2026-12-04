export type CourseLevel = 'Beginner' | 'Intermediate' | 'Advanced';

export type CourseCategory =
  | 'Web Development'
  | 'UI/UX & Graphic Design'
  | 'E-commerce'
  | 'Digital Marketing'
  | 'Office & Freelancing';

export interface Course {
  id: string;
  slug: string;
  title: string;
  category: CourseCategory;
  shortDescription: string;
  fullDescription: string;
  duration: string;
  fee: string;
  level: CourseLevel;
  schedule: string;
  format: 'Online & On-Campus' | 'On-Campus' | 'Online Live';
  visualTheme: 'fullstack' | 'frontend' | 'design' | 'ecommerce' | 'marketing' | 'freelancing';
  outcomes: string[];
  curriculum: {
    module: string;
    topics: string[];
  }[];
  published: boolean;
}

export interface SuccessStory {
  id: string;
  studentName: string;
  initials: string;
  avatarTone: 'blue' | 'navy' | 'sky' | 'teal' | 'indigo';
  courseCompleted: string;
  cohort: string;
  achievement: string;
  currentRole: string;
  shortTestimonial: string;
  fullStory: string;
  beforeAfter: {
    before: string;
    outcome: string;
  };
  published: boolean;
}

export type ProjectCategory =
  | 'Web Development'
  | 'E-commerce'
  | 'Business Websites'
  | 'Portfolio Websites'
  | 'Other Projects';

export interface StudentProject {
  id: string;
  title: string;
  studentAuthor: string;
  category: ProjectCategory;
  description: string;
  technologies: string[];
  liveUrl: string;
  githubUrl?: string;
  visualScheme: 'storefront' | 'saas' | 'agency' | 'portfolio' | 'clinic' | 'lms';
  highlights: string[];
  published: boolean;
}

export interface StudentReview {
  id: string;
  studentName: string;
  initials: string;
  courseName?: string;
  rating: number;
  reviewText: string;
  reviewDate: string;
  published: boolean;
}

export type AdmissionStatus = 'Pending Review' | 'Contacted' | 'Enrolled' | 'Archived';

export interface AdmissionApplication {
  id: string;
  referenceCode: string;
  fullName: string;
  fatherName: string;
  whatsappNumber: string;
  email: string;
  city: string;
  courseId: string;
  courseTitle: string;
  educationQualification: string;
  preferredTiming: string;
  studyMode: 'Online' | 'Physical';
  additionalMessage: string;
  submittedAt: string;
  status: AdmissionStatus;
}

export interface SiteSettings {
  academyName: string;
  tagline: string;
  email: string;
  phonePlaceholder: string;
  whatsappNumber: string;
  whatsappDisplay: string;
  addressPlaceholder: string;
  officeHours: string;
  facebookUrl: string;
  youtubeUrl: string;
  linkedinUrl: string;
  instagramUrl: string;
}
