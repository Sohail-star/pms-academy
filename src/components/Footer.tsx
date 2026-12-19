import { Facebook, Instagram, Linkedin, Mail, MapPin, MessageCircle, Phone, Youtube } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAcademy } from '../context/AcademyContext';
import { WebsiteControls } from '../types/academy';
import { AcademyLogo, TikTokIcon } from './AcademyVisuals';
import { PWAInstallButton } from './PWAInstallButton';

function isFooterRouteAllowed(path: string, controls: WebsiteControls): boolean {
  if (path === '/courses') return controls.showCoursesSection;
  if (path === '/success-stories') return controls.showSuccessStoriesSection;
  if (path === '/projects') return controls.showStudentProjectsSection;
  if (path === '/reviews') return controls.showReviewsSection;
  if (path === '/admission') return controls.showAdmissionForm;
  if (path === '/contact') return controls.showContactSection;
  return true;
}

export function Footer() {
  const { courses, siteSettings, adminAuth, buildWhatsAppUrl } = useAcademy();
  if (!siteSettings.showFooter) {
    return null;
  }

  const { controls } = siteSettings;
  const activeCourses = courses.filter((c) => c.published).slice(0, 5);
  const whatsappUrl = buildWhatsAppUrl();
  const telHref = `tel:${siteSettings.phoneNumber.replace(/[^+\d]/g, '')}`;
  const quickLinks = siteSettings.footerQuickLinks.filter(
    (item) => item.visible && isFooterRouteAllowed(item.path, controls)
  );

  return (
    <footer className="bg-[#173B63] dark:bg-[#070D17] text-white border-t border-[#244E7D] dark:border-[#1E2E47]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-10">
          {/* Brand Summary */}
          <div className="lg:col-span-4 space-y-4">
            <Link to="/" className="inline-flex items-center gap-2.5">
              <AcademyLogo className="w-9 h-9" logoUrl={siteSettings.logoUrl} />
              <span className="font-display font-bold text-xl tracking-tight text-white">
                {siteSettings.academyName}
              </span>
            </Link>
            <p className="text-sm text-[#EAF5FF]/80 leading-relaxed max-w-sm">
              {siteSettings.footerDescription}
            </p>
            <PWAInstallButton variant="footer" />
            <div className="flex flex-wrap items-center gap-2.5 pt-1">
              {controls.showLinkedin && siteSettings.linkedinUrl && (
                <a
                  href={siteSettings.linkedinUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={`${siteSettings.academyName} on LinkedIn`}
                  className="w-10 h-10 rounded-xl bg-white/10 hover:bg-[#1677D2] flex items-center justify-center transition-colors"
                >
                  <Linkedin className="w-4 h-4" />
                </a>
              )}
              {controls.showTiktok && siteSettings.tiktokUrl && (
                <a
                  href={siteSettings.tiktokUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={`${siteSettings.academyName} on TikTok`}
                  className="w-10 h-10 rounded-xl bg-white/10 hover:bg-[#1677D2] flex items-center justify-center transition-colors"
                >
                  <TikTokIcon className="w-4 h-4" />
                </a>
              )}
              {siteSettings.facebookUrl && (
                <a
                  href={siteSettings.facebookUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={`${siteSettings.academyName} on Facebook`}
                  className="w-10 h-10 rounded-xl bg-white/10 hover:bg-[#1677D2] flex items-center justify-center transition-colors"
                >
                  <Facebook className="w-4 h-4" />
                </a>
              )}
              {siteSettings.youtubeUrl && (
                <a
                  href={siteSettings.youtubeUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={`${siteSettings.academyName} on YouTube`}
                  className="w-10 h-10 rounded-xl bg-white/10 hover:bg-[#1677D2] flex items-center justify-center transition-colors"
                >
                  <Youtube className="w-4 h-4" />
                </a>
              )}
              {siteSettings.instagramUrl && (
                <a
                  href={siteSettings.instagramUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={`${siteSettings.academyName} on Instagram`}
                  className="w-10 h-10 rounded-xl bg-white/10 hover:bg-[#1677D2] flex items-center justify-center transition-colors"
                >
                  <Instagram className="w-4 h-4" />
                </a>
              )}
            </div>
          </div>

          {/* Quick Links */}
          <div className="lg:col-span-2 space-y-3">
            <h3 className="font-display font-semibold text-sm text-white">Quick Links</h3>
            <ul className="space-y-2.5 text-sm text-[#EAF5FF]/80">
              {quickLinks.map((item) => (
                <li key={item.id}>
                  {item.path.startsWith('http://') || item.path.startsWith('https://') ? (
                    <a
                      href={item.path}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="hover:text-white transition-colors"
                    >
                      {item.label}
                    </a>
                  ) : (
                    <Link to={item.path} className="hover:text-white transition-colors">
                      {item.label}
                    </Link>
                  )}
                </li>
              ))}
            </ul>
          </div>

          {/* Courses Links */}
          {controls.showCoursesSection && (
            <div className="lg:col-span-3 space-y-3">
              <h3 className="font-display font-semibold text-sm text-white">Popular Courses</h3>
              <ul className="space-y-2.5 text-sm text-[#EAF5FF]/80">
                {activeCourses.length === 0 ? (
                  <li>
                    <Link to="/courses" className="hover:text-white transition-colors">
                      Explore All Courses
                    </Link>
                  </li>
                ) : (
                  activeCourses.map((course) => (
                    <li key={course.id}>
                      <Link
                        to={`/courses/${course.slug}`}
                        className="hover:text-white transition-colors line-clamp-1"
                      >
                        {course.title}
                      </Link>
                    </li>
                  ))
                )}
              </ul>
            </div>
          )}

          {/* Contact Details */}
          {controls.showContactSection && (
            <div className="lg:col-span-3 space-y-3">
              <h3 className="font-display font-semibold text-sm text-white">Contact & Admissions</h3>
              <ul className="space-y-3 text-sm text-[#EAF5FF]/85">
                <li className="flex items-start gap-2.5">
                  <MapPin className="w-4 h-4 text-[#69B7F7] shrink-0 mt-0.5" />
                  <span>{siteSettings.address}</span>
                </li>
                {controls.showEmail && (
                  <li className="flex items-center gap-2.5">
                    <Mail className="w-4 h-4 text-[#69B7F7] shrink-0" />
                    <a
                      href={`mailto:${siteSettings.email}`}
                      className="hover:text-white transition-colors break-all"
                    >
                      {siteSettings.email}
                    </a>
                  </li>
                )}
                {controls.showPhone && (
                  <li className="flex items-center gap-2.5">
                    <Phone className="w-4 h-4 text-[#69B7F7] shrink-0" />
                    <a
                      href={telHref}
                      className="hover:text-white transition-colors tabular-nums"
                    >
                      {siteSettings.phoneNumber}
                    </a>
                  </li>
                )}
                <li className="pt-1">
                  <a
                    href={whatsappUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-[#1677D2] hover:bg-[#1E88E5] text-white text-xs font-semibold transition-colors"
                  >
                    <MessageCircle className="w-4 h-4" />
                    Chat on WhatsApp ({siteSettings.whatsappDisplay})
                  </a>
                </li>
              </ul>
            </div>
          )}
        </div>

        <div className="mt-12 pt-6 border-t border-white/10 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#EAF5FF]/70">
          <p>
            © {new Date().getFullYear()} {siteSettings.academyName}. {siteSettings.copyrightText}
          </p>
          <div className="flex items-center gap-4">
            <span>{siteSettings.tagline}</span>
            <span aria-hidden="true" className="text-white/30">·</span>
            <Link
              to={adminAuth.authenticated ? '/admin' : '/admin/login'}
              className="text-[#69B7F7] hover:text-white font-semibold transition-colors"
            >
              {adminAuth.authenticated ? 'Super Admin Dashboard' : 'Super Admin Login'}
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
