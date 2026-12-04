import { ReactNode } from 'react';
import { Star } from 'lucide-react';

export function PageHeader({
  eyebrow,
  title,
  description,
  actions,
}: {
  eyebrow: string;
  title: string;
  description: string;
  actions?: ReactNode;
}) {
  return (
    <section className="bg-gradient-to-b from-[#EAF5FF] via-[#F5F9FD] to-white dark:from-[#0E1A2E] dark:via-[#0D1728] dark:to-[#0B1320] border-b border-[#DCEBFA] dark:border-[#243652]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="max-w-2xl space-y-3">
            <p className="text-sm font-semibold text-[#1677D2] dark:text-[#69B7F7]">{eyebrow}</p>
            <h1 className="font-display font-bold text-3xl sm:text-4xl tracking-tight text-[#173B63] dark:text-white">
              {title}
            </h1>
            <p className="text-base sm:text-lg text-[#173B63]/80 dark:text-slate-300 leading-relaxed">
              {description}
            </p>
          </div>
          {actions && <div className="shrink-0">{actions}</div>}
        </div>
      </div>
    </section>
  );
}

export function StarRating({
  rating,
  size = 'sm',
}: {
  rating: number;
  size?: 'sm' | 'md';
}) {
  const iconClass = size === 'md' ? 'w-5 h-5' : 'w-4 h-4';
  return (
    <div
      className="inline-flex items-center gap-1"
      aria-label={`${rating} out of 5 stars`}
    >
      {[1, 2, 3, 4, 5].map((star) => (
        <Star
          key={star}
          className={`${iconClass} ${
            star <= rating
              ? 'fill-amber-400 text-amber-400'
              : 'fill-[#EAF5FF] text-[#CFE3F8] dark:fill-[#17263D] dark:text-[#2B4163]'
          }`}
        />
      ))}
    </div>
  );
}
