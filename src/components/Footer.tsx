import { Facebook, Instagram, Linkedin, Mail, MapPin, MessageCircle, Phone, Youtube } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAcademy } from '../context/AcademyContext';
import { AcademyLogo } from './AcademyVisuals';

export function Footer() {
  const { courses, siteSettings } = useAcademy();
  const activeCourses = courses.filter((c) => c.published).slice(0, 5);
  const whatsappUrl = `https://wa.me/${siteSettings.whatsappNumber.replace(/\D/g, '')}`;

  return (
    <footer className="bg-[#173B63] text-white border-t border-[#244E7D]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-10">
          {/* Brand Summary */}
          <div className="lg:col-span-4 space-y-4">
            <Link to="/" className="inline-flex items-center gap-2.5">
              <AcademyLogo className="w-9 h-9" />
              <span className="font-display font-bold text-xl tracking-tight text-white">
                {siteSettings.academyName}
              </span>
            </Link>
            <p className="text-sm text-[#EAF5FF]/80 leading-relaxed max-w-sm">
              Practical technology, design, and digital career training focused on real client projects, mentorship, and measurable student outcomes.
            </p>
            <div className="flex items-center gap-3 pt-1">
              <a
                href={siteSettings.facebookUrl}
                target="_blank"
                rel="noreferrer"
                aria-label="PMS Academy on Facebook"
                className="w-10 h-10 rounded-xl bg-white/10 hover:bg-[#1677D2] flex items-center justify-center transition-colors"
              >
                <Facebook className="w-4 h-4" />
              </a>
              <a
                href={siteSettings.youtubeUrl}
                target="_blank"
                rel="noreferrer"
                aria-label="PMS Academy on YouTube"
                className="w-10 h-10 rounded-xl bg-white/10 hover:bg-[#1677D2] flex items-center justify-center transition-colors"
              >
                <Youtube className="w-4 h-4" />
              </a>
              <a
                href={siteSettings.linkedinUrl}
                target="_blank"
                rel="noreferrer"
                aria-label="PMS Academy on LinkedIn"
                className="w-10 h-10 rounded-xl bg-white/10 hover:bg-[#1677D2] flex items-center justify-center transition-colors"
              >
                <Linkedin className="w-4 h-4" />
              </a>
              <a
                href={siteSettings.instagramUrl}
                target="_blank"
                rel="noreferrer"
                aria-label="PMS Academy on Instagram"
                className="w-10 h-10 rounded-xl bg-white/10 hover:bg-[#1677D2] flex items-center justify-center transition-colors"
              >
                <Instagram className="w-4 h-4" />
              </a>
            </div>
          </div>

          {/* Quick Links */}
          <div className="lg:col-span-2 space-y-3">
            <h3 className="font-display font-semibold text-sm text-white">Quick Links</h3>
            <ul className="space-y-2.5 text-sm text-[#EAF5FF]/80">
              <li>
                <Link to="/" className="hover:text-white transition-colors">
                  Home
                </Link>
              </li>
              <li>
                <Link to="/success-stories" className="hover:text-white transition-colors">
                  Success Stories
                </Link>
              </li>
              <li>
                <Link to="/projects" className="hover:text-white transition-colors">
                  Student Projects
                </Link>
              </li>
              <li>
                <Link to="/reviews" className="hover:text-white transition-colors">
                  Student Reviews
                </Link>
              </li>
              <li>
                <Link to="/about" className="hover:text-white transition-colors">
                  About Us
                </Link>
              </li>
              <li>
                <Link to="/admission" className="hover:text-white transition-colors">
                  Online Admission
                </Link>
              </li>
              <li>
                <Link to="/admin" className="text-[#69B7F7] hover:text-white transition-colors">
                  Admin UI Preview
                </Link>
              </li>
            </ul>
          </div>

          {/* Courses Links */}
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

          {/* Contact Details */}
          <div className="lg:col-span-3 space-y-3">
            <h3 className="font-display font-semibold text-sm text-white">Contact & Admissions</h3>
            <ul className="space-y-3 text-sm text-[#EAF5FF]/85">
              <li className="flex items-start gap-2.5">
                <MapPin className="w-4 h-4 text-[#69B7F7] shrink-0 mt-0.5" />
                <span>{siteSettings.addressPlaceholder}</span>
              </li>
              <li className="flex items-center gap-2.5">
                <Mail className="w-4 h-4 text-[#69B7F7] shrink-0" />
                <a href={`mailto:${siteSettings.email}`} className="hover:text-white transition-colors">
                  {siteSettings.email}
                </a>
              </li>
              <li className="flex items-center gap-2.5">
                <Phone className="w-4 h-4 text-[#69B7F7] shrink-0" />
                <span>{siteSettings.phonePlaceholder}</span>
              </li>
              <li className="pt-1">
                <a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-[#1677D2] hover:bg-[#1E88E5] text-white text-xs font-semibold transition-colors"
                >
                  <MessageCircle className="w-4 h-4" />
                  Chat on WhatsApp
                </a>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-12 pt-6 border-t border-white/10 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#EAF5FF]/70">
          <p>© {new Date().getFullYear()} {siteSettings.academyName}. All rights reserved.</p>
          <p>Frontend educational platform demonstration · {siteSettings.tagline}</p>
        </div>
      </div>
    </footer>
  );
}
