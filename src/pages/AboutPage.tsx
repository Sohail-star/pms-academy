import { ArrowRight, BookOpenCheck, Compass, Laptop, Target, Users } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AcademyLogo } from '../components/AcademyVisuals';
import { PageHeader } from '../components/PageHeader';
import { useAcademy } from '../context/AcademyContext';

const PILLAR_ICONS = [Users, Target, Laptop, Compass];

function getInitials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('') || 'PM';
}

function TeamMemberAvatar({ name, photoUrl }: { name: string; photoUrl?: string }) {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [photoUrl]);

  if (photoUrl && !failed) {
    return (
      <img
        src={photoUrl}
        alt={name}
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className="w-14 h-14 rounded-2xl object-cover shrink-0 border border-[#CFE3F8] dark:border-[#2B4163]"
      />
    );
  }

  return (
    <div className="w-14 h-14 rounded-2xl bg-[#1677D2] text-white font-display font-bold text-base flex items-center justify-center shrink-0">
      {getInitials(name)}
    </div>
  );
}

function GalleryPhoto({
  imageUrl,
  title,
  academyName,
}: {
  imageUrl: string;
  title: string;
  academyName: string;
}) {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [imageUrl]);

  if (!failed && imageUrl) {
    return (
      <img
        src={imageUrl}
        alt={title}
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className="w-full h-full object-cover"
      />
    );
  }

  return (
    <div className="w-full h-full flex flex-col items-center justify-center p-4 text-center bg-gradient-to-br from-[#EAF5FF] to-[#F5F9FD] dark:from-[#0E1829] dark:to-[#132035]">
      <AcademyLogo className="w-10 h-10 mb-1.5" />
      <span className="text-xs font-semibold text-[#173B63]/75 dark:text-slate-300 line-clamp-1">
        {academyName}
      </span>
    </div>
  );
}

export function AboutPage() {
  const { siteSettings, aboutContent, gallery } = useAcademy();
  const { controls } = siteSettings;
  const [imageError, setImageError] = useState(false);

  const showcaseSrc =
    aboutContent.showcaseImageUrl ||
    '/assets/aistudio/3B94D81A-FADE-4FF8-9485-DAEAC297904E_1245089d.png';

  useEffect(() => {
    setImageError(false);
  }, [showcaseSrc]);

  const publishedGallery = gallery.filter((g) => g.published);
  const publishedTeam = (aboutContent.teamMembers || []).filter((m) => m.published);
  const visibility = aboutContent.sectionVisibility || {
    showIntro: true,
    showAchievements: true,
    showMissionVision: true,
    showPillars: true,
    showTeam: true,
    showGallery: true,
  };

  const achievements =
    aboutContent.achievements && aboutContent.achievements.length > 0
      ? aboutContent.achievements
      : [
          { id: 'ach-stat1', value: aboutContent.stat1Value, label: aboutContent.stat1Label },
          { id: 'ach-stat2', value: aboutContent.stat2Value, label: aboutContent.stat2Label },
        ];

  return (
    <div className="bg-white dark:bg-[#0B1320] transition-colors">
      <PageHeader
        eyebrow={`About ${siteSettings.academyName}`}
        title={aboutContent.pageTitle}
        description={aboutContent.pageDescription}
      />

      {/* Two-Column Academy Intro & Showcase Image */}
      {visibility.showIntro && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-16">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
            <div className="lg:col-span-6 flex flex-col justify-center space-y-5">
              <p className="text-sm font-semibold text-[#1677D2] dark:text-[#69B7F7]">
                {aboutContent.introEyebrow}
              </p>
              <h2 className="font-display font-bold text-2xl sm:text-3xl text-[#173B63] dark:text-white">
                {aboutContent.introTitle}
              </h2>
              <p className="text-base text-[#173B63]/80 dark:text-slate-300 leading-relaxed">
                {aboutContent.introParagraph1}
              </p>
              <p className="text-base text-[#173B63]/80 dark:text-slate-300 leading-relaxed">
                {aboutContent.introParagraph2}
              </p>

              {visibility.showAchievements && achievements.length > 0 && (
                <div className="grid grid-cols-2 gap-4 pt-2">
                  {achievements.map((item, idx) => (
                    <div
                      key={item.id}
                      className="rounded-2xl bg-[#F5F9FD] dark:bg-[#111C2E] border border-[#DCEBFA] dark:border-[#243652] p-4"
                    >
                      <p
                        className={`font-display font-bold text-2xl tabular-nums ${
                          idx % 2 === 0
                            ? 'text-[#1677D2] dark:text-[#69B7F7]'
                            : 'text-[#173B63] dark:text-white'
                        }`}
                      >
                        {item.value}
                      </p>
                      <p className="text-xs text-[#173B63]/75 dark:text-slate-400 mt-1">
                        {item.label}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="lg:col-span-6 flex">
              <div className="w-full rounded-3xl bg-[#EAF5FF] dark:bg-[#111C2E] border border-[#CFE3F8] dark:border-[#243652] p-4 sm:p-5 flex flex-col justify-between">
                {!imageError ? (
                  <div className="rounded-2xl overflow-hidden border border-[#DCEBFA] dark:border-[#243652] bg-white dark:bg-[#0E1829] flex-1 flex items-center">
                    <img
                      src={showcaseSrc}
                      alt={`${siteSettings.academyName} campus, students, and learning platform showcase`}
                      referrerPolicy="no-referrer"
                      onError={() => setImageError(true)}
                      className="w-full h-full object-cover"
                    />
                  </div>
                ) : (
                  <div className="rounded-2xl bg-gradient-to-br from-[#EAF5FF] to-white dark:from-[#0E1829] dark:to-[#111C2E] border border-[#DCEBFA] dark:border-[#243652] p-8 flex-1 flex flex-col items-center justify-center text-center space-y-3">
                    <AcademyLogo className="w-16 h-16" logoUrl={siteSettings.logoUrl} />
                    <p className="font-display font-bold text-xl text-[#173B63] dark:text-white">
                      {siteSettings.academyName}
                    </p>
                    <p className="text-sm text-[#173B63]/75 dark:text-slate-300 max-w-xs">
                      {siteSettings.tagline} · {siteSettings.address}
                    </p>
                  </div>
                )}
                <div className="pt-3 flex items-center justify-between text-xs text-[#173B63]/75 dark:text-slate-300">
                  <span>{siteSettings.academyName} Learning Showcase</span>
                  <span className="font-medium text-[#1677D2] dark:text-[#69B7F7]">
                    {siteSettings.tagline}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Standalone Achievements bar if Intro is hidden but Achievements is visible */}
      {!visibility.showIntro && visibility.showAchievements && achievements.length > 0 && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-12">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {achievements.map((item, idx) => (
              <div
                key={item.id}
                className="rounded-2xl bg-[#F5F9FD] dark:bg-[#111C2E] border border-[#DCEBFA] dark:border-[#243652] p-5"
              >
                <p
                  className={`font-display font-bold text-2xl tabular-nums ${
                    idx % 2 === 0
                      ? 'text-[#1677D2] dark:text-[#69B7F7]'
                      : 'text-[#173B63] dark:text-white'
                  }`}
                >
                  {item.value}
                </p>
                <p className="text-xs text-[#173B63]/75 dark:text-slate-400 mt-1">{item.label}</p>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Mission and Vision */}
      {visibility.showMissionVision && (
        <section className="bg-[#F5F9FD] dark:bg-[#0F1829] border-y border-[#DCEBFA] dark:border-[#1E2E47] py-14 sm:py-16">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-stretch">
              <div className="rounded-2xl bg-white dark:bg-[#111C2E] border border-[#DCEBFA] dark:border-[#243652] p-7 sm:p-8 space-y-3">
                <div className="w-11 h-11 rounded-xl bg-[#EAF5FF] dark:bg-[#172C49] text-[#1677D2] dark:text-[#69B7F7] flex items-center justify-center">
                  <Compass className="w-5 h-5" />
                </div>
                <h2 className="font-display font-bold text-2xl text-[#173B63] dark:text-white">
                  {aboutContent.missionTitle}
                </h2>
                <p className="text-sm sm:text-base text-[#173B63]/80 dark:text-slate-300 leading-relaxed">
                  {aboutContent.missionText}
                </p>
              </div>

              <div className="rounded-2xl bg-white dark:bg-[#111C2E] border border-[#DCEBFA] dark:border-[#243652] p-7 sm:p-8 space-y-3">
                <div className="w-11 h-11 rounded-xl bg-[#EAF5FF] dark:bg-[#172C49] text-[#1677D2] dark:text-[#69B7F7] flex items-center justify-center">
                  <BookOpenCheck className="w-5 h-5" />
                </div>
                <h2 className="font-display font-bold text-2xl text-[#173B63] dark:text-white">
                  {aboutContent.visionTitle}
                </h2>
                <p className="text-sm sm:text-base text-[#173B63]/80 dark:text-slate-300 leading-relaxed">
                  {aboutContent.visionText}
                </p>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Pillars, Team, Gallery, CTA */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-16 space-y-14">
        {visibility.showPillars && aboutContent.pillars.length > 0 && (
          <div className="space-y-8">
            <div className="max-w-2xl space-y-2">
              <p className="text-sm font-semibold text-[#1677D2] dark:text-[#69B7F7]">
                Why Choose {siteSettings.academyName}
              </p>
              <h2 className="font-display font-bold text-2xl sm:text-3xl text-[#173B63] dark:text-white">
                An Academic Experience Built Around Real Outcomes
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {aboutContent.pillars.map((pillar, idx) => {
                const Icon = PILLAR_ICONS[idx % PILLAR_ICONS.length];
                return (
                  <div
                    key={`${pillar.title}-${idx}`}
                    className="rounded-2xl bg-white dark:bg-[#111C2E] border border-[#DCEBFA] dark:border-[#243652] p-6 sm:p-7 space-y-4"
                  >
                    <div className="w-11 h-11 rounded-xl bg-[#EAF5FF] dark:bg-[#172C49] text-[#1677D2] dark:text-[#69B7F7] flex items-center justify-center">
                      <Icon className="w-5 h-5" />
                    </div>
                    <h3 className="font-display font-bold text-lg text-[#173B63] dark:text-white">
                      {pillar.title}
                    </h3>
                    <p className="text-sm text-[#173B63]/75 dark:text-slate-300 leading-relaxed">
                      {pillar.description}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Faculty & Team Members */}
        {visibility.showTeam && publishedTeam.length > 0 && (
          <div className="space-y-8">
            <div className="max-w-2xl space-y-2">
              <p className="text-sm font-semibold text-[#1677D2] dark:text-[#69B7F7]">
                Mentors & Leadership
              </p>
              <h2 className="font-display font-bold text-2xl sm:text-3xl text-[#173B63] dark:text-white">
                Meet Our Instructors & Team
              </h2>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {publishedTeam.map((member) => (
                <article
                  key={member.id}
                  className="rounded-2xl bg-white dark:bg-[#111C2E] border border-[#DCEBFA] dark:border-[#243652] p-6 space-y-4"
                >
                  <div className="flex items-center gap-4">
                    <TeamMemberAvatar name={member.name} photoUrl={member.photoUrl} />
                    <div className="min-w-0">
                      <h3 className="font-display font-bold text-lg text-[#173B63] dark:text-white truncate">
                        {member.name}
                      </h3>
                      <p className="text-xs font-semibold text-[#1677D2] dark:text-[#69B7F7] truncate">
                        {member.role}
                      </p>
                    </div>
                  </div>
                  <p className="text-sm text-[#173B63]/80 dark:text-slate-300 leading-relaxed">
                    {member.bio}
                  </p>
                </article>
              ))}
            </div>
          </div>
        )}

        {/* Academy Gallery Showcase */}
        {visibility.showGallery && controls.showGallerySection && publishedGallery.length > 0 && (
          <div className="space-y-6">
            <div className="space-y-2">
              <p className="text-sm font-semibold text-[#1677D2] dark:text-[#69B7F7]">
                Campus & Classroom Life
              </p>
              <h2 className="font-display font-bold text-2xl sm:text-3xl text-[#173B63] dark:text-white">
                {siteSettings.academyName} Gallery
              </h2>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {publishedGallery.map((item) => (
                <figure
                  key={item.id}
                  className="rounded-2xl bg-white dark:bg-[#111C2E] border border-[#DCEBFA] dark:border-[#243652] overflow-hidden flex flex-col"
                >
                  <div className="aspect-[16/10] bg-[#EAF5FF] dark:bg-[#0E1829] overflow-hidden">
                    <GalleryPhoto
                      imageUrl={item.imageUrl}
                      title={item.title}
                      academyName={siteSettings.academyName}
                    />
                  </div>
                  <figcaption className="p-5 space-y-1.5">
                    <p className="text-xs font-semibold text-[#1677D2] dark:text-[#69B7F7]">
                      {item.category}
                    </p>
                    <h3 className="font-display font-bold text-base text-[#173B63] dark:text-white">
                      {item.title}
                    </h3>
                    {item.caption && (
                      <p className="text-sm text-[#173B63]/75 dark:text-slate-300 leading-relaxed">
                        {item.caption}
                      </p>
                    )}
                  </figcaption>
                </figure>
              ))}
            </div>
          </div>
        )}

        {(controls.showCoursesSection || controls.showAdmissionForm) && (
          <div className="rounded-2xl bg-[#EAF5FF] dark:bg-[#111C2E] border border-[#CFE3F8] dark:border-[#243652] p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h3 className="font-display font-bold text-xl text-[#173B63] dark:text-white">
                Want to Visit or Join Our Next Cohort?
              </h3>
              <p className="text-sm text-[#173B63]/75 dark:text-slate-300 mt-1">
                Explore available courses or submit an online admission application today.
              </p>
            </div>
            <div className="flex flex-wrap gap-3 shrink-0">
              {controls.showCoursesSection && (
                <Link
                  to="/courses"
                  className="px-5 py-2.5 rounded-xl bg-white dark:bg-[#17263D] border border-[#CFE3F8] dark:border-[#2B4163] text-[#173B63] dark:text-slate-100 text-sm font-semibold hover:bg-[#F5F9FD] dark:hover:bg-[#1E3352]"
                >
                  Browse Courses
                </Link>
              )}
              {controls.showAdmissionForm && (
                <Link
                  to="/admission"
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#1677D2] text-white text-sm font-semibold hover:bg-[#1362B0]"
                >
                  Apply Now
                  <ArrowRight className="w-4 h-4" />
                </Link>
              )}
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
