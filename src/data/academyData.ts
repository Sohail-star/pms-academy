import type {
  AboutContent,
  AdmissionApplication,
  Course,
  GalleryItem,
  HomepageContent,
  SiteSettings,
  StudentProject,
  StudentReview,
  SuccessStory,
  WebsiteControls,
} from '../types/academy.ts';

export const INITIAL_WEBSITE_CONTROLS: WebsiteControls = {
  showWhatsappButton: true,
  showPhone: true,
  showEmail: true,
  showLinkedin: true,
  showTiktok: true,
  showContactSection: true,
  showReviewsSection: true,
  showSuccessStoriesSection: true,
  showStudentProjectsSection: true,
  showCoursesSection: true,
  showAdmissionForm: true,
  showGallerySection: true,
};

export const DEFAULT_COURSE_CATEGORIES: string[] = [
  'Web Development',
  'UI/UX & Graphic Design',
  'E-commerce',
  'Digital Marketing',
  'Office & Freelancing',
];

export const INITIAL_SITE_SETTINGS: SiteSettings = {
  academyName: 'PMS Academy',
  tagline: 'Learn Today, Lead Tomorrow',
  logoUrl: '',
  faviconUrl: '',
  footerDescription:
    'Practical, mentor-led technology, design, and e-commerce training designed to help learners build real portfolios and launch sustainable digital careers.',
  copyrightText: '© 2026 PMS Academy. All rights reserved.',
  email: 'sohailsk7882261@gmail.com',
  phoneNumber: '03285490043',
  whatsappNumber: '923285490043',
  whatsappDisplay: '03285490043',
  whatsappDefaultMessage:
    'Assalam-o-Alaikum PMS Academy team, I would like information about admissions and upcoming course batches.',
  address: 'Warsak Road, Peer Bala Chowk, Momin Abad',
  officeHours: 'Monday – Saturday · 9:00 AM – 6:00 PM',
  mapEmbedUrl: '',
  linkedinUrl: 'https://www.linkedin.com/in/muhammad-sohail-8a32102ab/',
  tiktokUrl: 'https://www.tiktok.com/@peace.eng.languag',
  facebookUrl: '',
  youtubeUrl: '',
  instagramUrl: '',
  admissionsOpen: true,
  allowReviewSubmissions: true,
  allowContactSubmissions: true,
  contactPageTitle: 'Get in Touch with PMS Academy',
  contactPageDescription:
    'Have questions about course schedules, batch timings, or online classes? Reach out directly or visit our campus.',
  contactFormTitle: 'Send Us a Message',
  contactFormSubtitle:
    'Have a specific question for our academic team? Send a direct inquiry below and our coordinator will follow up promptly.',
  seoTitle: 'PMS Academy — Learn Today, Lead Tomorrow',
  seoDescription:
    'PMS Academy — Learn Today, Lead Tomorrow. Career-focused technical courses, real student project portfolios, success stories, and online admission.',
  seoKeywords: 'PMS Academy, coding courses Peshawar, web development, UI UX design, Shopify ecommerce, digital marketing',
  defaultTheme: 'light',
  showHeaderApplyButton: true,
  showFooter: true,
  courseCategories: [...DEFAULT_COURSE_CATEGORIES],
  navLinks: [
    { id: 'nav-home', label: 'Home', path: '/', visible: true },
    { id: 'nav-courses', label: 'Courses', path: '/courses', visible: true },
    { id: 'nav-stories', label: 'Success Stories', path: '/success-stories', visible: true },
    { id: 'nav-projects', label: 'Student Projects', path: '/projects', visible: true },
    { id: 'nav-reviews', label: 'Reviews', path: '/reviews', visible: true },
    { id: 'nav-about', label: 'About Us', path: '/about', visible: true },
    { id: 'nav-contact', label: 'Contact', path: '/contact', visible: true },
  ],
  footerQuickLinks: [
    { id: 'foot-home', label: 'Home', path: '/', visible: true },
    { id: 'foot-courses', label: 'Courses', path: '/courses', visible: true },
    { id: 'foot-stories', label: 'Success Stories', path: '/success-stories', visible: true },
    { id: 'foot-projects', label: 'Student Projects', path: '/projects', visible: true },
    { id: 'foot-reviews', label: 'Student Reviews', path: '/reviews', visible: true },
    { id: 'foot-about', label: 'About Us', path: '/about', visible: true },
    { id: 'foot-admission', label: 'Online Admission', path: '/admission', visible: true },
    { id: 'foot-contact', label: 'Contact Us', path: '/contact', visible: true },
  ],
  controls: { ...INITIAL_WEBSITE_CONTROLS },
};

export const INITIAL_HOMEPAGE_CONTENT: HomepageContent = {
  heroBadge: 'Admissions Open · Online & On-Campus Batches',
  heroTitle: 'Learn Today, Lead Tomorrow',
  heroSubtitle:
    'Build new skills, achieve your goals, and move towards a successful career with PMS Academy.',
  heroImageUrl: '',
  primaryCtaLabel: 'Explore Courses',
  secondaryCtaLabel: 'Apply for Admission',
  promoBanner: {
    enabled: false,
    eyebrow: 'New Batch Enrollment',
    text: 'Seats are now open for our upcoming Web Development, UI/UX Design, and E-commerce cohorts.',
    ctaLabel: 'Reserve Your Seat',
    ctaLink: '/admission',
  },
  coursesEyebrow: 'Career Programs',
  coursesTitle: 'Popular Skill Development Courses',
  coursesSubtitle:
    'Structured, mentor-guided classes focused on practical assignments, live reviews, and career readiness.',
  storiesEyebrow: 'Graduate Outcomes',
  storiesTitle: 'Student Success Stories',
  storiesSubtitle:
    'See how PMS Academy learners turned structured training and real projects into freelancing and job opportunities.',
  projectsEyebrow: 'Student Portfolio',
  projectsTitle: 'Real Projects Built by Students',
  projectsSubtitle:
    'Inspect live websites, storefronts, and business applications built during cohort training.',
  reviewsEyebrow: 'Learner Feedback',
  reviewsTitle: 'What Our Students Say',
  ctaEyebrow: 'Start Your Journey',
  ctaTitle: 'Ready to Build Practical Skills That Open Career Doors?',
  ctaSubtitle:
    'Reserve your seat in the upcoming PMS Academy batch or message our academic team for course guidance.',
  sections: [
    { id: 'sec-hero', key: 'hero', label: 'Hero Banner & Showcase', visible: true },
    { id: 'sec-highlights', key: 'highlights', label: 'Academy Highlights Strip', visible: true },
    { id: 'sec-courses', key: 'courses', label: 'Featured Courses', visible: true },
    { id: 'sec-stories', key: 'stories', label: 'Student Success Stories', visible: true },
    { id: 'sec-projects', key: 'projects', label: 'Student Projects Portfolio', visible: true },
    { id: 'sec-reviews', key: 'reviews', label: 'Student Reviews & Testimonials', visible: true },
    { id: 'sec-cta', key: 'cta', label: 'Bottom Admission CTA Banner', visible: true },
  ],
};

export const INITIAL_ABOUT_CONTENT: AboutContent = {
  pageTitle: 'Practical Skill Education Built Around Student Outcomes',
  pageDescription:
    'PMS Academy combines structured classroom guidance, live online sessions, and hands-on portfolio projects to help students transition confidently into modern digital careers.',
  introEyebrow: 'Who We Are',
  introTitle: 'Empowering Learners with Real-World Digital Skills',
  introParagraph1:
    'Located at Warsak Road, Peer Bala Chowk, Momin Abad, PMS Academy was founded with a clear mission: replace outdated theory-heavy instruction with hands-on, mentor-supported practical training.',
  introParagraph2:
    'Whether attending on-campus or joining live online classes, every learner completes structured modules, builds portfolio-grade deliverables, and receives individual instructor feedback.',
  showcaseImageUrl: '/assets/aistudio/3B94D81A-FADE-4FF8-9485-DAEAC297904E_1245089d.png',
  stat1Value: '1,200+',
  stat1Label: 'Students Trained Across Cohorts',
  stat2Value: '94%',
  stat2Label: 'Project Completion & Portfolio Rate',
  achievements: [
    { id: 'ach-1', value: '1,200+', label: 'Students Trained Across Cohorts' },
    { id: 'ach-2', value: '94%', label: 'Project Completion & Portfolio Rate' },
    { id: 'ach-3', value: '35+', label: 'Live Cohorts & Workshops Delivered' },
    { id: 'ach-4', value: '4.9/5', label: 'Verified Student Satisfaction' },
  ],
  missionTitle: 'Our Mission',
  missionText:
    'To equip motivated learners with practical technical, creative, and digital commerce skills supported by attentive mentorship and real-world project practice.',
  visionTitle: 'Our Vision',
  visionText:
    'To become a trusted regional center of career-focused learning where every student graduates with verified skills, confidence, and a professional portfolio.',
  pillars: [
    {
      title: 'Mentor-Guided Classes',
      description:
        'Small cohort sizes ensure direct instructor feedback, code/design reviews, and personalized troubleshooting.',
    },
    {
      title: 'Portfolio-First Training',
      description:
        'Students graduate with real websites, design case studies, and store builds they can showcase to clients and employers.',
    },
    {
      title: 'Flexible Study Modes',
      description:
        'Choose comfortable on-campus sessions or interactive live online classes with recorded revision support.',
    },
  ],
  teamMembers: [
    {
      id: 'team-sohail',
      name: 'Muhammad Sohail',
      role: 'Founder & Lead Instructor',
      bio: 'Guides full-stack web engineering, freelancing mentorship, and career readiness across physical and live online cohorts.',
      published: true,
    },
    {
      id: 'team-design',
      name: 'Hira Siddiqui',
      role: 'UI/UX & Brand Design Mentor',
      bio: 'Leads Figma systems, responsive design reviews, and portfolio case study workshops for creative learners.',
      published: true,
    },
    {
      id: 'team-ecom',
      name: 'Salman Yousafzai',
      role: 'E-commerce & Performance Ads Instructor',
      bio: 'Mentors students on Shopify store architecture, local & international order fulfillment, and Meta Ads analytics.',
      published: true,
    },
  ],
  sectionVisibility: {
    showIntro: true,
    showAchievements: true,
    showMissionVision: true,
    showPillars: true,
    showTeam: true,
    showGallery: true,
  },
};

export const INITIAL_COURSES: Course[] = [
  {
    id: 'course-fullstack-web',
    slug: 'full-stack-web-development',
    title: 'Full Stack Web Development',
    category: 'Web Development',
    shortDescription:
      'Master modern frontend and backend development with HTML, CSS, JavaScript, React, Node.js, and real deployment workflows.',
    fullDescription:
      'A comprehensive career track covering responsive interfaces, React single-page applications, REST API design, database integration, authentication, and production hosting.',
    duration: '16 Weeks',
    fee: 'PKR 24,000',
    level: 'Beginner',
    schedule: 'Mon – Thu · 4:00 PM – 6:00 PM',
    format: 'Online & On-Campus',
    visualTheme: 'fullstack',
    outcomes: [
      'Build responsive, accessible web applications using React and Tailwind CSS',
      'Create secure Node.js and Express backend APIs with persistent storage',
      'Deploy live production projects with custom domains and version control',
      'Graduate with 3 complete full-stack portfolio websites',
    ],
    curriculum: [
      {
        module: 'Module 1: Web Foundations & Responsive UI',
        topics: ['Semantic HTML5', 'Modern CSS & Flexbox/Grid', 'Tailwind CSS Layouts'],
      },
      {
        module: 'Module 2: Interactive JavaScript & TypeScript',
        topics: ['ES6+ Fundamentals', 'DOM & Async Fetch', 'TypeScript Basics'],
      },
      {
        module: 'Module 3: React Frontend Engineering',
        topics: ['Components & Hooks', 'React Router Navigation', 'Forms & State Management'],
      },
      {
        module: 'Module 4: Backend APIs & Deployment',
        topics: ['Express REST APIs', 'Auth & Validation', 'Live Deployment'],
      },
    ],
    published: true,
  },
  {
    id: 'course-frontend-react',
    slug: 'frontend-ui-engineering-with-react',
    title: 'Frontend Engineering with React & TypeScript',
    category: 'Web Development',
    shortDescription:
      'Specialize in clean component architecture, state management, responsive UI design, and high-speed modern web apps.',
    fullDescription:
      'Designed for learners who want deep mastery of frontend interfaces, component libraries, API integration, accessibility, and responsive optimization.',
    duration: '12 Weeks',
    fee: 'PKR 18,000',
    level: 'Intermediate',
    schedule: 'Tue – Fri · 6:00 PM – 8:00 PM',
    format: 'Online & On-Campus',
    visualTheme: 'frontend',
    outcomes: [
      'Architect reusable TypeScript + React component systems',
      'Implement responsive mobile-first layouts and accessible interactions',
      'Connect frontend apps cleanly to RESTful endpoints',
    ],
    curriculum: [
      {
        module: 'Module 1: Modern React & TypeScript',
        topics: ['Typed Props & State', 'Custom Hooks', 'Context API Patterns'],
      },
      {
        module: 'Module 2: Production UI & Animations',
        topics: ['Design Tokens in Tailwind', 'Motion Transitions', 'Capstone Portfolio App'],
      },
    ],
    published: true,
  },
  {
    id: 'course-ui-ux-design',
    slug: 'ui-ux-and-graphic-design',
    title: 'UI/UX & Graphic Design Mastery',
    category: 'UI/UX & Graphic Design',
    shortDescription:
      'Learn Figma wireframing, visual branding, social media graphics, and user-centered website & mobile app design.',
    fullDescription:
      'Build strong visual judgment and practical Figma and Adobe design skills. Create brand identities, social campaigns, and multi-screen web/app prototypes.',
    duration: '10 Weeks',
    fee: 'PKR 15,000',
    level: 'Beginner',
    schedule: 'Mon – Wed · 2:00 PM – 4:00 PM',
    format: 'Online & On-Campus',
    visualTheme: 'design',
    outcomes: [
      'Design complete website and mobile app UI systems in Figma',
      'Create cohesive brand logos, typography scales, and social kits',
      'Present interactive prototypes and case studies to clients',
    ],
    curriculum: [
      {
        module: 'Module 1: Visual Design & Branding',
        topics: ['Color & Typography', 'Logo & Brand Guidelines', 'Social Media Creatives'],
      },
      {
        module: 'Module 2: Figma UI/UX Systems',
        topics: ['Auto Layout & Components', 'User Flows & Wireframes', 'Interactive Prototyping'],
      },
    ],
    published: true,
  },
  {
    id: 'course-ecommerce-shopify',
    slug: 'ecommerce-and-shopify-store-building',
    title: 'E-commerce & Shopify Store Launch',
    category: 'E-commerce',
    shortDescription:
      'Launch high-converting online stores with product research, Shopify customization, payment setup, and fulfillment workflows.',
    fullDescription:
      'Step-by-step practical training on building local and international e-commerce brands—covering store design, product pages, cash-on-delivery/payment gateways, and order operations.',
    duration: '8 Weeks',
    fee: 'PKR 14,000',
    level: 'Beginner',
    schedule: 'Sat – Sun · 11:00 AM – 2:00 PM',
    format: 'Online & On-Campus',
    visualTheme: 'ecommerce',
    outcomes: [
      'Set up and customize a conversion-focused Shopify storefront',
      'Write persuasive product descriptions and organize store collections',
      'Configure shipping zones, COD/gateway flows, and basic analytics',
    ],
    curriculum: [
      {
        module: 'Module 1: Store Architecture & Product Setup',
        topics: ['Niche & Product Selection', 'Shopify Theme Customization', 'Collection Structure'],
      },
      {
        module: 'Module 2: Launch & Store Growth',
        topics: ['Checkout & Shipping Setup', 'Conversion Optimization', 'Order Management'],
      },
    ],
    published: true,
  },
  {
    id: 'course-digital-marketing',
    slug: 'digital-marketing-and-meta-ads',
    title: 'Digital Marketing & Performance Ads',
    category: 'Digital Marketing',
    shortDescription:
      'Master Meta Ads, Google Search fundamentals, content strategy, and campaign analytics for local and global businesses.',
    fullDescription:
      'Learn how to plan, launch, and optimize paid and organic digital campaigns with measurable return on ad spend and clear client reporting.',
    duration: '8 Weeks',
    fee: 'PKR 13,500',
    level: 'Beginner',
    schedule: 'Thu – Sat · 4:00 PM – 6:00 PM',
    format: 'Online Live',
    visualTheme: 'marketing',
    outcomes: [
      'Structure Meta Ads campaigns with proper pixel and conversion tracking',
      'Create high-performing ad creatives and audience segments',
      'Deliver weekly KPI campaign reports for freelance clients',
    ],
    curriculum: [
      {
        module: 'Module 1: Strategy & Content Funnels',
        topics: ['Target Audience Research', 'Copywriting Frameworks', 'Landing Page Alignment'],
      },
      {
        module: 'Module 2: Paid Campaigns & Analytics',
        topics: ['Meta Business Manager', 'Pixel Tracking & Testing', 'Budget Scaling'],
      },
    ],
    published: true,
  },
  {
    id: 'course-freelancing-office',
    slug: 'freelancing-and-office-automation',
    title: 'Freelancing & Professional Office Skills',
    category: 'Office & Freelancing',
    shortDescription:
      'Build client-ready communication, Fiverr/Upwork profiles, proposal writing, and modern productivity workflows.',
    fullDescription:
      'Ideal for beginners looking to pair practical computer literacy and office productivity with verified freelance marketplace skills and client management.',
    duration: '6 Weeks',
    fee: 'PKR 10,000',
    level: 'Beginner',
    schedule: 'Mon – Thu · 9:00 AM – 11:00 AM',
    format: 'On-Campus',
    visualTheme: 'freelancing',
    outcomes: [
      'Create optimized freelance profiles and write winning client proposals',
      'Produce clean spreadsheets, reports, and business presentations',
      'Manage client scoping, pricing, and delivery timelines professionally',
    ],
    curriculum: [
      {
        module: 'Module 1: Core Office Productivity',
        topics: ['Docs & Reporting', 'Spreadsheet Formulas', 'Professional Presentations'],
      },
      {
        module: 'Module 2: Freelance Launchpad',
        topics: ['Profile Positioning', 'Proposal Templates', 'Client Communication'],
      },
    ],
    published: true,
  },
];

export const INITIAL_SUCCESS_STORIES: SuccessStory[] = [
  {
    id: 'story-hamza-tariq',
    studentName: 'Hamza Tariq',
    initials: 'HT',
    avatarTone: 'blue',
    courseCompleted: 'Full Stack Web Development',
    cohort: 'Batch 2025-A',
    achievement: 'Hired as Junior Frontend Developer & Completed 12+ Freelance Websites',
    currentRole: 'Frontend Developer at TechBridge Studio',
    shortTestimonial:
      'PMS Academy helped me move from zero coding knowledge to building and deploying responsive React websites with real client feedback.',
    fullStory:
      'When Hamza joined PMS Academy, he had never written JavaScript or built a multi-page application. Through structured weekly assignments and one-on-one code reviews, he built three production portfolio sites and earned his first local business website contract before graduation.',
    beforeAfter: {
      before: 'Beginner with basic computer knowledge and no technical portfolio',
      outcome: 'Full-time frontend role plus ongoing freelance web development clients',
    },
    published: true,
  },
  {
    id: 'story-ayesha-noor',
    studentName: 'Ayesha Noor',
    initials: 'AN',
    avatarTone: 'teal',
    courseCompleted: 'UI/UX & Graphic Design Mastery',
    cohort: 'Batch 2025-B',
    achievement: 'Top-Rated Freelance UI Designer Serving International Startups',
    currentRole: 'Freelance Product & Brand Designer',
    shortTestimonial:
      'The Figma critiques and practical brand projects gave me a polished portfolio that immediately stood out to design clients.',
    fullStory:
      'Ayesha focused heavily on user flows, clean typography, and mobile-first UI layouts during her cohort. With mentor guidance, she published three complete case studies and secured steady retainer work redesigning SaaS dashboards and landing pages.',
    beforeAfter: {
      before: 'Design enthusiast unsure how to structure real client UI deliverables',
      outcome: 'Consistent international freelance design income with repeat clients',
    },
    published: true,
  },
  {
    id: 'story-usman-afridi',
    studentName: 'Usman Afridi',
    initials: 'UA',
    avatarTone: 'navy',
    courseCompleted: 'E-commerce & Shopify Store Launch',
    cohort: 'Batch 2025-C',
    achievement: 'Built & Scaled Local Apparel Store to 300+ Monthly Orders',
    currentRole: 'Founder, Khyber Craft Store',
    shortTestimonial:
      'Learning storefront structure, product page layout, and order workflows step by step saved me months of expensive trial and error.',
    fullStory:
      'Usman joined PMS Academy to take his family apparel business online. By applying the store launch checklist and conversion layout principles taught in class, he built a fast mobile storefront and streamlined nationwide order fulfillment.',
    beforeAfter: {
      before: 'Offline retail shop with no online sales channel',
      outcome: 'Profitable direct-to-consumer e-commerce store processing daily orders',
    },
    published: true,
  },
  {
    id: 'story-sana-malik',
    studentName: 'Sana Malik',
    initials: 'SM',
    avatarTone: 'indigo',
    courseCompleted: 'Digital Marketing & Performance Ads',
    cohort: 'Batch 2026-A',
    achievement: 'Managing Paid Ad Campaigns for 6 Regional Brands',
    currentRole: 'Digital Marketing Specialist',
    shortTestimonial:
      'Instead of theory slides, we worked on real campaign structures, creative testing, and reporting metrics every single week.',
    fullStory:
      'Sana completed the live online evening batch while finishing her university degree. Her final capstone audit won her an internship that quickly converted into a specialist role managing social advertising budgets.',
    beforeAfter: {
      before: 'Marketing student looking for practical ad campaign execution skills',
      outcome: 'Specialist role managing multi-channel lead generation campaigns',
    },
    published: true,
  },
];

export const INITIAL_PROJECTS: StudentProject[] = [
  {
    id: 'proj-peshawar-bazaar',
    title: 'Khyber Artisans Storefront',
    studentAuthor: 'Usman Afridi',
    category: 'E-commerce',
    description:
      'Responsive online handicraft and apparel store featuring category filtering, product quick-view cards, and streamlined checkout UX.',
    technologies: ['React', 'Tailwind CSS', 'TypeScript'],
    liveUrl: 'https://example.com/khyber-artisans',
    githubUrl: 'https://github.com/example/khyber-artisans',
    visualScheme: 'storefront',
    highlights: [
      'Mobile-first product grid with fast category switching',
      'Clean product specification cards and size selector UI',
      'Optimized checkout summary drawer',
    ],
    published: true,
  },
  {
    id: 'proj-pulse-analytics',
    title: 'PulseFlow SaaS Task Portal',
    studentAuthor: 'Hamza Tariq',
    category: 'Web Development',
    description:
      'Modern team workflow dashboard built with reusable React components, sprint progress cards, and filterable task views.',
    technologies: ['React', 'TypeScript', 'Tailwind CSS'],
    liveUrl: 'https://example.com/pulseflow',
    githubUrl: 'https://github.com/example/pulseflow',
    visualScheme: 'saas',
    highlights: [
      'Modular dashboard layout with clean status filtering',
      'Accessible keyboard navigation and responsive sidebar',
      'Structured component architecture ready for REST API sync',
    ],
    published: true,
  },
  {
    id: 'proj-medicare-clinic',
    title: 'Shifa Care Clinic & Booking Portal',
    studentAuthor: 'Zainab Ali',
    category: 'Business Websites',
    description:
      'Trust-focused medical clinic website featuring specialist directories, consultation timings, and patient appointment request forms.',
    technologies: ['HTML5', 'Tailwind CSS', 'React'],
    liveUrl: 'https://example.com/shifa-clinic',
    githubUrl: 'https://github.com/example/shifa-clinic',
    visualScheme: 'clinic',
    highlights: [
      'Clear doctor schedule cards with specialty filters',
      'Validated appointment booking flow for mobile visitors',
      'High-contrast healthcare typography and visual hierarchy',
    ],
    published: true,
  },
  {
    id: 'proj-creative-studio',
    title: 'Noor Studio Design Agency',
    studentAuthor: 'Ayesha Noor',
    category: 'Business Websites',
    description:
      'Minimalist branding agency showcase with interactive case study previews, service packages, and client inquiry workflow.',
    technologies: ['Figma', 'React', 'Motion'],
    liveUrl: 'https://example.com/noor-studio',
    githubUrl: 'https://github.com/example/noor-studio',
    visualScheme: 'agency',
    highlights: [
      'Custom typography pairing and editorial grid spacing',
      'Interactive case study showcase with before/after highlights',
      'Smooth entrance motion and mobile navigation drawer',
    ],
    published: true,
  },
  {
    id: 'proj-dev-portfolio',
    title: 'Bilal Ahmad Developer Portfolio',
    studentAuthor: 'Bilal Ahmad',
    category: 'Portfolio Websites',
    description:
      'Personal engineering portfolio highlighting full-stack case studies, technical stack breakdowns, and direct contact links.',
    technologies: ['TypeScript', 'React', 'Tailwind CSS'],
    liveUrl: 'https://example.com/bilal-portfolio',
    githubUrl: 'https://github.com/example/bilal-portfolio',
    visualScheme: 'portfolio',
    highlights: [
      'Clean hero bio paired with featured project cards',
      'Interactive repository specs preview modal',
      'Fast static delivery with accessible contrast',
    ],
    published: true,
  },
  {
    id: 'proj-smart-lms',
    title: 'BrightPath Student Quiz Hub',
    studentAuthor: 'Saad Khan',
    category: 'Other Projects',
    description:
      'Interactive course revision companion allowing students to track module completion and practice timed topic quizzes.',
    technologies: ['React', 'JavaScript', 'Tailwind CSS'],
    liveUrl: 'https://example.com/brightpath-quiz',
    githubUrl: 'https://github.com/example/brightpath-quiz',
    visualScheme: 'lms',
    highlights: [
      'Interactive quiz progress indicator and instant feedback',
      'Clean card layout optimized for phones and tablets',
      'Topic-by-topic revision summary cards',
    ],
    published: true,
  },
];

export const INITIAL_REVIEWS: StudentReview[] = [
  {
    id: 'rev-1',
    studentName: 'Hamza Tariq',
    initials: 'HT',
    courseName: 'Full Stack Web Development',
    rating: 5,
    reviewText:
      'The instructors patiently review every project line by line. Building real websites in class made interviews and freelance work feel natural.',
    reviewDate: 'Feb 2026',
    status: 'approved',
    published: true,
  },
  {
    id: 'rev-2',
    studentName: 'Ayesha Noor',
    initials: 'AN',
    courseName: 'UI/UX & Graphic Design Mastery',
    rating: 5,
    reviewText:
      'Friendly classroom environment and practical assignments from day one. My Figma portfolio helped me land my first international client.',
    reviewDate: 'Jan 2026',
    status: 'approved',
    published: true,
  },
  {
    id: 'rev-3',
    studentName: 'Usman Afridi',
    initials: 'UA',
    courseName: 'E-commerce & Shopify Store Launch',
    rating: 5,
    reviewText:
      'Clear step-by-step guidance without confusion. I launched my store during the course and started receiving orders right away.',
    reviewDate: 'Jan 2026',
    status: 'approved',
    published: true,
  },
  {
    id: 'rev-4',
    studentName: 'Mariam Shah',
    initials: 'MS',
    courseName: 'Frontend Engineering with React & TypeScript',
    rating: 5,
    reviewText:
      'Online live sessions are super organized, recordings are helpful for revision, and mentors respond promptly whenever you get stuck.',
    reviewDate: 'Dec 2025',
    status: 'approved',
    published: true,
  },
];

export const INITIAL_GALLERY_ITEMS: GalleryItem[] = [
  {
    id: 'gal-showcase-1',
    title: 'PMS Academy Campus & Digital Learning Studio',
    category: 'Campus',
    caption: 'Interactive classroom mentorship and project-based training environment.',
    imageUrl: '/assets/aistudio/3B94D81A-FADE-4FF8-9485-DAEAC297904E_1245089d.png',
    createdAt: '2026-02-10',
    published: true,
  },
];

export const INITIAL_ADMISSIONS: AdmissionApplication[] = [
  {
    id: 'adm-101',
    referenceCode: 'PMS-2026-1041',
    fullName: 'Saadullah Jan',
    fatherName: 'Muhammad Jan',
    whatsappNumber: '+92 312 9104521',
    email: 'saad.jan@example.com',
    city: 'Peshawar',
    courseId: 'course-fullstack-web',
    courseTitle: 'Full Stack Web Development',
    educationQualification: 'Bachelor Degree (In Progress)',
    preferredTiming: 'Evening (4:00 PM – 6:00 PM)',
    studyMode: 'Physical',
    additionalMessage: 'Interested in the upcoming weekday physical batch at Warsak Road campus.',
    submittedAt: '2026-02-18 11:20 AM',
    status: 'Pending Review',
  },
  {
    id: 'adm-102',
    referenceCode: 'PMS-2026-1042',
    fullName: 'Hira Gul',
    fatherName: 'Tariq Mehmood',
    whatsappNumber: '+92 333 8451209',
    email: 'hira.gul@example.com',
    city: 'Islamabad',
    courseId: 'course-ui-ux-design',
    courseTitle: 'UI/UX & Graphic Design Mastery',
    educationQualification: 'Bachelor Degree (Completed)',
    preferredTiming: 'Evening (6:00 PM – 8:00 PM)',
    studyMode: 'Online',
    additionalMessage: 'Joining from Islamabad via live online classes.',
    submittedAt: '2026-02-19 03:45 PM',
    status: 'Approved',
  },
  {
    id: 'adm-103',
    referenceCode: 'PMS-2026-1043',
    fullName: 'Fawad Hussain',
    fatherName: 'Akbar Hussain',
    whatsappNumber: '+92 301 5528890',
    email: 'fawad.hussain@example.com',
    city: 'Mardan',
    courseId: 'course-ecommerce-shopify',
    courseTitle: 'E-commerce & Shopify Store Launch',
    educationQualification: 'Intermediate / FSc / A-Levels',
    preferredTiming: 'Weekend Intensive (Sat – Sun)',
    studyMode: 'Physical',
    additionalMessage: 'Looking forward to weekend practical classes.',
    submittedAt: '2026-02-20 09:15 AM',
    status: 'Enrolled',
  },
];
