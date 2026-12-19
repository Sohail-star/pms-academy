import { Download, Share, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { InstallPlatform, usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  variant?: 'header' | 'mobile' | 'footer';
  onAction?: () => void;
}

function getInstallGuideCopy(platform: InstallPlatform): {
  title: string;
  subtitle: string;
  steps: string[];
} {
  switch (platform) {
    case 'ios-safari':
      return {
        title: 'Install on iPhone / iPad',
        subtitle: 'Add PMS Academy to your Home Screen',
        steps: [
          'Tap the Share button in Safari’s toolbar.',
          'Scroll down and choose Add to Home Screen.',
          'Tap Add in the top-right corner to launch it like an app.',
        ],
      };
    case 'macos-safari':
      return {
        title: 'Install on Mac (Safari)',
        subtitle: 'Add PMS Academy to your Dock',
        steps: [
          'Click File in Safari’s top menu bar.',
          'Choose Add to Dock…',
          'Confirm the name PMS Academy and click Add.',
        ],
      };
    case 'android-browser':
      return {
        title: 'Install on Android',
        subtitle: 'Keep PMS Academy one tap away',
        steps: [
          'Tap the browser menu button (three dots) in the top corner.',
          'Select Install app or Add to Home screen.',
          'Tap Install to confirm.',
        ],
      };
    case 'desktop-chromium':
      return {
        title: 'Install PMS Academy',
        subtitle: 'Chrome, Edge, and Brave supported',
        steps: [
          'Look for the install icon on the right side of the address bar.',
          'Or open the browser menu (three dots) and choose Cast, save, and share → Install PMS Academy (or Apps → Install).',
          'Confirm Install to open it in its own standalone window.',
        ],
      };
    case 'firefox':
    default:
      return {
        title: 'Install PMS Academy',
        subtitle: 'Quick access from your browser or device',
        steps: [
          'On mobile Firefox, tap the menu button and select Install or Add to Home screen.',
          'On desktop, bookmark this page or open PMS Academy in Chrome, Edge, or Safari for full standalone app installation.',
          'All public courses, projects, and offline fallback work seamlessly across modern browsers.',
        ],
      };
  }
}

export function PWAInstallButton({
  variant = 'header',
  onAction,
}: PWAInstallButtonProps) {
  const { isInstallable, isInstalled, isIOS, platform, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  useEffect(() => {
    if (!showGuide) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setShowGuide(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [showGuide]);

  // Never display install UI once already running in standalone app mode
  if (isInstalled) {
    return null;
  }

  const handleClick = async () => {
    if (isInstallable) {
      await install();
      onAction?.();
      return;
    }
    setShowGuide(true);
  };

  const buttonClasses =
    variant === 'mobile'
      ? 'w-full inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl border border-[#CFE3F8] dark:border-[#2B4163] bg-[#EAF5FF] dark:bg-[#182B47] text-[#1677D2] dark:text-[#69B7F7] text-sm font-semibold hover:bg-[#DCEBFA] dark:hover:bg-[#1E3557] transition-colors'
      : variant === 'footer'
      ? 'inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-white/10 hover:bg-[#1677D2] border border-white/20 text-white text-xs font-semibold transition-colors'
      : 'hidden xl:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-[#CFE3F8] dark:border-[#2B4163] bg-[#EAF5FF] dark:bg-[#182B47] text-[#1677D2] dark:text-[#69B7F7] text-xs font-semibold hover:bg-[#DCEBFA] dark:hover:bg-[#1E3557] transition-colors whitespace-nowrap shrink-0';

  const label =
    variant === 'header'
      ? 'Install App'
      : isIOS && !isInstallable
      ? 'Install App on iOS'
      : 'Install PMS Academy App';

  const guide = getInstallGuideCopy(platform);

  return (
    <>
      <button type="button" onClick={handleClick} className={buttonClasses}>
        {isIOS && !isInstallable ? (
          <Share className="w-3.5 h-3.5 shrink-0" />
        ) : (
          <Download className="w-3.5 h-3.5 shrink-0" />
        )}
        <span>{label}</span>
      </button>

      {showGuide && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0B1320]/60 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-labelledby="pwa-install-title"
          onClick={() => setShowGuide(false)}
        >
          <div
            className="w-full max-w-sm rounded-2xl bg-white dark:bg-[#111C2E] border border-[#DCEBFA] dark:border-[#243652] p-6 shadow-2xl text-left"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <img
                  src="/pwa-192x192.png"
                  alt="PMS Academy icon"
                  width={44}
                  height={44}
                  className="w-11 h-11 rounded-xl shrink-0"
                />
                <div>
                  <h3
                    id="pwa-install-title"
                    className="font-display font-bold text-base text-[#173B63] dark:text-white"
                  >
                    {guide.title}
                  </h3>
                  <p className="text-xs text-[#173B63]/70 dark:text-slate-400">
                    {guide.subtitle}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                aria-label="Close installation guide"
                className="p-1.5 rounded-lg text-[#173B63]/70 dark:text-slate-300 hover:bg-[#EAF5FF] dark:hover:bg-[#1E314E] transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <ol className="mt-5 space-y-3 text-sm text-[#173B63]/85 dark:text-slate-200">
              {guide.steps.map((step, index) => (
                <li key={index} className="flex items-start gap-2.5">
                  <span className="w-5 h-5 rounded-full bg-[#EAF5FF] dark:bg-[#182B47] text-[#1677D2] dark:text-[#69B7F7] text-xs font-bold flex items-center justify-center shrink-0 mt-0.5 tabular-nums">
                    {index + 1}
                  </span>
                  <span>{step}</span>
                </li>
              ))}
            </ol>

            <button
              type="button"
              onClick={() => setShowGuide(false)}
              className="mt-6 w-full rounded-xl bg-[#1677D2] hover:bg-[#1362B0] py-2.5 text-sm font-semibold text-white transition-colors"
            >
              Got it
            </button>
          </div>
        </div>
      )}
    </>
  );
}
