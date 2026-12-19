import { Menu, ShieldCheck, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { useAcademy } from '../context/AcademyContext';
import { WebsiteControls } from '../types/academy';
import { AcademyLogo } from './AcademyVisuals';
import { PWAInstallButton } from './PWAInstallButton';
import { ThemeToggleSwitch } from './ThemeToggleSwitch';

function isRouteAllowedByControls(path: string, controls: WebsiteControls): boolean {
  if (path === '/courses') return controls.showCoursesSection;
  if (path === '/success-stories') return controls.showSuccessStoriesSection;
  if (path === '/projects') return controls.showStudentProjectsSection;
  if (path === '/reviews') return controls.showReviewsSection;
  if (path === '/contact') return controls.showContactSection;
  if (path === '/admission') return controls.showAdmissionForm;
  return true;
}

export function Navbar() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const { siteSettings, adminAuth } = useAcademy();
  const { controls } = siteSettings;

  const visibleNavItems = siteSettings.navLinks.filter(
    (item) => item.visible && isRouteAllowedByControls(item.path, controls)
  );
  const showApplyButton = siteSettings.showHeaderApplyButton && controls.showAdmissionForm;

  useEffect(() => {
    if (!mobileOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mobileOpen]);

  const adminTarget = adminAuth.authenticated ? '/admin' : '/admin/login';

  return (
    <header className="sticky top-0 z-40 h-16 bg-white dark:bg-[#0F1829] border-b border-[#DCEBFA] dark:border-[#243652] transition-colors">
      <div className="max-w-7xl mx-auto h-full px-3.5 sm:px-6 lg:px-8 flex items-center justify-between gap-2 sm:gap-3 xl:gap-6">
        {/* Zone 1: Brand wordmark (single-line) */}
        <Link
          to="/"
          className="flex items-center gap-2 sm:gap-2.5 min-w-0 bg-transparent active:bg-transparent focus:bg-transparent focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#1677D2] rounded-lg"
          onClick={() => setMobileOpen(false)}
        >
          <AcademyLogo className="w-8 h-8 shrink-0 bg-transparent" logoUrl={siteSettings.logoUrl} />
          <span className="font-display font-bold text-base sm:text-lg tracking-tight text-[#173B63] dark:text-slate-100 truncate max-w-[155px] sm:max-w-[220px] lg:max-w-none">
            {siteSettings.academyName}
          </span>
        </Link>

        {/* Zone 2: Clean typographic navigation links */}
        <nav
          aria-label="Primary navigation"
          className="hidden lg:flex items-center gap-3.5 xl:gap-5"
        >
          {visibleNavItems.map((item) =>
            item.path.startsWith('http://') || item.path.startsWith('https://') ? (
              <a
                key={item.id}
                href={item.path}
                target="_blank"
                rel="noopener noreferrer"
                className="relative py-1 text-[13px] xl:text-sm font-medium transition-colors whitespace-nowrap shrink-0 text-[#173B63]/80 dark:text-slate-300 hover:text-[#1677D2] dark:hover:text-[#69B7F7]"
              >
                {item.label}
              </a>
            ) : (
              <NavLink
                key={item.id}
                to={item.path}
                end={item.path === '/'}
                className={({ isActive }) =>
                  `relative py-1 text-[13px] xl:text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
                    isActive
                      ? 'text-[#1677D2] dark:text-[#69B7F7] font-semibold after:absolute after:left-0 after:right-0 after:-bottom-0.5 after:h-0.5 after:bg-[#1677D2] dark:after:bg-[#69B7F7] after:rounded-full'
                      : 'text-[#173B63]/80 dark:text-slate-300 hover:text-[#1677D2] dark:hover:text-[#69B7F7]'
                  }`
                }
              >
                {item.label}
              </NavLink>
            )
          )}
        </nav>

        {/* Zone 3: Theme Toggle + Super Admin Access + Primary Action + Mobile Menu */}
        <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
          <ThemeToggleSwitch compact />
          <PWAInstallButton variant="header" />

          <Link
            to={adminTarget}
            className={`hidden md:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
              adminAuth.authenticated
                ? 'bg-[#EAF5FF] dark:bg-[#182B47] border-[#CFE3F8] dark:border-[#2B4163] text-[#1677D2] dark:text-[#69B7F7] hover:bg-[#DCEBFA] dark:hover:bg-[#1E3557]'
                : 'bg-[#F5F9FD] dark:bg-[#17263D] border-[#DCEBFA] dark:border-[#2B4163] text-[#173B63] dark:text-slate-200 hover:bg-[#EAF5FF] dark:hover:bg-[#1E314E]'
            }`}
          >
            <ShieldCheck className="w-3.5 h-3.5 text-[#1677D2] dark:text-[#69B7F7] shrink-0" />
            <span>Super Admin</span>
          </Link>

          {showApplyButton && (
            <Link
              to="/admission"
              className="hidden sm:inline-flex items-center justify-center px-3.5 py-2 rounded-xl bg-[#1677D2] text-white text-xs sm:text-sm font-semibold hover:bg-[#1362B0] transition-colors shadow-sm whitespace-nowrap shrink-0"
            >
              Apply Now
            </Link>
          )}

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="lg:hidden inline-flex items-center justify-center w-9 h-9 sm:w-10 sm:h-10 rounded-xl border border-[#DCEBFA] dark:border-[#243652] bg-white dark:bg-[#17263D] text-[#173B63] dark:text-slate-100 hover:bg-[#EAF5FF] dark:hover:bg-[#1E314E] transition-colors"
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileOpen}
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
            className="lg:hidden absolute inset-x-0 top-16 max-h-[calc(100vh-4rem)] overflow-y-auto bg-white dark:bg-[#0F1829] border-b border-[#DCEBFA] dark:border-[#243652] shadow-lg"
          >
            <nav
              aria-label="Mobile navigation"
              className="max-w-7xl mx-auto px-4 py-4 flex flex-col gap-1"
            >
              {visibleNavItems.map((item) =>
                item.path.startsWith('http://') || item.path.startsWith('https://') ? (
                  <a
                    key={item.id}
                    href={item.path}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => setMobileOpen(false)}
                    className="px-3 py-3 rounded-xl text-base font-medium text-[#173B63] dark:text-slate-200 hover:bg-[#F5F9FD] dark:hover:bg-[#162338] transition-colors"
                  >
                    {item.label}
                  </a>
                ) : (
                  <NavLink
                    key={item.id}
                    to={item.path}
                    end={item.path === '/'}
                    onClick={() => setMobileOpen(false)}
                    className={({ isActive }) =>
                      `px-3 py-3 rounded-xl text-base font-medium transition-colors ${
                        isActive
                          ? 'bg-[#EAF5FF] dark:bg-[#182B47] text-[#1677D2] dark:text-[#69B7F7] font-semibold'
                          : 'text-[#173B63] dark:text-slate-200 hover:bg-[#F5F9FD] dark:hover:bg-[#162338]'
                      }`
                    }
                  >
                    {item.label}
                  </NavLink>
                )
              )}

              <div className="pt-3 mt-2 border-t border-[#EAF5FF] dark:border-[#243652] flex flex-col gap-2.5">
                <PWAInstallButton variant="mobile" onAction={() => setMobileOpen(false)} />
                <Link
                  to={adminTarget}
                  onClick={() => setMobileOpen(false)}
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-[#F5F9FD] dark:bg-[#17263D] border border-[#DCEBFA] dark:border-[#2B4163] text-[#173B63] dark:text-slate-100 text-sm font-semibold hover:bg-[#EAF5FF] dark:hover:bg-[#1E314E] transition-colors"
                >
                  <ShieldCheck className="w-4 h-4 text-[#1677D2] dark:text-[#69B7F7]" />
                  {adminAuth.authenticated ? 'Super Admin Dashboard' : 'Super Admin Login'}
                </Link>

                {showApplyButton && (
                  <Link
                    to="/admission"
                    onClick={() => setMobileOpen(false)}
                    className="w-full inline-flex items-center justify-center px-4 py-3 rounded-xl bg-[#1677D2] text-white text-base font-semibold hover:bg-[#1362B0] transition-colors"
                  >
                    Apply Now
                  </Link>
                )}
              </div>
            </nav>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
