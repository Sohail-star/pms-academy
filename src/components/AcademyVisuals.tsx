import React, { useEffect, useState } from 'react';
import { Course, StudentProject, SuccessStory } from '../types/academy';

export function TikTokIcon({ className = 'w-4 h-4' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      className={className}
      aria-hidden="true"
    >
      <path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-2.88 2.5 2.89 2.89 0 0 1-2.89-2.89 2.89 2.89 0 0 1 2.89-2.89c.28 0 .54.04.79.1V9.01a6.27 6.27 0 0 0-.79-.05 6.34 6.34 0 0 0-6.34 6.34 6.34 6.34 0 0 0 6.34 6.34 6.34 6.34 0 0 0 6.34-6.34V8.69a8.18 8.18 0 0 0 4.79 1.53V6.78a4.85 4.85 0 0 1-1.03-.09Z" />
    </svg>
  );
}

export function AcademyLogo({
  className = 'w-9 h-9',
  logoUrl,
}: {
  className?: string;
  logoUrl?: string;
}) {
  const [imgError, setImgError] = useState(false);

  useEffect(() => {
    setImgError(false);
  }, [logoUrl]);

  if (logoUrl && !imgError) {
    return (
      <img
        src={logoUrl}
        alt="Academy logo"
        referrerPolicy="no-referrer"
        onError={() => setImgError(true)}
        className={`${className} bg-transparent rounded-lg object-contain shrink-0`}
      />
    );
  }

  return (
    <svg
      viewBox="0 0 48 48"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`${className} bg-transparent shrink-0`}
      aria-hidden="true"
    >
      <path
        d="M24 9L8 16.5L24 24L40 16.5L24 9Z"
        fill="#1677D2"
      />
      <path
        d="M14 20.5V27.5C14 27.5 18.5 31 24 31C29.5 31 34 27.5 34 27.5V20.5L24 25.2L14 20.5Z"
        fill="#1677D2"
      />
      <path
        d="M38 17.5V26.5"
        stroke="#1677D2"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
      <circle cx="38" cy="27.5" r="2" fill="#69B7F7" />
      <path
        d="M7 33.5C13.5 30.5 19.5 31.5 24 35.5C28.5 31.5 34.5 30.5 41 33.5V39.5C34.5 36.8 28.5 37.8 24 41.5C19.5 37.8 13.5 36.8 7 39.5V33.5Z"
        fill="#EAF5FF"
        stroke="#1677D2"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <path d="M24 35.5V41.5" stroke="#1677D2" strokeWidth="2" />
    </svg>
  );
}

export function StudentAvatar({
  initials,
  tone = 'blue',
  size = 'md',
  photoUrl,
  name,
}: {
  initials: string;
  tone?: SuccessStory['avatarTone'];
  size?: 'sm' | 'md' | 'lg';
  photoUrl?: string;
  name?: string;
}) {
  const [imgError, setImgError] = useState(false);

  useEffect(() => {
    setImgError(false);
  }, [photoUrl]);
  const palette: Record<SuccessStory['avatarTone'], string> = {
    blue: 'bg-[#1677D2] text-white',
    navy: 'bg-[#173B63] dark:bg-[#1D4E89] text-white',
    sky: 'bg-[#EAF5FF] dark:bg-[#172C49] text-[#173B63] dark:text-[#69B7F7] border border-[#69B7F7]/50 dark:border-[#2B4163]',
    teal: 'bg-[#0F4C81] text-white',
    indigo: 'bg-[#2563EB] text-white',
  };

  const sizeClass =
    size === 'lg'
      ? 'w-16 h-16 text-lg'
      : size === 'sm'
      ? 'w-10 h-10 text-xs'
      : 'w-12 h-12 text-sm';

  if (photoUrl && !imgError) {
    return (
      <img
        src={photoUrl}
        alt={name ? `${name} profile photo` : 'Student photo'}
        referrerPolicy="no-referrer"
        onError={() => setImgError(true)}
        className={`${sizeClass} rounded-2xl object-cover shrink-0 border border-[#CFE3F8] dark:border-[#2B4163]`}
      />
    );
  }

  return (
    <div
      className={`${sizeClass} ${palette[tone]} rounded-2xl font-display font-bold flex items-center justify-center shrink-0 select-none tracking-tight`}
      aria-hidden="true"
    >
      {initials}
    </div>
  );
}

export function CourseThumbnailVisual({
  theme,
  title,
  imageUrl,
}: {
  theme: Course['visualTheme'];
  title: string;
  imageUrl?: string;
}) {
  const [imgError, setImgError] = useState(false);

  useEffect(() => {
    setImgError(false);
  }, [imageUrl]);

  if (imageUrl && !imgError) {
    return (
      <div className="relative w-full aspect-[16/10] bg-[#EAF5FF] dark:bg-[#0E1A2E] border-b border-[#DCEBFA] dark:border-[#243652] overflow-hidden">
        <img
          src={imageUrl}
          alt={title}
          referrerPolicy="no-referrer"
          onError={() => setImgError(true)}
          className="w-full h-full object-cover"
        />
      </div>
    );
  }

  return (
    <div
      className="relative w-full aspect-[16/10] bg-gradient-to-br from-[#EAF5FF] via-[#F5F9FD] to-white dark:from-[#0E1A2E] dark:via-[#111E33] dark:to-[#13223A] border-b border-[#DCEBFA] dark:border-[#243652] overflow-hidden flex items-center justify-center p-5"
      role="img"
      aria-label={`${title} course visual`}
    >
      <div
        className="absolute -right-8 -top-8 w-36 h-36 rounded-full bg-[#69B7F7]/15"
        aria-hidden="true"
      />
      <div
        className="absolute -left-6 -bottom-10 w-28 h-28 rounded-full bg-[#1677D2]/10"
        aria-hidden="true"
      />

      {theme === 'fullstack' && (
        <div className="relative w-full max-w-[270px] bg-white rounded-xl border border-[#CFE3F8] shadow-sm overflow-hidden">
          <div className="flex items-center justify-between px-3 py-2 bg-[#173B63] text-white">
            <div className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-[#69B7F7]" />
              <span className="w-2 h-2 rounded-full bg-white/40" />
              <span className="w-2 h-2 rounded-full bg-white/25" />
            </div>
            <span className="text-[10px] font-mono text-[#EAF5FF]">app.tsx</span>
          </div>
          <div className="grid grid-cols-12 gap-2 p-3">
            <div className="col-span-7 space-y-1.5 font-mono text-[9px] text-[#173B63]">
              <div className="h-2 w-16 rounded bg-[#1677D2]/20" />
              <div className="h-2 w-24 rounded bg-[#173B63]/15" />
              <div className="h-2 w-20 rounded bg-[#69B7F7]/40" />
              <div className="h-2 w-14 rounded bg-[#173B63]/15" />
            </div>
            <div className="col-span-5 rounded-lg bg-[#EAF5FF] border border-[#CFE3F8] p-2 flex flex-col justify-between">
              <div className="h-2.5 w-10 rounded bg-[#1677D2]" />
              <div className="h-7 rounded bg-white border border-[#DCEBFA]" />
            </div>
          </div>
        </div>
      )}

      {theme === 'frontend' && (
        <div className="relative w-full max-w-[270px] bg-white rounded-xl border border-[#CFE3F8] shadow-sm p-3 space-y-2.5">
          <div className="flex items-center justify-between">
            <div className="h-2.5 w-20 rounded bg-[#173B63]" />
            <div className="h-5 w-14 rounded-md bg-[#1677D2]" />
          </div>
          <div className="grid grid-cols-3 gap-2">
            <div className="h-14 rounded-lg bg-[#EAF5FF] border border-[#CFE3F8] p-2">
              <div className="w-4 h-4 rounded bg-[#1677D2]/25 mb-1.5" />
              <div className="h-1.5 w-full rounded bg-[#173B63]/20" />
            </div>
            <div className="h-14 rounded-lg bg-[#F5F9FD] border border-[#DCEBFA] p-2">
              <div className="w-4 h-4 rounded bg-[#69B7F7]/40 mb-1.5" />
              <div className="h-1.5 w-full rounded bg-[#173B63]/20" />
            </div>
            <div className="h-14 rounded-lg bg-[#EAF5FF] border border-[#CFE3F8] p-2">
              <div className="w-4 h-4 rounded bg-[#173B63]/25 mb-1.5" />
              <div className="h-1.5 w-full rounded bg-[#173B63]/20" />
            </div>
          </div>
        </div>
      )}

      {theme === 'design' && (
        <div className="relative w-full max-w-[270px] bg-white rounded-xl border border-[#CFE3F8] shadow-sm p-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-24 rounded-lg bg-[#F5F9FD] border border-[#DCEBFA] flex flex-col items-center justify-center gap-2">
              <div className="w-4 h-4 rounded bg-[#1677D2]" />
              <div className="w-4 h-4 rounded-full border-2 border-[#173B63]" />
              <div className="w-4 h-4 rounded bg-[#69B7F7]" />
            </div>
            <div className="flex-1 space-y-2">
              <div className="h-12 rounded-lg bg-gradient-to-r from-[#1677D2] to-[#69B7F7] p-2.5 flex items-end">
                <div className="h-2 w-20 rounded bg-white/90" />
              </div>
              <div className="flex gap-2">
                <div className="h-8 flex-1 rounded-md bg-[#EAF5FF] border border-[#CFE3F8]" />
                <div className="h-8 flex-1 rounded-md bg-[#F5F9FD] border border-[#DCEBFA]" />
              </div>
            </div>
          </div>
        </div>
      )}

      {theme === 'ecommerce' && (
        <div className="relative w-full max-w-[270px] bg-white rounded-xl border border-[#CFE3F8] shadow-sm p-3 space-y-2.5">
          <div className="flex items-center justify-between border-b border-[#EAF5FF] pb-2">
            <div className="h-2 w-16 rounded bg-[#173B63]" />
            <div className="h-4 w-8 rounded bg-[#EAF5FF] border border-[#69B7F7]" />
          </div>
          <div className="grid grid-cols-2 gap-2.5">
            <div className="rounded-lg bg-[#F5F9FD] border border-[#DCEBFA] p-2 space-y-1.5">
              <div className="h-10 rounded bg-[#EAF5FF]" />
              <div className="h-2 w-14 rounded bg-[#173B63]/30" />
              <div className="h-3 w-10 rounded bg-[#1677D2]" />
            </div>
            <div className="rounded-lg bg-[#F5F9FD] border border-[#DCEBFA] p-2 space-y-1.5">
              <div className="h-10 rounded bg-[#69B7F7]/25" />
              <div className="h-2 w-14 rounded bg-[#173B63]/30" />
              <div className="h-3 w-10 rounded bg-[#173B63]" />
            </div>
          </div>
        </div>
      )}

      {theme === 'marketing' && (
        <div className="relative w-full max-w-[270px] bg-white rounded-xl border border-[#CFE3F8] shadow-sm p-3 space-y-2.5">
          <div className="flex items-center justify-between">
            <div className="h-2.5 w-24 rounded bg-[#173B63]" />
            <span className="text-[10px] font-mono font-semibold text-[#1677D2] tabular-nums">+148%</span>
          </div>
          <div className="h-16 flex items-end gap-2 pt-2 px-1">
            <div className="flex-1 h-6 rounded-t bg-[#EAF5FF]" />
            <div className="flex-1 h-9 rounded-t bg-[#69B7F7]/60" />
            <div className="flex-1 h-8 rounded-t bg-[#69B7F7]" />
            <div className="flex-1 h-12 rounded-t bg-[#1677D2]/80" />
            <div className="flex-1 h-14 rounded-t bg-[#1677D2]" />
          </div>
        </div>
      )}

      {theme === 'freelancing' && (
        <div className="relative w-full max-w-[270px] bg-white rounded-xl border border-[#CFE3F8] shadow-sm p-3 space-y-2.5">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-full bg-[#1677D2] flex items-center justify-center text-white text-[10px] font-bold">
              PM
            </div>
            <div className="space-y-1 flex-1">
              <div className="h-2.5 w-24 rounded bg-[#173B63]" />
              <div className="h-2 w-16 rounded bg-[#69B7F7]" />
            </div>
          </div>
          <div className="rounded-lg bg-[#F5F9FD] border border-[#DCEBFA] p-2.5 space-y-1.5">
            <div className="h-2 w-full rounded bg-[#173B63]/20" />
            <div className="h-2 w-4/5 rounded bg-[#173B63]/15" />
            <div className="flex justify-end pt-1">
              <div className="h-4 w-16 rounded bg-[#1677D2]" />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export function ProjectPreviewVisual({
  scheme,
  title,
  screenshotUrl,
  compact = false,
}: {
  scheme: StudentProject['visualScheme'];
  title: string;
  screenshotUrl?: string;
  compact?: boolean;
}) {
  const [imgError, setImgError] = useState(false);

  useEffect(() => {
    setImgError(false);
  }, [screenshotUrl]);

  return (
    <div
      className={`w-full ${
        compact ? 'aspect-[16/10]' : 'aspect-[16/9]'
      } bg-[#EAF5FF] dark:bg-[#0E1A2E] border-b border-[#DCEBFA] dark:border-[#243652] p-4 flex flex-col justify-center overflow-hidden`}
      role="img"
      aria-label={`${title} website interface preview`}
    >
      <div className="w-full h-full bg-white dark:bg-[#111C2E] rounded-xl border border-[#CFE3F8] dark:border-[#243652] shadow-sm overflow-hidden flex flex-col">
        <div className="flex items-center justify-between px-3 py-2 bg-[#F5F9FD] dark:bg-[#0E1829] border-b border-[#DCEBFA] dark:border-[#243652] shrink-0">
          <div className="flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-[#69B7F7]" />
            <span className="w-2 h-2 rounded-full bg-[#CFE3F8] dark:bg-[#2B4163]" />
            <span className="w-2 h-2 rounded-full bg-[#CFE3F8] dark:bg-[#2B4163]" />
          </div>
          <div className="px-3 py-0.5 rounded bg-white dark:bg-[#17263D] border border-[#DCEBFA] dark:border-[#2B4163] text-[10px] font-mono text-[#173B63]/70 dark:text-slate-300 truncate max-w-[180px]">
            {title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.demo
          </div>
          <div className="w-6" />
        </div>

        {screenshotUrl && !imgError ? (
          <div className="flex-1 overflow-hidden bg-white dark:bg-[#0B1320]">
            <img
              src={screenshotUrl}
              alt={`${title} screenshot`}
              referrerPolicy="no-referrer"
              onError={() => setImgError(true)}
              className="w-full h-full object-cover object-top"
            />
          </div>
        ) : (
        <div className="flex-1 p-3.5 flex flex-col justify-between bg-white">
          {scheme === 'clinic' && (
            <>
              <div className="flex items-center justify-between">
                <div className="h-2.5 w-20 rounded bg-[#173B63]" />
                <div className="h-5 w-16 rounded bg-[#1677D2]" />
              </div>
              <div className="grid grid-cols-12 gap-2.5 my-2 flex-1">
                <div className="col-span-7 rounded-lg bg-[#EAF5FF] p-2.5 flex flex-col justify-center gap-1.5">
                  <div className="h-2.5 w-24 rounded bg-[#173B63]" />
                  <div className="h-2 w-28 rounded bg-[#173B63]/25" />
                  <div className="h-4 w-16 rounded bg-[#1677D2] mt-1" />
                </div>
                <div className="col-span-5 rounded-lg bg-[#F5F9FD] border border-[#DCEBFA] p-2 flex flex-col justify-center gap-1.5">
                  <div className="h-2 w-12 rounded bg-[#69B7F7]" />
                  <div className="h-2 w-full rounded bg-[#173B63]/15" />
                  <div className="h-2 w-4/5 rounded bg-[#173B63]/15" />
                </div>
              </div>
            </>
          )}

          {scheme === 'storefront' && (
            <>
              <div className="flex items-center justify-between">
                <div className="h-2.5 w-16 rounded bg-[#173B63]" />
                <div className="flex gap-1.5">
                  <div className="h-2 w-8 rounded bg-[#DCEBFA]" />
                  <div className="h-2 w-8 rounded bg-[#DCEBFA]" />
                </div>
              </div>
              <div className="h-10 rounded-lg bg-gradient-to-r from-[#173B63] to-[#1677D2] my-2 p-2 flex items-center justify-between">
                <div className="h-2 w-24 rounded bg-white/85" />
                <div className="h-4 w-12 rounded bg-white/25" />
              </div>
              <div className="grid grid-cols-3 gap-2">
                <div className="h-10 rounded bg-[#F5F9FD] border border-[#DCEBFA]" />
                <div className="h-10 rounded bg-[#EAF5FF] border border-[#CFE3F8]" />
                <div className="h-10 rounded bg-[#F5F9FD] border border-[#DCEBFA]" />
              </div>
            </>
          )}

          {scheme === 'agency' && (
            <>
              <div className="flex items-center justify-between">
                <div className="h-2.5 w-24 rounded bg-[#173B63]" />
                <div className="h-2 w-12 rounded bg-[#1677D2]" />
              </div>
              <div className="grid grid-cols-2 gap-2.5 my-2 flex-1">
                <div className="rounded-lg bg-[#173B63] p-2.5 flex flex-col justify-end">
                  <div className="h-2 w-16 rounded bg-white/90" />
                  <div className="h-1.5 w-10 rounded bg-[#69B7F7] mt-1" />
                </div>
                <div className="space-y-2 flex flex-col justify-between">
                  <div className="flex-1 rounded-lg bg-[#EAF5FF]" />
                  <div className="flex-1 rounded-lg bg-[#F5F9FD] border border-[#DCEBFA]" />
                </div>
              </div>
            </>
          )}

          {scheme === 'portfolio' && (
            <>
              <div className="flex items-center gap-2.5">
                <div className="w-7 h-7 rounded-lg bg-[#1677D2]" />
                <div className="space-y-1">
                  <div className="h-2 w-20 rounded bg-[#173B63]" />
                  <div className="h-1.5 w-14 rounded bg-[#69B7F7]" />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2 my-2 flex-1">
                <div className="rounded-lg bg-[#F5F9FD] border border-[#DCEBFA] p-2 space-y-1.5">
                  <div className="h-6 rounded bg-[#EAF5FF]" />
                  <div className="h-1.5 w-14 rounded bg-[#173B63]/30" />
                </div>
                <div className="rounded-lg bg-[#F5F9FD] border border-[#DCEBFA] p-2 space-y-1.5">
                  <div className="h-6 rounded bg-[#69B7F7]/30" />
                  <div className="h-1.5 w-14 rounded bg-[#173B63]/30" />
                </div>
              </div>
            </>
          )}

          {(scheme === 'lms' || scheme === 'saas') && (
            <>
              <div className="grid grid-cols-12 gap-2 flex-1">
                <div className="col-span-3 rounded-lg bg-[#173B63] p-2 space-y-1.5">
                  <div className="h-2 w-full rounded bg-white/80" />
                  <div className="h-1.5 w-4/5 rounded bg-white/30" />
                  <div className="h-1.5 w-4/5 rounded bg-white/30" />
                  <div className="h-1.5 w-4/5 rounded bg-white/30" />
                </div>
                <div className="col-span-9 space-y-2">
                  <div className="grid grid-cols-3 gap-1.5">
                    <div className="h-8 rounded bg-[#EAF5FF] border border-[#CFE3F8]" />
                    <div className="h-8 rounded bg-[#F5F9FD] border border-[#DCEBFA]" />
                    <div className="h-8 rounded bg-[#EAF5FF] border border-[#CFE3F8]" />
                  </div>
                  <div className="h-12 rounded-lg bg-[#F5F9FD] border border-[#DCEBFA] p-2 space-y-1.5">
                    <div className="h-2 w-2/3 rounded bg-[#1677D2]/30" />
                    <div className="h-2 w-1/2 rounded bg-[#173B63]/15" />
                  </div>
                </div>
              </div>
            </>
          )}
        </div>
        )}
      </div>
    </div>
  );
}

export function HeroDeviceShowcase({
  onExploreCourses,
  onApplyNow,
  heroImageUrl,
  heroTitle = 'Learn Today, Lead Tomorrow',
  academyName = 'PMS Academy',
  logoUrl,
}: {
  onExploreCourses?: () => void;
  onApplyNow?: () => void;
  heroImageUrl?: string;
  heroTitle?: string;
  academyName?: string;
  logoUrl?: string;
}) {
  const [imgError, setImgError] = useState(false);

  useEffect(() => {
    setImgError(false);
  }, [heroImageUrl]);

  return (
    <div className="relative w-full">
      {/* Main Academy Visual Frame */}
      <div className="relative rounded-3xl bg-gradient-to-br from-white via-[#F5F9FD] to-[#EAF5FF] dark:from-[#132035] dark:via-[#111C2E] dark:to-[#0E1829] border border-[#CFE3F8] dark:border-[#243652] p-5 sm:p-7 shadow-[0_20px_50px_-15px_rgba(23,59,99,0.12)] dark:shadow-[0_20px_50px_-15px_rgba(0,0,0,0.45)]">
        {/* Top visual header inside showcase */}
        <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
          <div className="flex items-center gap-2.5 min-w-0">
            <AcademyLogo className="w-7 h-7" logoUrl={logoUrl} />
            <span className="font-display font-bold text-sm text-[#173B63] dark:text-white truncate">
              {academyName} Portal Preview
            </span>
          </div>
          <span className="text-xs font-medium text-[#1677D2] dark:text-[#69B7F7] whitespace-nowrap">Interactive Curriculum</span>
        </div>

        {/* Laptop Mockup */}
        <div className="relative">
          <div className="rounded-t-2xl bg-[#173B63] dark:bg-[#0A111D] p-2.5 sm:p-3 border border-[#173B63] dark:border-[#243652]">
            <div className="rounded-xl bg-white dark:bg-[#111C2E] overflow-hidden border border-[#244E7D]/30 dark:border-[#243652]">
              {/* Mini browser bar */}
              <div className="flex items-center justify-between gap-2 px-3 sm:px-3.5 py-2 bg-[#F5F9FD] dark:bg-[#0E1829] border-b border-[#DCEBFA] dark:border-[#243652]">
                <div className="flex items-center gap-1.5 shrink-0">
                  <span className="w-2 h-2 rounded-full bg-[#69B7F7]" />
                  <span className="w-2 h-2 rounded-full bg-[#CFE3F8] dark:bg-[#2B4163]" />
                  <span className="w-2 h-2 rounded-full bg-[#CFE3F8] dark:bg-[#2B4163]" />
                </div>
                <span className="text-[11px] font-mono text-[#173B63]/70 dark:text-slate-300 truncate min-w-0">
                  pmsacademy.edu / student-workspace
                </span>
                <span className="text-[10px] font-semibold text-[#1677D2] dark:text-[#69B7F7] shrink-0 tabular-nums">2026</span>
              </div>

              {/* Laptop screen content */}
              {heroImageUrl && !imgError ? (
                <div className="aspect-[16/9] bg-[#EAF5FF] dark:bg-[#0E1829] overflow-hidden">
                  <img
                    src={heroImageUrl}
                    alt={`${academyName} hero showcase`}
                    referrerPolicy="no-referrer"
                    onError={() => setImgError(true)}
                    className="w-full h-full object-cover"
                  />
                </div>
              ) : (
                <div className="p-4 sm:p-5 grid grid-cols-12 gap-4 items-center bg-gradient-to-br from-[#FFFFFF] to-[#EAF5FF]/60 dark:from-[#111C2E] dark:to-[#15243B]">
                  <div className="col-span-12 sm:col-span-7 space-y-3">
                    <p className="text-[11px] font-semibold text-[#1677D2] dark:text-[#69B7F7]">
                      Career-Ready Tracks
                    </p>
                    <h3 className="font-display font-bold text-base sm:text-lg text-[#173B63] dark:text-white leading-snug">
                      {heroTitle}
                    </h3>
                    <p className="text-xs text-[#173B63]/75 dark:text-slate-300 leading-relaxed">
                      Guided coding labs, live design critiques, and real portfolio projects mentored by industry practitioners.
                    </p>
                    {(onExploreCourses || onApplyNow) && (
                      <div className="flex flex-wrap gap-2 pt-1">
                        {onExploreCourses && (
                          <button
                            type="button"
                            onClick={onExploreCourses}
                            className="px-3 py-1.5 rounded-lg bg-[#1677D2] text-white text-xs font-semibold hover:bg-[#1362B0] transition-colors whitespace-nowrap"
                          >
                            Explore Courses
                          </button>
                        )}
                        {onApplyNow && (
                          <button
                            type="button"
                            onClick={onApplyNow}
                            className="px-3 py-1.5 rounded-lg bg-[#EAF5FF] dark:bg-[#172C49] text-[#173B63] dark:text-slate-100 text-xs font-semibold hover:bg-[#DCEBFA] dark:hover:bg-[#1D3557] transition-colors whitespace-nowrap"
                          >
                            Apply Online
                          </button>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Illustrated Students + Graduation Cap Stack */}
                  <div className="col-span-12 sm:col-span-5 flex justify-center">
                    <div className="w-full max-w-[180px] rounded-2xl bg-[#EAF5FF] dark:bg-[#17263D] border border-[#CFE3F8] dark:border-[#2B4163] p-3.5 flex flex-col items-center">
                      <svg
                        viewBox="0 0 160 120"
                        className="w-full h-auto"
                        fill="none"
                        xmlns="http://www.w3.org/2000/svg"
                        aria-label="Students and academic achievement illustration"
                      >
                        {/* Campus architectural silhouette */}
                        <rect x="18" y="34" width="124" height="66" rx="8" fill="#FFFFFF" stroke="#CFE3F8" strokeWidth="1.5" />
                        <path d="M52 34L80 18L108 34" fill="#EAF5FF" stroke="#1677D2" strokeWidth="1.8" strokeLinejoin="round" />
                        {/* Book stack */}
                        <rect x="36" y="78" width="44" height="9" rx="3" fill="#1677D2" />
                        <rect x="32" y="68" width="50" height="9" rx="3" fill="#69B7F7" />
                        <rect x="38" y="58" width="40" height="9" rx="3" fill="#173B63" />
                        {/* Graduation cap */}
                        <path d="M58 43L38 51L58 59L78 51L58 43Z" fill="#173B63" />
                        <path d="M46 54V60C46 60 51 63 58 63C65 63 70 60 70 60V54" fill="#1677D2" />
                        {/* Student silhouettes */}
                        <circle cx="108" cy="54" r="11" fill="#173B63" />
                        <path d="M90 88C90 77 98 70 108 70C118 70 126 77 126 88" fill="#1677D2" />
                        <circle cx="127" cy="61" r="8" fill="#69B7F7" />
                        <path d="M114 88C114 80 120 75 127 75C134 75 140 80 140 88" fill="#173B63" />
                      </svg>
                      <div className="mt-2 w-full flex items-center justify-between text-[10px] font-medium text-[#173B63]/80 dark:text-slate-200">
                        <span>Practical Labs</span>
                        <span className="font-mono text-[#1677D2] dark:text-[#69B7F7] tabular-nums">100% Project</span>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
          {/* Laptop base */}
          <div className="mx-auto w-[92%] h-3 rounded-b-xl bg-gradient-to-b from-[#D2E2F4] to-[#B7D0EC] dark:from-[#243652] dark:to-[#1B2B44] border-x border-b border-[#AFC9E6] dark:border-[#2B4163]" />
        </div>

        {/* Bottom mini-row inside showcase */}
        <div className="mt-4 grid grid-cols-3 gap-3 text-center">
          <div className="rounded-xl bg-white dark:bg-[#111C2E] border border-[#DCEBFA] dark:border-[#243652] py-2.5 px-2">
            <p className="font-display font-bold text-base text-[#173B63] dark:text-white tabular-nums">6+</p>
            <p className="text-[11px] text-[#173B63]/70 dark:text-slate-400">Career Tracks</p>
          </div>
          <div className="rounded-xl bg-white dark:bg-[#111C2E] border border-[#DCEBFA] dark:border-[#243652] py-2.5 px-2">
            <p className="font-display font-bold text-base text-[#1677D2] dark:text-[#69B7F7] tabular-nums">100%</p>
            <p className="text-[11px] text-[#173B63]/70 dark:text-slate-400">Project-Based</p>
          </div>
          <div className="rounded-xl bg-white dark:bg-[#111C2E] border border-[#DCEBFA] dark:border-[#243652] py-2.5 px-2">
            <p className="font-display font-bold text-base text-[#173B63] dark:text-white tabular-nums">4.9 / 5</p>
            <p className="text-[11px] text-[#173B63]/70 dark:text-slate-400">Student Rating</p>
          </div>
        </div>
      </div>
    </div>
  );
}
