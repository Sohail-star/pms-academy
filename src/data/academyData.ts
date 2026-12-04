import {
  AdmissionApplication,
  Course,
  SiteSettings,
  StudentProject,
  StudentReview,
  SuccessStory,
} from '../types/academy';

export const INITIAL_SITE_SETTINGS: SiteSettings = {
  academyName: 'PMS Academy',
  tagline: 'Learn Today, Lead Tomorrow',
  email: 'info@pmsacademy.example',
  phonePlaceholder: '+92 300 0000000 (Sample)',
  whatsappNumber: '923000000000',
  whatsappDisplay: '+92 300 0000000 (WhatsApp Placeholder)',
  addressPlaceholder: 'Warsak Road, Peshawar — Sample Campus Address',
  officeHours: 'Mon – Sat · 9:00 AM – 6:00 PM',
  facebookUrl: 'https://facebook.com',
  youtubeUrl: 'https://youtube.com',
  linkedinUrl: 'https://linkedin.com',
  instagramUrl: 'https://instagram.com',
};

export const INITIAL_COURSES: Course[] = [
  {
    id: 'course-1',
    slug: 'full-stack-web-development',
    title: 'Full-Stack Web Development',
    category: 'Web Development',
    shortDescription:
      'Master modern HTML, CSS, JavaScript, React, TypeScript, and Node.js by building deployable client and server web applications.',
    fullDescription:
      'A structured, hands-on engineering track taking learners from semantic web fundamentals to production-ready React and backend API architectures. Every module concludes with a reviewed portfolio deliverable.',
    duration: '16 Weeks',
    fee: 'PKR 28,000',
    level: 'Beginner',
    schedule: 'Mon / Wed / Fri · Morning & Evening Batches',
    format: 'Online & On-Campus',
    visualTheme: 'fullstack',
    outcomes: [
      'Build responsive, accessible web interfaces with React and Tailwind CSS',
      'Design structured TypeScript applications and RESTful data workflows',
      'Deploy multi-page client portfolios and live full-stack capstone apps',
      'Prepare technical GitHub repositories and client-ready project demos',
    ],
    curriculum: [
      {
        module: '01. Semantic Web & Modern CSS Layouts',
        topics: ['HTML5 Accessibility', 'CSS Grid & Flexbox', 'Tailwind CSS Architecture', 'Responsive Breakpoints'],
      },
      {
        module: '02. JavaScript & TypeScript Foundations',
        topics: ['ES2023+ Patterns', 'Async Workflows & APIs', 'Type Safety with TypeScript', 'State Logic'],
      },
      {
        module: '03. React Engineering & Routing',
        topics: ['Component Composition', 'Hooks & Custom State', 'React Router Navigation', 'Form Validation'],
      },
      {
        module: '04. Capstone Portfolio & Deployment',
        topics: ['Git & GitHub Collaboration', 'Performance Optimization', 'Capstone Presentation', 'Freelance Handoff'],
      },
    ],
    published: true,
  },
  {
    id: 'course-2',
    slug: 'frontend-react-typescript',
    title: 'Frontend Engineering with React & UI Systems',
    category: 'Web Development',
    shortDescription:
      'Specialize in interactive single-page applications, reusable component libraries, animation polish, and clean design systems.',
    fullDescription:
      'Designed for learners who know basic HTML/CSS and want to build studio-quality React interfaces, interactive dashboards, and smooth user experiences ready for software teams and international clients.',
    duration: '12 Weeks',
    fee: 'PKR 24,000',
    level: 'Intermediate',
    schedule: 'Tue / Thu / Sat · Evening Batch',
    format: 'Online & On-Campus',
    visualTheme: 'frontend',
    outcomes: [
      'Architect scalable React + TypeScript component hierarchies',
      'Craft accessible forms, modals, filters, and data tables',
      'Implement smooth UI motion and responsive layouts across devices',
      'Deliver 3 complete frontend case studies for your portfolio',
    ],
    curriculum: [
      {
        module: '01. Component Systems & Design Tokens',
        topics: ['Typography & Color Scales', 'Reusable UI Primitives', 'Tailwind CSS v4 Patterns'],
      },
      {
        module: '02. Advanced React & State Architecture',
        topics: ['Context & Reducers', 'Routing & Search Params', 'Client Validation Flows'],
      },
      {
        module: '03. Interactive Dashboards & Motion',
        topics: ['Framer Motion Transitions', 'Data Filtering & Tables', 'Production Auditing'],
      },
    ],
    published: true,
  },
  {
    id: 'course-3',
    slug: 'graphic-design-ui-ux',
    title: 'Graphic Design & UI/UX Prototyping',
    category: 'UI/UX & Graphic Design',
    shortDescription:
      'Learn brand identity, visual hierarchy, Figma wireframing, web design systems, and social media creative production.',
    fullDescription:
      'Combine commercial graphic design principles with modern web and mobile interface prototyping. Students design real brand kits, marketing creatives, and interactive Figma prototypes reviewed weekly by instructors.',
    duration: '12 Weeks',
    fee: 'PKR 20,000',
    level: 'Beginner',
    schedule: 'Mon / Wed / Fri · Afternoon Batch',
    format: 'On-Campus',
    visualTheme: 'design',
    outcomes: [
      'Create cohesive brand identities, logos, and editorial layouts',
      'Design responsive website and mobile app screens in Figma',
      'Present clickable prototypes and handoff specifications to developers',
      'Build a Behance-ready design portfolio with 4 client-style projects',
    ],
    curriculum: [
      {
        module: '01. Visual Communication & Typography',
        topics: ['Color Harmony', 'Grid Discipline', 'Font Pairing', 'Brand Guidelines'],
      },
      {
        module: '02. Commercial Graphics & Print/Digital Media',
        topics: ['Social Campaign Kits', 'Packaging & Stationery', 'Vector Illustration'],
      },
      {
        module: '03. UI/UX Research & Figma Systems',
        topics: ['User Flows & Wireframes', 'Auto Layout Components', 'Interactive Prototyping'],
      },
    ],
    published: true,
  },
  {
    id: 'course-4',
    slug: 'ecommerce-store-development',
    title: 'E-Commerce & Shopify Store Launch',
    category: 'E-commerce',
    shortDescription:
      'Build high-converting online stores, configure product catalogs, optimize checkout flows, and manage store operations.',
    fullDescription:
      'A practical commerce program focused on launching, customizing, and scaling modern online storefronts. Ideal for aspiring store owners and freelance e-commerce developers.',
    duration: '8 Weeks',
    fee: 'PKR 18,000',
    level: 'Beginner',
    schedule: 'Tue / Thu · Evening Batch',
    format: 'Online & On-Campus',
    visualTheme: 'ecommerce',
    outcomes: [
      'Launch complete custom-themed online storefronts from scratch',
      'Structure product collections, pricing, shipping, and inventory workflows',
      'Optimize product pages for mobile shoppers and fast checkout',
      'Understand store analytics, conversion tracking, and customer retention',
    ],
    curriculum: [
      {
        module: '01. Store Architecture & Catalog Setup',
        topics: ['Niche Validation', 'Collection Taxonomy', 'Product Photography Standards'],
      },
      {
        module: '02. Theme Customization & Checkout UX',
        topics: ['Landing Page Layout', 'Cart & Checkout Flows', 'Mobile Store Optimization'],
      },
      {
        module: '03. Launch Operations & Growth',
        topics: ['Order Fulfillment Workflows', 'Email Retention', 'Store Audit Checklist'],
      },
    ],
    published: true,
  },
  {
    id: 'course-5',
    slug: 'digital-marketing-seo',
    title: 'Digital Marketing & Search Growth',
    category: 'Digital Marketing',
    shortDescription:
      'Run measurable search, social media, and content marketing campaigns backed by clear audience targeting and analytics.',
    fullDescription:
      'Master practical digital growth across SEO, Meta & Google campaign planning, landing page messaging, and weekly performance reporting using real campaign simulations.',
    duration: '10 Weeks',
    fee: 'PKR 19,000',
    level: 'Intermediate',
    schedule: 'Sat / Sun · Weekend Intensive',
    format: 'Online Live',
    visualTheme: 'marketing',
    outcomes: [
      'Plan keyword research and on-page SEO structures for business sites',
      'Structure paid social and search funnels with clear budget allocation',
      'Write conversion-focused ad copy and landing page messaging',
      'Build clean campaign reports demonstrating ROI for local and global brands',
    ],
    curriculum: [
      {
        module: '01. Search Engine Optimization (SEO)',
        topics: ['Keyword Mapping', 'Technical & On-Page SEO', 'Local Business Visibility'],
      },
      {
        module: '02. Performance Ad Campaigns',
        topics: ['Audience Segmentation', 'Creative Testing', 'Conversion Tracking'],
      },
      {
        module: '03. Content Strategy & Reporting',
        topics: ['Editorial Calendars', 'Analytics Dashboards', 'Client Pitch Decks'],
      },
    ],
    published: true,
  },
  {
    id: 'course-6',
    slug: 'freelancing-career-launchpad',
    title: 'Freelancing & Professional Tech Readiness',
    category: 'Office & Freelancing',
    shortDescription:
      'Develop client communication, proposal writing, portfolio presentation, and project delivery skills for remote careers.',
    fullDescription:
      'Bridge the gap between technical skills and steady income. Learn how to structure service packages, write winning proposals, manage client milestones, and deliver work professionally.',
    duration: '6 Weeks',
    fee: 'PKR 12,000',
    level: 'Beginner',
    schedule: 'Mon / Wed · Morning Batch',
    format: 'Online & On-Campus',
    visualTheme: 'freelancing',
    outcomes: [
      'Craft high-trust freelance profiles and concise service proposals',
      'Scope project milestones, timelines, and client handoff checklists',
      'Communicate clearly in discovery calls and written status updates',
      'Publish a personal portfolio showcasing verified practice projects',
    ],
    curriculum: [
      {
        module: '01. Positioning & Portfolio Packaging',
        topics: ['Service Niche Clarity', 'Case Study Writing', 'Pricing Frameworks'],
      },
      {
        module: '02. Client Acquisition & Delivery',
        topics: ['Proposal Structure', 'Scope Management', 'Long-Term Retainers'],
      },
    ],
    published: true,
  },
];

export const INITIAL_SUCCESS_STORIES: SuccessStory[] = [
  {
    id: 'story-1',
    studentName: 'Hamza Tariq',
    initials: 'HT',
    avatarTone: 'blue',
    courseCompleted: 'Full-Stack Web Development',
    cohort: 'Batch 2025',
    achievement: 'Hired as Junior Frontend Developer within 6 weeks of graduation',
    currentRole: 'Frontend Developer at NorthStack Digital',
    shortTestimonial:
      'Building four real websites during class gave me the confidence to handle technical interviews and live client feedback.',
    fullStory:
      'Before joining PMS Academy, Hamza had watched dozens of online tutorials without ever completing a structured project. Through weekly code reviews and guided labs, he built a multi-page agency site, an e-commerce catalog, and a full React capstone. Within six weeks of completing his portfolio presentation, he received his first full-time developer offer.',
    beforeAfter: {
      before: 'Self-taught beginner struggling to connect concepts into real websites',
      outcome: 'Full-time Frontend Developer shipping React and TypeScript interfaces',
    },
    published: true,
  },
  {
    id: 'story-2',
    studentName: 'Ayesha Siddiqui',
    initials: 'AS',
    avatarTone: 'navy',
    courseCompleted: 'Graphic Design & UI/UX Prototyping',
    cohort: 'Batch 2025',
    achievement: 'Completed 18+ international freelance UI & brand identity projects',
    currentRole: 'Independent UI/UX & Brand Designer',
    shortTestimonial:
      'The instructors pushed us to critique typography, spacing, and real user flows instead of copying templates.',
    fullStory:
      'Ayesha joined PMS Academy while finishing her university degree. By learning Figma component systems and disciplined layout grids, she turned her class assignments into detailed case studies. She now works with boutique hospitality and education clients remotely.',
    beforeAfter: {
      before: 'No formal design process or client-ready portfolio',
      outcome: 'Independent designer serving international small businesses',
    },
    published: true,
  },
  {
    id: 'story-3',
    studentName: 'Usman Afridi',
    initials: 'UA',
    avatarTone: 'sky',
    courseCompleted: 'E-Commerce & Shopify Store Launch',
    cohort: 'Batch 2025',
    achievement: 'Launched a regional apparel storefront and manages 3 client stores',
    currentRole: 'E-Commerce Specialist & Store Founder',
    shortTestimonial:
      'Every session focused on practical store setup, mobile speed, and clean product presentation that actually converts visitors.',
    fullStory:
      'Usman wanted to bring his family’s local garment business online. At PMS Academy, he learned catalog architecture, clean storefront customization, and order workflow setup. After launching his first store successfully, local businesses asked him to build theirs too.',
    beforeAfter: {
      before: 'Offline retail operations with zero digital storefront experience',
      outcome: 'Running an active online brand plus freelance store consulting',
    },
    published: true,
  },
  {
    id: 'story-4',
    studentName: 'Sanaullah Khan',
    initials: 'SK',
    avatarTone: 'indigo',
    courseCompleted: 'Frontend Engineering with React & UI Systems',
    cohort: 'Batch 2026',
    achievement: 'Built a custom student learning portal and won Best Capstone Project',
    currentRole: 'Associate UI Engineer',
    shortTestimonial:
      'The project-based feedback loop at PMS Academy feels like working inside a real software studio.',
    fullStory:
      'Sanaullah enrolled in the evening React track while working part-time. He focused intensely on accessible forms, clean data tables, and responsive layouts. His capstone project stood out during Demo Day and directly led to an engineering internship that converted to a full-time role.',
    beforeAfter: {
      before: 'Static HTML/CSS hobbyist looking for modern framework fluency',
      outcome: 'Associate UI Engineer building production React dashboards',
    },
    published: true,
  },
];

export const INITIAL_PROJECTS: StudentProject[] = [
  {
    id: 'proj-1',
    title: 'Khyber Care Medical Clinic Portal',
    studentAuthor: 'Hamza Tariq',
    category: 'Web Development',
    description:
      'Responsive multi-page healthcare portal featuring department directories, specialist profiles, and an interactive appointment booking flow.',
    technologies: ['React', 'TypeScript', 'Tailwind CSS', 'React Router'],
    liveUrl: 'https://example.com/khyber-care-demo',
    githubUrl: 'https://github.com/example/khyber-care-portal',
    visualScheme: 'clinic',
    highlights: [
      'Mobile-first appointment scheduler with step-by-step validation',
      'Accessible department search and doctor availability directory',
      'Clean blue-and-white clinical visual hierarchy',
    ],
    published: true,
  },
  {
    id: 'proj-2',
    title: 'Zayton Artisan Goods Storefront',
    studentAuthor: 'Usman Afridi',
    category: 'E-commerce',
    description:
      'Modern online retail storefront showcasing handcrafted ceramics and home goods with instant category filtering and slide-out cart drawer.',
    technologies: ['React', 'Tailwind CSS', 'Context API', 'Framer Motion'],
    liveUrl: 'https://example.com/zayton-store-demo',
    githubUrl: 'https://github.com/example/zayton-storefront',
    visualScheme: 'storefront',
    highlights: [
      'Real-time category filters and variant selector',
      'Persistent slide-over shopping bag with quantity controls',
      'Optimized mobile checkout summary',
    ],
    published: true,
  },
  {
    id: 'proj-3',
    title: 'Northline Architecture & Interiors',
    studentAuthor: 'Ayesha Siddiqui',
    category: 'Business Websites',
    description:
      'Editorial corporate website for a regional architecture consultancy featuring project case studies, studio capabilities, and consultation requests.',
    technologies: ['TypeScript', 'Tailwind CSS', 'Responsive Grid'],
    liveUrl: 'https://example.com/northline-arch-demo',
    visualScheme: 'agency',
    highlights: [
      'Asymmetric editorial project showcase grid',
      'Structured consultation inquiry form with validation',
      'Fast, accessible navigation across desktop and mobile',
    ],
    published: true,
  },
  {
    id: 'proj-4',
    title: 'Sanaullah Dev — Interactive Portfolio',
    studentAuthor: 'Sanaullah Khan',
    category: 'Portfolio Websites',
    description:
      'Minimalist developer portfolio highlighting React case studies, technical skills matrix, and downloadable resume preview.',
    technologies: ['React', 'TypeScript', 'Motion', 'Tailwind CSS'],
    liveUrl: 'https://example.com/sanaullah-portfolio-demo',
    githubUrl: 'https://github.com/example/dev-portfolio',
    visualScheme: 'portfolio',
    highlights: [
      'Interactive case study drawer with technical breakdowns',
      'Keyboard-friendly navigation and crisp typography',
      'Zero-clutter contact and project inquiry flow',
    ],
    published: true,
  },
  {
    id: 'proj-5',
    title: 'EduTrack Classroom Planner UI',
    studentAuthor: 'Bilal Ahmed',
    category: 'Other Projects',
    description:
      'Interactive study schedule and module progress workspace designed for academy cohorts to track weekly assignments and lab milestones.',
    technologies: ['React', 'TypeScript', 'Tailwind CSS', 'Lucide Icons'],
    liveUrl: 'https://example.com/edutrack-demo',
    githubUrl: 'https://github.com/example/edutrack-ui',
    visualScheme: 'lms',
    highlights: [
      'Weekly module completion tracker with clean tabular metrics',
      'Filterable assignment list with status indicators',
      'Responsive sidebar and mobile drawer layout',
    ],
    published: true,
  },
  {
    id: 'proj-6',
    title: 'MetricFlow Analytics Landing',
    studentAuthor: 'Mariam Noor',
    category: 'Web Development',
    description:
      'SaaS product landing page with interactive feature switcher, comparison matrix, and live pricing calculator.',
    technologies: ['React', 'Tailwind CSS', 'Motion'],
    liveUrl: 'https://example.com/metricflow-demo',
    visualScheme: 'saas',
    highlights: [
      'Interactive feature tab showcase with smooth transitions',
      'Clean comparison table with tabular numerals',
      'Conversion-focused demo booking section',
    ],
    published: true,
  },
];

export const INITIAL_REVIEWS: StudentReview[] = [
  {
    id: 'rev-1',
    studentName: 'Zainab Qureshi',
    initials: 'ZQ',
    courseName: 'Full-Stack Web Development',
    rating: 5,
    reviewText:
      'The mentors explain complex concepts clearly and review every line of our project code. Having a structured roadmap made all the difference for my career switch.',
    reviewDate: 'February 2026',
    published: true,
  },
  {
    id: 'rev-2',
    studentName: 'Fawad Hussain',
    initials: 'FH',
    courseName: 'Graphic Design & UI/UX Prototyping',
    rating: 5,
    reviewText:
      'Calm learning environment, small batch sizes, and practical assignments every week. By week eight I already had polished projects to show clients.',
    reviewDate: 'January 2026',
    published: true,
  },
  {
    id: 'rev-3',
    studentName: 'Hira Malik',
    initials: 'HM',
    courseName: 'E-Commerce & Shopify Store Launch',
    rating: 5,
    reviewText:
      'I joined with zero technical background and launched my first live store before the final week. The instructors are patient and always available for guidance.',
    reviewDate: 'January 2026',
    published: true,
  },
  {
    id: 'rev-4',
    studentName: 'Saadullah Jan',
    initials: 'SJ',
    courseName: 'Frontend Engineering with React & UI Systems',
    rating: 4,
    reviewText:
      'Great emphasis on responsive design and clean TypeScript code. The capstone demo day really prepares you for real interviews.',
    reviewDate: 'December 2025',
    published: true,
  },
];

export const INITIAL_ADMISSIONS: AdmissionApplication[] = [
  {
    id: 'adm-1',
    referenceCode: 'PMS-2026-1041',
    fullName: 'Daniyal Ahmad',
    fatherName: 'Tariq Ahmad',
    whatsappNumber: '+92 301 0000111',
    email: 'daniyal.sample@example.com',
    city: 'Peshawar',
    courseId: 'course-1',
    courseTitle: 'Full-Stack Web Development',
    educationQualification: 'BS Computer Science (In Progress)',
    preferredTiming: 'Evening (4:00 PM – 6:00 PM)',
    studyMode: 'Physical',
    additionalMessage: 'Looking forward to joining the upcoming Monday batch.',
    submittedAt: '2026-03-10',
    status: 'Pending Review',
  },
  {
    id: 'adm-2',
    referenceCode: 'PMS-2026-1042',
    fullName: 'Maham Riaz',
    fatherName: 'Riazuddin Khan',
    whatsappNumber: '+92 333 0000222',
    email: 'maham.sample@example.com',
    city: 'Islamabad',
    courseId: 'course-3',
    courseTitle: 'Graphic Design & UI/UX Prototyping',
    educationQualification: 'Bachelor of Fine Arts',
    preferredTiming: 'Afternoon (2:00 PM – 4:00 PM)',
    studyMode: 'Online',
    additionalMessage: 'Interested in live online sessions and Figma portfolio reviews.',
    submittedAt: '2026-03-09',
    status: 'Contacted',
  },
  {
    id: 'adm-3',
    referenceCode: 'PMS-2026-1043',
    fullName: 'Kamran Shinwari',
    fatherName: 'Niaz Ali',
    whatsappNumber: '+92 345 0000333',
    email: 'kamran.sample@example.com',
    city: 'Peshawar',
    courseId: 'course-4',
    courseTitle: 'E-Commerce & Shopify Store Launch',
    educationQualification: 'Intermediate / FSc',
    preferredTiming: 'Evening (6:00 PM – 8:00 PM)',
    studyMode: 'Physical',
    additionalMessage: 'Planning to build a retail store for leather footwear.',
    submittedAt: '2026-03-07',
    status: 'Enrolled',
  },
];
