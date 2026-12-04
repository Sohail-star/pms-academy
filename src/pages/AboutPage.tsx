import { ArrowRight, BookOpenCheck, Compass, Laptop, Target, Users } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { AcademyLogo } from '../components/AcademyVisuals';
import { PageHeader } from '../components/PageHeader';
import { useAcademy } from '../context/AcademyContext';

const PILLARS = [
  {
    title: '01. Professional Learning Environment',
    description:
      'Focused classroom labs and distraction-free online cohorts designed for deep concentration, peer collaboration, and constructive mentor feedback.',
    icon: Users,
  },
  {
    title: '02. Career-Aligned Skills Development',
    description:
      'Every syllabus focuses on the exact tools, workflows, and engineering or design standards employers and freelance clients expect today.',
    icon: Target,
  },
  {
    title: '03. Practical Project-Based Learning',
    description:
      'Learners spend over 70% of class time building real websites, storefronts, UI prototypes, and live portfolio projects rather than memorizing slides.',
    icon: Laptop,
  },
];

export function AboutPage() {
  const { siteSettings } = useAcademy();
  const [imageError, setImageError] = useState(false);

  return (
    <div className="bg-white">
      <PageHeader
        eyebrow={`About ${siteSettings.academyName}`}
        title="Building Practical Skills for Tomorrow’s Digital Leaders"
        description="PMS Academy is a modern technology and creative skills institute dedicated to turning curious learners into confident builders."
      />

      {/* Two-Column Academy Intro & Showcase Image */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-16">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
          <div className="lg:col-span-6 flex flex-col justify-center space-y-5">
            <p className="text-sm font-semibold text-[#1677D2]">Who We Are</p>
            <h2 className="font-display font-bold text-2xl sm:text-3xl text-[#173B63]">
              Bridging Classroom Theory and Real Industry Execution
            </h2>
            <p className="text-base text-[#173B63]/80 leading-relaxed">
              Many students complete degrees or watch countless online videos yet still feel unprepared when facing a real client brief or technical interview. PMS Academy was created to close that gap through structured, small-batch practical mentorship.
            </p>
            <p className="text-base text-[#173B63]/80 leading-relaxed">
              Whether attending on-campus or joining live interactive online sessions, every student works step-by-step on real web applications, UI systems, and e-commerce storefronts reviewed directly by practicing instructors.
            </p>

            <div className="grid grid-cols-2 gap-4 pt-2">
              <div className="rounded-2xl bg-[#F5F9FD] border border-[#DCEBFA] p-4">
                <p className="font-display font-bold text-2xl text-[#1677D2] tabular-nums">70%+</p>
                <p className="text-xs text-[#173B63]/75 mt-1">Hands-on Lab & Project Time</p>
              </div>
              <div className="rounded-2xl bg-[#F5F9FD] border border-[#DCEBFA] p-4">
                <p className="font-display font-bold text-2xl text-[#173B63] tabular-nums">1-on-1</p>
                <p className="text-xs text-[#173B63]/75 mt-1">Portfolio & Code Reviews</p>
              </div>
            </div>
          </div>

          <div className="lg:col-span-6 flex">
            <div className="w-full rounded-3xl bg-[#EAF5FF] border border-[#CFE3F8] p-4 sm:p-5 flex flex-col justify-between">
              {!imageError ? (
                <div className="rounded-2xl overflow-hidden border border-[#DCEBFA] bg-white flex-1 flex items-center">
                  <img
                    src="/assets/aistudio/3B94D81A-FADE-4FF8-9485-DAEAC297904E_1245089d.png"
                    alt="PMS Academy campus, students, and learning platform showcase"
                    referrerPolicy="no-referrer"
                    onError={() => setImageError(true)}
                    className="w-full h-full object-cover"
                  />
                </div>
              ) : (
                <div className="rounded-2xl bg-gradient-to-br from-[#EAF5FF] to-white border border-[#DCEBFA] p-8 flex-1 flex flex-col items-center justify-center text-center space-y-3">
                  <AcademyLogo className="w-16 h-16" />
                  <p className="font-display font-bold text-xl text-[#173B63]">
                    {siteSettings.academyName}
                  </p>
                  <p className="text-sm text-[#173B63]/75 max-w-xs">
                    {siteSettings.tagline} · {siteSettings.addressPlaceholder}
                  </p>
                </div>
              )}
              <div className="pt-3 flex items-center justify-between text-xs text-[#173B63]/75">
                <span>{siteSettings.academyName} Learning Showcase</span>
                <span className="font-medium text-[#1677D2]">{siteSettings.tagline}</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Mission and Vision */}
      <section className="bg-[#F5F9FD] border-y border-[#DCEBFA] py-14 sm:py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-stretch">
            <div className="rounded-2xl bg-white border border-[#DCEBFA] p-7 sm:p-8 space-y-3">
              <div className="w-11 h-11 rounded-xl bg-[#EAF5FF] text-[#1677D2] flex items-center justify-center">
                <Compass className="w-5 h-5" />
              </div>
              <h2 className="font-display font-bold text-2xl text-[#173B63]">Our Mission</h2>
              <p className="text-sm sm:text-base text-[#173B63]/80 leading-relaxed">
                To deliver accessible, disciplined, and project-driven technology education that equips youth and career switchers with verifiable digital skills, confidence, and ethical professional habits.
              </p>
            </div>

            <div className="rounded-2xl bg-white border border-[#DCEBFA] p-7 sm:p-8 space-y-3">
              <div className="w-11 h-11 rounded-xl bg-[#EAF5FF] text-[#1677D2] flex items-center justify-center">
                <BookOpenCheck className="w-5 h-5" />
              </div>
              <h2 className="font-display font-bold text-2xl text-[#173B63]">Our Vision</h2>
              <p className="text-sm sm:text-base text-[#173B63]/80 leading-relaxed">
                To build a trusted regional center of technical excellence where every graduate leaves with real software or design work they built themselves — ready to lead local and remote teams.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Why Choose PMS Academy */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-16 space-y-10">
        <div className="max-w-2xl space-y-2">
          <p className="text-sm font-semibold text-[#1677D2]">Why Choose PMS Academy</p>
          <h2 className="font-display font-bold text-2xl sm:text-3xl text-[#173B63]">
            An Academic Experience Built Around Real Outcomes
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {PILLARS.map((pillar) => {
            const Icon = pillar.icon;
            return (
              <div
                key={pillar.title}
                className="rounded-2xl bg-white border border-[#DCEBFA] p-6 sm:p-7 space-y-4"
              >
                <div className="w-11 h-11 rounded-xl bg-[#EAF5FF] text-[#1677D2] flex items-center justify-center">
                  <Icon className="w-5 h-5" />
                </div>
                <h3 className="font-display font-bold text-lg text-[#173B63]">{pillar.title}</h3>
                <p className="text-sm text-[#173B63]/75 leading-relaxed">{pillar.description}</p>
              </div>
            );
          })}
        </div>

        <div className="rounded-2xl bg-[#EAF5FF] border border-[#CFE3F8] p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h3 className="font-display font-bold text-xl text-[#173B63]">
              Want to Visit or Join Our Next Cohort?
            </h3>
            <p className="text-sm text-[#173B63]/75 mt-1">
              Explore available courses or submit an online admission application today.
            </p>
          </div>
          <div className="flex flex-wrap gap-3 shrink-0">
            <Link
              to="/courses"
              className="px-5 py-2.5 rounded-xl bg-white border border-[#CFE3F8] text-[#173B63] text-sm font-semibold hover:bg-[#F5F9FD]"
            >
              Browse Courses
            </Link>
            <Link
              to="/admission"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#1677D2] text-white text-sm font-semibold hover:bg-[#1362B0]"
            >
              Apply Now
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
