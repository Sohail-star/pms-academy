import {
  AlertCircle,
  Award,
  BookOpen,
  CheckCircle2,
  ClipboardList,
  Code2,
  Images,
  Linkedin,
  Mail,
  MessageCircle,
  MessageSquare,
  Phone,
  PhoneCall,
  RotateCcw,
  Save,
  SlidersHorizontal,
} from 'lucide-react';
import { ComponentType, FormEvent, useEffect, useState } from 'react';
import { useAcademy } from '../../context/AcademyContext';
import { WebsiteControls } from '../../types/academy';
import { TikTokIcon } from '../AcademyVisuals';

interface TabProps {
  notify: (msg: string, isError?: boolean) => void;
}

interface ControlDefinition {
  key: keyof WebsiteControls;
  label: string;
  description: string;
  group: 'Contact & Social Channels' | 'Website Sections & Forms';
  icon: ComponentType<{ className?: string }>;
}

const CONTROL_ITEMS: ControlDefinition[] = [
  {
    key: 'showWhatsappButton',
    label: 'WhatsApp Floating Button',
    description: 'Show or hide the floating WhatsApp chat button across all public pages.',
    group: 'Contact & Social Channels',
    icon: MessageCircle,
  },
  {
    key: 'showPhone',
    label: 'Phone Number Display',
    description: 'Show or hide the official academy phone number on the Contact page and Footer.',
    group: 'Contact & Social Channels',
    icon: Phone,
  },
  {
    key: 'showEmail',
    label: 'Email Display',
    description: 'Show or hide the official email address on the Contact page and Footer.',
    group: 'Contact & Social Channels',
    icon: Mail,
  },
  {
    key: 'showLinkedin',
    label: 'LinkedIn Icon',
    description: 'Show or hide the LinkedIn profile icon and link in the Footer and Contact page.',
    group: 'Contact & Social Channels',
    icon: Linkedin,
  },
  {
    key: 'showTiktok',
    label: 'TikTok Icon',
    description: 'Show or hide the TikTok profile icon and link in the Footer and Contact page.',
    group: 'Contact & Social Channels',
    icon: TikTokIcon,
  },
  {
    key: 'showContactSection',
    label: 'Contact Section',
    description: 'Show or hide the Contact navigation link, Contact Us page, and Footer contact section.',
    group: 'Website Sections & Forms',
    icon: PhoneCall,
  },
  {
    key: 'showReviewsSection',
    label: 'Student Reviews Section',
    description: 'Show or hide Student Reviews across navigation, Home page, and the Reviews page.',
    group: 'Website Sections & Forms',
    icon: MessageSquare,
  },
  {
    key: 'showSuccessStoriesSection',
    label: 'Success Stories Section',
    description: 'Show or hide Student Success Stories across navigation, Home page, and Stories page.',
    group: 'Website Sections & Forms',
    icon: Award,
  },
  {
    key: 'showStudentProjectsSection',
    label: 'Student Projects Section',
    description: 'Show or hide the Student Projects portfolio across navigation, Home page, and Projects page.',
    group: 'Website Sections & Forms',
    icon: Code2,
  },
  {
    key: 'showCoursesSection',
    label: 'Courses Section',
    description: 'Show or hide Courses across navigation, Home page showcase, and course catalog pages.',
    group: 'Website Sections & Forms',
    icon: BookOpen,
  },
  {
    key: 'showAdmissionForm',
    label: 'Admission Form',
    description: 'Show or hide Apply Now buttons and enable or disable the online admission form.',
    group: 'Website Sections & Forms',
    icon: ClipboardList,
  },
  {
    key: 'showGallerySection',
    label: 'Gallery Section',
    description: 'Show or hide the campus and classroom photo gallery on the About Us page.',
    group: 'Website Sections & Forms',
    icon: Images,
  },
];

export function AdminWebsiteControlsTab({ notify }: TabProps) {
  const { siteSettings, updateWebsiteControls } = useAcademy();
  const [draft, setDraft] = useState<WebsiteControls>(siteSettings.controls);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ text: string; isError: boolean } | null>(null);

  useEffect(() => {
    setDraft(siteSettings.controls);
  }, [siteSettings.controls]);

  const hasUnsavedChanges = CONTROL_ITEMS.some(
    (item) => draft[item.key] !== siteSettings.controls[item.key]
  );

  const enabledCount = CONTROL_ITEMS.filter((item) => draft[item.key]).length;

  const toggleControl = (key: keyof WebsiteControls) => {
    setFeedback(null);
    setDraft((prev) => ({
      ...prev,
      [key]: !prev[key],
    }));
  };

  const handleSetAll = (value: boolean) => {
    setFeedback(null);
    setDraft({
      showWhatsappButton: value,
      showPhone: value,
      showEmail: value,
      showLinkedin: value,
      showTiktok: value,
      showContactSection: value,
      showReviewsSection: value,
      showSuccessStoriesSection: value,
      showStudentProjectsSection: value,
      showCoursesSection: value,
      showAdmissionForm: value,
      showGallerySection: value,
    });
  };

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setFeedback(null);
    try {
      await updateWebsiteControls(draft);
      const message = 'Website Controls saved successfully. Public website visibility updated.';
      setFeedback({ text: message, isError: false });
      notify(message);
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Unable to save Website Controls settings.';
      setFeedback({ text: message, isError: true });
      notify(message, true);
    } finally {
      setSaving(false);
    }
  };

  const groups: ControlDefinition['group'][] = [
    'Contact & Social Channels',
    'Website Sections & Forms',
  ];

  return (
    <form onSubmit={handleSave} className="space-y-8 max-w-5xl">
      {/* Header & Top Action Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#1677D2] dark:text-[#69B7F7] mb-1">
            <SlidersHorizontal className="w-3.5 h-3.5" />
            Live Feature Toggles
          </div>
          <h1 className="font-display font-bold text-2xl text-[#173B63] dark:text-white">Website Controls</h1>
          <p className="text-sm text-[#173B63]/70 dark:text-slate-300 mt-1">
            Enable or disable public website features and sections. Save settings to apply changes immediately across PMS Academy.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => handleSetAll(true)}
            className="px-3.5 py-2 rounded-xl bg-white dark:bg-[#111C2E] border border-[#DCEBFA] dark:border-[#243652] text-xs font-semibold text-[#173B63] dark:text-slate-100 hover:bg-[#EAF5FF] dark:hover:bg-[#17263D] transition-colors"
          >
            Turn All ON
          </button>
          {hasUnsavedChanges && (
            <button
              type="button"
              onClick={() => {
                setDraft(siteSettings.controls);
                setFeedback(null);
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white dark:bg-[#111C2E] border border-[#DCEBFA] dark:border-[#243652] text-xs font-semibold text-[#173B63]/80 dark:text-slate-300 hover:bg-[#F5F9FD] dark:hover:bg-[#17263D] transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset
            </button>
          )}
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#1677D2] text-white text-sm font-semibold hover:bg-[#1362B0] disabled:opacity-60 transition-colors shadow-xs"
          >
            <Save className="w-4 h-4" />
            {saving ? 'Saving...' : 'Save Settings'}
          </button>
        </div>
      </div>

      {/* Summary & Unsaved Indicator Strip */}
      <div className="rounded-2xl bg-white dark:bg-[#111C2E] border border-[#DCEBFA] dark:border-[#243652] px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3 text-sm">
          <span className="font-display font-bold text-[#173B63] dark:text-white tabular-nums">
            {enabledCount} / {CONTROL_ITEMS.length}
          </span>
          <span className="text-[#173B63]/75 dark:text-slate-300">website controls currently ON</span>
        </div>
        {hasUnsavedChanges ? (
          <span className="text-xs font-semibold text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-800/70 px-3 py-1 rounded-lg w-fit">
            Unsaved changes — click Save Settings to update the public site
          </span>
        ) : (
          <span className="text-xs font-semibold text-[#1677D2] dark:text-[#69B7F7] bg-[#EAF5FF] dark:bg-[#172C49] border border-[#CFE3F8] dark:border-[#2B4163] px-3 py-1 rounded-lg w-fit">
            Synced with live website
          </span>
        )}
      </div>

      {/* Inline Status Notification */}
      {feedback && (
        <div
          role={feedback.isError ? 'alert' : 'status'}
          className={`rounded-xl border px-4 py-3.5 flex items-center gap-2.5 text-sm ${
            feedback.isError
              ? 'bg-red-50 dark:bg-red-950/50 border-red-200 dark:border-red-800/70 text-red-900 dark:text-red-200'
              : 'bg-emerald-50 dark:bg-emerald-950/50 border-emerald-200 dark:border-emerald-800/70 text-emerald-900 dark:text-emerald-200'
          }`}
        >
          {feedback.isError ? (
            <AlertCircle className="w-4 h-4 text-red-600 dark:text-red-400 shrink-0" />
          ) : (
            <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
          )}
          <span className="font-medium">{feedback.text}</span>
        </div>
      )}

      {/* Toggle Groups */}
      {groups.map((group) => {
        const items = CONTROL_ITEMS.filter((c) => c.group === group);
        return (
          <section key={group} className="space-y-4">
            <h2 className="font-display font-bold text-lg text-[#173B63] dark:text-white">{group}</h2>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {items.map((item) => {
                const Icon = item.icon;
                const enabled = draft[item.key];
                const labelId = `control-label-${item.key}`;

                return (
                  <div
                    key={item.key}
                    className={`rounded-2xl border p-5 flex items-start justify-between gap-4 transition-colors ${
                      enabled
                        ? 'bg-white dark:bg-[#111C2E] border-[#DCEBFA] dark:border-[#243652]'
                        : 'bg-[#F5F9FD] dark:bg-[#0D1626] border-[#DCEBFA]/80 dark:border-[#1E2E47]'
                    }`}
                  >
                    <div className="flex items-start gap-3.5 min-w-0">
                      <div
                        className={`w-10 h-10 rounded-xl border flex items-center justify-center shrink-0 transition-colors ${
                          enabled
                            ? 'bg-[#EAF5FF] dark:bg-[#172C49] border-[#CFE3F8] dark:border-[#2B4163] text-[#1677D2] dark:text-[#69B7F7]'
                            : 'bg-white dark:bg-[#111C2E] border-slate-200 dark:border-[#243652] text-slate-400 dark:text-slate-500'
                        }`}
                      >
                        <Icon className="w-5 h-5" />
                      </div>
                      <div className="min-w-0 space-y-1">
                        <p id={labelId} className="font-display font-bold text-sm sm:text-base text-[#173B63] dark:text-white">
                          {item.label}
                        </p>
                        <p className="text-xs text-[#173B63]/70 dark:text-slate-400 leading-relaxed">
                          {item.description}
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-col items-end gap-1.5 shrink-0 pt-0.5">
                      <button
                        type="button"
                        role="switch"
                        aria-checked={enabled}
                        aria-labelledby={labelId}
                        onClick={() => toggleControl(item.key)}
                        className={`relative inline-flex h-7 w-12 shrink-0 cursor-pointer items-center rounded-full border-2 border-transparent transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1677D2] ${
                          enabled ? 'bg-[#1677D2]' : 'bg-slate-300 dark:bg-slate-600'
                        }`}
                      >
                        <span
                          className={`pointer-events-none inline-block h-5 w-5 rounded-full bg-white shadow-sm transition-transform duration-200 ${
                            enabled ? 'translate-x-5.5' : 'translate-x-0.5'
                          }`}
                        />
                      </button>
                      <span
                        className={`text-[11px] font-bold tracking-wide uppercase ${
                          enabled ? 'text-[#1677D2] dark:text-[#69B7F7]' : 'text-slate-500 dark:text-slate-400'
                        }`}
                      >
                        {enabled ? 'ON' : 'OFF'}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        );
      })}

      {/* Bottom Save Settings Bar */}
      <div className="rounded-2xl bg-[#EAF5FF] dark:bg-[#13223A] border border-[#CFE3F8] dark:border-[#2B4163] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="text-sm text-[#173B63] dark:text-slate-100">
          <p className="font-display font-bold">Ready to update the live website?</p>
          <p className="text-xs text-[#173B63]/75 dark:text-slate-300 mt-0.5">
            Saving stores all 12 toggle switches on the server so visitors immediately see your configuration.
          </p>
        </div>
        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-[#1677D2] text-white text-sm font-semibold hover:bg-[#1362B0] disabled:opacity-60 transition-colors whitespace-nowrap shrink-0"
        >
          <Save className="w-4 h-4" />
          {saving ? 'Saving Settings...' : 'Save Settings'}
        </button>
      </div>
    </form>
  );
}
