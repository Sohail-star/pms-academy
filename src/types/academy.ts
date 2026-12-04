export type CourseLevel = 'Beginner' | 'Intermediate' | 'Advanced';

export type CourseCategory = string;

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
  imageUrl?: string;
  featured?: boolean;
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
  photoUrl?: string;
  featured?: boolean;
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
  screenshotUrl?: string;
  visualScheme: 'storefront' | 'saas' | 'agency' | 'portfolio' | 'clinic' | 'lms';
  highlights: string[];
  featured?: boolean;
  published: boolean;
}

export type ReviewModerationStatus = 'pending' | 'approved' | 'rejected';

export interface StudentReview {
  id: string;
  studentName: string;
  initials: string;
  courseName?: string;
  rating: number;
  reviewText: string;
  reviewDate: string;
  status: ReviewModerationStatus;
  featured?: boolean;
  published: boolean;
}

export type AdmissionStatus =
  | 'Pending Review'
  | 'Contacted'
  | 'Approved'
  | 'Rejected'
  | 'Enrolled'
  | 'Archived';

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
  adminNotes?: string;
}

export type GalleryCategory = 'Campus' | 'Classroom Labs' | 'Events' | 'Student Work';

export interface GalleryItem {
  id: string;
  title: string;
  category: GalleryCategory;
  caption: string;
  imageUrl: string;
  createdAt: string;
  published: boolean;
}

export type HomepageSectionKey =
  | 'hero'
  | 'highlights'
  | 'courses'
  | 'stories'
  | 'projects'
  | 'reviews'
  | 'cta'
  | 'custom';

export interface HomepageSectionConfig {
  id: string;
  key: HomepageSectionKey;
  label: string;
  visible: boolean;
  eyebrow?: string;
  title?: string;
  body?: string;
  ctaLabel?: string;
  ctaLink?: string;
  imageUrl?: string;
  tone?: 'white' | 'soft' | 'navy';
}

export interface HomepagePromoBanner {
  enabled: boolean;
  eyebrow: string;
  text: string;
  ctaLabel: string;
  ctaLink: string;
}

export interface HomepageContent {
  heroBadge: string;
  heroTitle: string;
  heroSubtitle: string;
  heroImageUrl?: string;
  primaryCtaLabel: string;
  secondaryCtaLabel: string;
  promoBanner: HomepagePromoBanner;
  coursesEyebrow: string;
  coursesTitle: string;
  coursesSubtitle: string;
  storiesEyebrow: string;
  storiesTitle: string;
  storiesSubtitle: string;
  projectsEyebrow: string;
  projectsTitle: string;
  projectsSubtitle: string;
  reviewsEyebrow: string;
  reviewsTitle: string;
  ctaEyebrow: string;
  ctaTitle: string;
  ctaSubtitle: string;
  sections: HomepageSectionConfig[];
}

export interface TeamMember {
  id: string;
  name: string;
  role: string;
  bio: string;
  photoUrl?: string;
  published: boolean;
}

export interface AboutAchievement {
  id: string;
  value: string;
  label: string;
}

export interface AboutSectionVisibility {
  showIntro: boolean;
  showAchievements: boolean;
  showMissionVision: boolean;
  showPillars: boolean;
  showTeam: boolean;
  showGallery: boolean;
}

export interface AboutContent {
  pageTitle: string;
  pageDescription: string;
  introEyebrow: string;
  introTitle: string;
  introParagraph1: string;
  introParagraph2: string;
  showcaseImageUrl?: string;
  stat1Value: string;
  stat1Label: string;
  stat2Value: string;
  stat2Label: string;
  achievements: AboutAchievement[];
  missionTitle: string;
  missionText: string;
  visionTitle: string;
  visionText: string;
  pillars: {
    title: string;
    description: string;
  }[];
  teamMembers: TeamMember[];
  sectionVisibility: AboutSectionVisibility;
}

export interface ContactInquiry {
  id: string;
  name: string;
  email: string;
  subject: string;
  message: string;
  submittedAt: string;
  status: 'New' | 'Reviewed';
  adminReply?: string;
  repliedAt?: string;
}

export interface WebsiteControls {
  showWhatsappButton: boolean;
  showPhone: boolean;
  showEmail: boolean;
  showLinkedin: boolean;
  showTiktok: boolean;
  showContactSection: boolean;
  showReviewsSection: boolean;
  showSuccessStoriesSection: boolean;
  showStudentProjectsSection: boolean;
  showCoursesSection: boolean;
  showAdmissionForm: boolean;
  showGallerySection: boolean;
}

export interface NavLinkConfig {
  id: string;
  label: string;
  path: string;
  visible: boolean;
}

export interface SiteSettings {
  academyName: string;
  tagline: string;
  logoUrl?: string;
  faviconUrl?: string;
  footerDescription: string;
  copyrightText: string;
  email: string;
  phoneNumber: string;
  whatsappNumber: string;
  whatsappDisplay: string;
  whatsappDefaultMessage: string;
  address: string;
  officeHours: string;
  mapEmbedUrl: string;
  linkedinUrl: string;
  tiktokUrl: string;
  facebookUrl: string;
  youtubeUrl: string;
  instagramUrl: string;
  admissionsOpen: boolean;
  allowReviewSubmissions: boolean;
  allowContactSubmissions: boolean;
  contactPageTitle: string;
  contactPageDescription: string;
  contactFormTitle: string;
  contactFormSubtitle: string;
  seoTitle: string;
  seoDescription: string;
  seoKeywords: string;
  defaultTheme: 'light' | 'dark';
  showHeaderApplyButton: boolean;
  showFooter: boolean;
  courseCategories: string[];
  navLinks: NavLinkConfig[];
  footerQuickLinks: NavLinkConfig[];
  controls: WebsiteControls;
}

export interface AcademyBootstrapPayload {
  courses: Course[];
  stories: SuccessStory[];
  projects: StudentProject[];
  reviews: StudentReview[];
  gallery: GalleryItem[];
  homepageContent: HomepageContent;
  aboutContent: AboutContent;
  siteSettings: SiteSettings;
}

export interface AdminBootstrapPayload extends AcademyBootstrapPayload {
  admissions: AdmissionApplication[];
  contactInquiries: ContactInquiry[];
  adminEmail: string;
}
