import {
  CheckCircle2,
  Clock,
  ExternalLink,
  Facebook,
  Instagram,
  Linkedin,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
  Youtube,
} from 'lucide-react';
import { FormEvent, useState } from 'react';
import { Link } from 'react-router-dom';
import { TikTokIcon } from '../components/AcademyVisuals';
import { PageHeader } from '../components/PageHeader';
import { useAcademy } from '../context/AcademyContext';

export function ContactPage() {
  const { siteSettings, buildWhatsAppUrl, submitContactInquiry } = useAcademy();
  const { controls } = siteSettings;
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [sent, setSent] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const whatsappUrl = buildWhatsAppUrl();
  const telHref = `tel:${siteSettings.phoneNumber.replace(/[^+\d]/g, '')}`;

  const handleContactSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setSent(false);

    if (!name.trim()) {
      setError('Please enter your name.');
      return;
    }
    if (!email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setError('Please enter a valid email address.');
      return;
    }
    if (!message.trim()) {
      setError('Please write your inquiry message.');
      return;
    }

    setSubmitting(true);
    try {
      await submitContactInquiry({
        name: name.trim(),
        email: email.trim(),
        subject: subject.trim() || 'General Inquiry',
        message: message.trim(),
      });
      setSent(true);
      setName('');
      setEmail('');
      setSubject('');
      setMessage('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to send message right now.');
    } finally {
      setSubmitting(false);
    }
  };

  if (!controls.showContactSection) {
    return (
      <div className="bg-white dark:bg-[#0B1320] min-h-[75vh] transition-colors">
        <PageHeader
          eyebrow="Contact & Campus Info"
          title={`Contact ${siteSettings.academyName}`}
          description="Academy contact information and direct inquiry form."
        />
        <section className="max-w-2xl mx-auto px-4 sm:px-6 py-16">
          <div className="rounded-3xl bg-[#F5F9FD] dark:bg-[#111C2E] border border-[#DCEBFA] dark:border-[#243652] p-8 sm:p-10 text-center space-y-4">
            <h2 className="font-display font-bold text-2xl text-[#173B63] dark:text-white">
              Contact Section Is Currently Hidden
            </h2>
            <p className="text-sm text-[#173B63]/75 dark:text-slate-300 leading-relaxed">
              The administrator has temporarily turned off the public Contact section in Website Controls.
            </p>
            <div className="pt-2 flex flex-wrap items-center justify-center gap-3">
              <Link
                to="/"
                className="px-5 py-2.5 rounded-xl bg-[#1677D2] text-white text-sm font-semibold hover:bg-[#1362B0]"
              >
                Return Home
              </Link>
              {controls.showCoursesSection && (
                <Link
                  to="/courses"
                  className="px-5 py-2.5 rounded-xl bg-white dark:bg-[#17263D] border border-[#DCEBFA] dark:border-[#2B4163] text-[#173B63] dark:text-slate-100 text-sm font-semibold hover:bg-[#EAF5FF] dark:hover:bg-[#1E3352]"
                >
                  Browse Courses
                </Link>
              )}
            </div>
          </div>
        </section>
      </div>
    );
  }

  const hasVisibleSocials =
    (controls.showLinkedin && !!siteSettings.linkedinUrl) ||
    (controls.showTiktok && !!siteSettings.tiktokUrl) ||
    !!siteSettings.facebookUrl ||
    !!siteSettings.youtubeUrl ||
    !!siteSettings.instagramUrl;

  return (
    <div className="bg-white dark:bg-[#0B1320] min-h-[80vh] transition-colors">
      <PageHeader
        eyebrow="Contact & Campus Info"
        title={siteSettings.contactPageTitle || `Get in Touch with ${siteSettings.academyName}`}
        description={
          siteSettings.contactPageDescription ||
          'Have questions about course schedules, batch timings, or online classes? Reach out directly or visit our campus.'
        }
      />

      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-10">
        {/* Top Attractive Contact Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-flow-col lg:auto-cols-fr gap-4">
          {controls.showEmail && (
            <a
              href={`mailto:${siteSettings.email}`}
              className="group rounded-2xl bg-[#F5F9FD] dark:bg-[#111C2E] border border-[#DCEBFA] dark:border-[#243652] p-5 hover:bg-[#EAF5FF] dark:hover:bg-[#17263D] hover:border-[#69B7F7] dark:hover:border-[#69B7F7] transition-all space-y-3"
            >
              <div className="w-10 h-10 rounded-xl bg-white dark:bg-[#17263D] border border-[#DCEBFA] dark:border-[#2B4163] text-[#1677D2] dark:text-[#69B7F7] flex items-center justify-center group-hover:bg-[#1677D2] group-hover:text-white transition-colors">
                <Mail className="w-5 h-5" />
              </div>
              <div>
                <p className="text-xs font-medium text-[#173B63]/65 dark:text-slate-400">Official Email</p>
                <p className="font-display font-bold text-sm text-[#173B63] dark:text-white mt-0.5 break-all group-hover:text-[#1677D2] dark:group-hover:text-[#69B7F7]">
                  {siteSettings.email}
                </p>
              </div>
            </a>
          )}

          {controls.showPhone && (
            <a
              href={telHref}
              className="group rounded-2xl bg-[#F5F9FD] dark:bg-[#111C2E] border border-[#DCEBFA] dark:border-[#243652] p-5 hover:bg-[#EAF5FF] dark:hover:bg-[#17263D] hover:border-[#69B7F7] dark:hover:border-[#69B7F7] transition-all space-y-3"
            >
              <div className="w-10 h-10 rounded-xl bg-white dark:bg-[#17263D] border border-[#DCEBFA] dark:border-[#2B4163] text-[#1677D2] dark:text-[#69B7F7] flex items-center justify-center group-hover:bg-[#1677D2] group-hover:text-white transition-colors">
                <Phone className="w-5 h-5" />
              </div>
              <div>
                <p className="text-xs font-medium text-[#173B63]/65 dark:text-slate-400">Call Admissions</p>
                <p className="font-display font-bold text-base text-[#173B63] dark:text-white mt-0.5 tabular-nums group-hover:text-[#1677D2] dark:group-hover:text-[#69B7F7]">
                  {siteSettings.phoneNumber}
                </p>
              </div>
            </a>
          )}

          <a
            href={whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="group rounded-2xl bg-[#F5F9FD] dark:bg-[#111C2E] border border-[#DCEBFA] dark:border-[#243652] p-5 hover:bg-[#EAF5FF] dark:hover:bg-[#17263D] hover:border-[#69B7F7] dark:hover:border-[#69B7F7] transition-all space-y-3"
          >
            <div className="w-10 h-10 rounded-xl bg-white dark:bg-[#17263D] border border-[#DCEBFA] dark:border-[#2B4163] text-[#1677D2] dark:text-[#69B7F7] flex items-center justify-center group-hover:bg-[#1677D2] group-hover:text-white transition-colors">
              <MessageCircle className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs font-medium text-[#173B63]/65 dark:text-slate-400">WhatsApp Support</p>
              <p className="font-display font-bold text-base text-[#173B63] dark:text-white mt-0.5 tabular-nums group-hover:text-[#1677D2] dark:group-hover:text-[#69B7F7]">
                {siteSettings.whatsappDisplay}
              </p>
            </div>
          </a>

          <div className="rounded-2xl bg-[#F5F9FD] dark:bg-[#111C2E] border border-[#DCEBFA] dark:border-[#243652] p-5 space-y-3">
            <div className="w-10 h-10 rounded-xl bg-white dark:bg-[#17263D] border border-[#DCEBFA] dark:border-[#2B4163] text-[#1677D2] dark:text-[#69B7F7] flex items-center justify-center">
              <MapPin className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs font-medium text-[#173B63]/65 dark:text-slate-400">Campus Location</p>
              <p className="font-display font-bold text-sm text-[#173B63] dark:text-white mt-0.5 leading-snug">
                {siteSettings.address}
              </p>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          {/* Contact Details + Social Links + Map Placeholder */}
          <div className="lg:col-span-5 space-y-6">
            <div className="rounded-2xl bg-[#F5F9FD] dark:bg-[#111C2E] border border-[#DCEBFA] dark:border-[#243652] p-6 sm:p-7 space-y-5">
              <h2 className="font-display font-bold text-xl text-[#173B63] dark:text-white">
                Direct Channels & Hours
              </h2>

              <ul className="space-y-4 text-sm text-[#173B63] dark:text-slate-200">
                {controls.showEmail && (
                  <li className="flex items-start gap-3">
                    <div className="w-9 h-9 rounded-xl bg-white dark:bg-[#17263D] border border-[#DCEBFA] dark:border-[#2B4163] text-[#1677D2] dark:text-[#69B7F7] flex items-center justify-center shrink-0">
                      <Mail className="w-4 h-4" />
                    </div>
                    <div>
                      <p className="text-xs text-[#173B63]/65 dark:text-slate-400">Email Address</p>
                      <a
                        href={`mailto:${siteSettings.email}`}
                        className="font-semibold hover:text-[#1677D2] dark:hover:text-[#69B7F7] break-all"
                      >
                        {siteSettings.email}
                      </a>
                    </div>
                  </li>
                )}

                {controls.showPhone && (
                  <li className="flex items-start gap-3">
                    <div className="w-9 h-9 rounded-xl bg-white dark:bg-[#17263D] border border-[#DCEBFA] dark:border-[#2B4163] text-[#1677D2] dark:text-[#69B7F7] flex items-center justify-center shrink-0">
                      <Phone className="w-4 h-4" />
                    </div>
                    <div>
                      <p className="text-xs text-[#173B63]/65 dark:text-slate-400">Phone & WhatsApp</p>
                      <a
                        href={telHref}
                        className="font-semibold tabular-nums hover:text-[#1677D2] dark:hover:text-[#69B7F7]"
                      >
                        {siteSettings.phoneNumber}
                      </a>
                    </div>
                  </li>
                )}

                <li className="flex items-start gap-3">
                  <div className="w-9 h-9 rounded-xl bg-white dark:bg-[#17263D] border border-[#DCEBFA] dark:border-[#2B4163] text-[#1677D2] dark:text-[#69B7F7] flex items-center justify-center shrink-0">
                    <MapPin className="w-4 h-4" />
                  </div>
                  <div>
                    <p className="text-xs text-[#173B63]/65 dark:text-slate-400">Academy Address</p>
                    <p className="font-semibold">{siteSettings.address}</p>
                  </div>
                </li>

                <li className="flex items-start gap-3">
                  <div className="w-9 h-9 rounded-xl bg-white dark:bg-[#17263D] border border-[#DCEBFA] dark:border-[#2B4163] text-[#1677D2] dark:text-[#69B7F7] flex items-center justify-center shrink-0">
                    <Clock className="w-4 h-4" />
                  </div>
                  <div>
                    <p className="text-xs text-[#173B63]/65 dark:text-slate-400">Visiting & Support Hours</p>
                    <p className="font-semibold">{siteSettings.officeHours}</p>
                  </div>
                </li>
              </ul>

              <div className="pt-2 space-y-3">
                <a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-[#1677D2] text-white text-sm font-semibold hover:bg-[#1362B0] transition-colors"
                >
                  <MessageCircle className="w-4 h-4" />
                  Chat on WhatsApp Now
                </a>

                {hasVisibleSocials && (
                  <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-[#DCEBFA] dark:border-[#243652]">
                    <span className="text-xs font-medium text-[#173B63]/70 dark:text-slate-400">
                      Connect with {siteSettings.academyName}
                    </span>
                    <div className="flex flex-wrap items-center gap-2">
                      {controls.showLinkedin && siteSettings.linkedinUrl && (
                        <a
                          href={siteSettings.linkedinUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          aria-label="LinkedIn Profile"
                          className="inline-flex items-center gap-1.5 px-3 h-9 rounded-lg bg-white dark:bg-[#17263D] border border-[#DCEBFA] dark:border-[#2B4163] text-xs font-semibold text-[#173B63] dark:text-slate-100 hover:text-[#1677D2] dark:hover:text-[#69B7F7] hover:border-[#69B7F7] transition-colors"
                        >
                          <Linkedin className="w-4 h-4" />
                          LinkedIn
                        </a>
                      )}
                      {controls.showTiktok && siteSettings.tiktokUrl && (
                        <a
                          href={siteSettings.tiktokUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          aria-label="TikTok Profile"
                          className="inline-flex items-center gap-1.5 px-3 h-9 rounded-lg bg-white dark:bg-[#17263D] border border-[#DCEBFA] dark:border-[#2B4163] text-xs font-semibold text-[#173B63] dark:text-slate-100 hover:text-[#1677D2] dark:hover:text-[#69B7F7] hover:border-[#69B7F7] transition-colors"
                        >
                          <TikTokIcon className="w-4 h-4" />
                          TikTok
                        </a>
                      )}
                      {siteSettings.facebookUrl && (
                        <a
                          href={siteSettings.facebookUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          aria-label="Facebook"
                          className="w-9 h-9 rounded-lg bg-white dark:bg-[#17263D] border border-[#DCEBFA] dark:border-[#2B4163] text-[#173B63] dark:text-slate-100 hover:text-[#1677D2] dark:hover:text-[#69B7F7] flex items-center justify-center"
                        >
                          <Facebook className="w-4 h-4" />
                        </a>
                      )}
                      {siteSettings.youtubeUrl && (
                        <a
                          href={siteSettings.youtubeUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          aria-label="YouTube"
                          className="w-9 h-9 rounded-lg bg-white dark:bg-[#17263D] border border-[#DCEBFA] dark:border-[#2B4163] text-[#173B63] dark:text-slate-100 hover:text-[#1677D2] dark:hover:text-[#69B7F7] flex items-center justify-center"
                        >
                          <Youtube className="w-4 h-4" />
                        </a>
                      )}
                      {siteSettings.instagramUrl && (
                        <a
                          href={siteSettings.instagramUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          aria-label="Instagram"
                          className="w-9 h-9 rounded-lg bg-white dark:bg-[#17263D] border border-[#DCEBFA] dark:border-[#2B4163] text-[#173B63] dark:text-slate-100 hover:text-[#1677D2] dark:hover:text-[#69B7F7] flex items-center justify-center"
                        >
                          <Instagram className="w-4 h-4" />
                        </a>
                      )}
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Map Section (Configurable URL or Clean Campus Map Placeholder) */}
            <div className="rounded-2xl bg-[#EAF5FF] dark:bg-[#111C2E] border border-[#CFE3F8] dark:border-[#243652] p-6 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-display font-bold text-base text-[#173B63] dark:text-white">
                  Campus Location
                </h3>
                {siteSettings.mapEmbedUrl ? (
                  <a
                    href={siteSettings.mapEmbedUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[#1677D2] dark:text-[#69B7F7] hover:underline"
                  >
                    Open Map
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                ) : (
                  <span className="text-xs font-medium text-[#1677D2] dark:text-[#69B7F7]">Map Preview</span>
                )}
              </div>

              <div className="relative h-52 rounded-xl bg-white dark:bg-[#0E1829] border border-[#DCEBFA] dark:border-[#243652] overflow-hidden flex items-center justify-center">
                <svg
                  viewBox="0 0 360 180"
                  className="w-full h-full"
                  fill="none"
                  xmlns="http://www.w3.org/2000/svg"
                  aria-label="PMS Academy campus location map preview"
                >
                  <rect width="360" height="180" className="fill-[#F5F9FD] dark:fill-[#0E1829]" />
                  <path d="M0 45H360M0 120H360M90 0V180M250 0V180" className="stroke-[#DCEBFA] dark:stroke-[#243652]" strokeWidth="2" />
                  <path d="M20 155L180 88L340 30" stroke="#69B7F7" strokeWidth="4" strokeLinecap="round" />
                  <circle cx="180" cy="88" r="24" fill="#1677D2" fillOpacity="0.18" />
                  <circle cx="180" cy="88" r="8" fill="#1677D2" stroke="#FFFFFF" strokeWidth="2.5" />
                </svg>
                <div className="absolute bottom-3 left-3 right-3 rounded-lg bg-white/95 dark:bg-[#111C2E]/95 border border-[#DCEBFA] dark:border-[#243652] px-3 py-2 flex items-center justify-between gap-2 text-xs">
                  <span className="font-semibold text-[#173B63] dark:text-slate-100 truncate">
                    {siteSettings.address}
                  </span>
                  <span className="text-[#1677D2] dark:text-[#69B7F7] font-medium whitespace-nowrap">
                    {siteSettings.academyName}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Contact Inquiry Form */}
          <div className="lg:col-span-7 bg-white dark:bg-[#111C2E] rounded-2xl border border-[#DCEBFA] dark:border-[#243652] p-6 sm:p-8 shadow-sm">
            <div className="space-y-2 mb-6">
              <h2 className="font-display font-bold text-2xl text-[#173B63] dark:text-white">
                {siteSettings.contactFormTitle || 'Send Us a Message'}
              </h2>
              <p className="text-sm text-[#173B63]/75 dark:text-slate-300">
                {siteSettings.contactFormSubtitle ||
                  'Have a specific question for our academic team? Send a direct inquiry below and our coordinator will follow up promptly.'}
              </p>
            </div>

            {!siteSettings.allowContactSubmissions ? (
              <div className="rounded-2xl bg-[#F5F9FD] dark:bg-[#0E1829] border border-[#DCEBFA] dark:border-[#243652] p-6 text-sm text-[#173B63]/80 dark:text-slate-300 space-y-3">
                <p className="font-display font-bold text-base text-[#173B63] dark:text-white">
                  Online inquiry form submissions are currently paused
                </p>
                <p>
                  You can reach our academic team directly via WhatsApp{controls.showPhone ? `, phone (${siteSettings.phoneNumber})` : ''}{controls.showEmail ? `, or email (${siteSettings.email})` : ''}.
                </p>
              </div>
            ) : (
              <>
                {sent && (
                  <div
                    role="status"
                    className="mb-6 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800/70 p-4 flex items-start gap-3 text-emerald-900 dark:text-emerald-200"
                  >
                    <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                    <div className="text-sm">
                      <p className="font-semibold">Inquiry Received</p>
                      <p className="text-emerald-800/85 dark:text-emerald-200/90 mt-0.5">
                        Thank you for contacting {siteSettings.academyName}. Our team has received your message and will respond soon.
                      </p>
                    </div>
                  </div>
                )}

                {error && (
                  <div
                    role="alert"
                    className="mb-6 rounded-xl bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-800/70 p-3.5 text-sm text-red-800 dark:text-red-200"
                  >
                    {error}
                  </div>
                )}

                <form onSubmit={handleContactSubmit} className="space-y-4" noValidate>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="contact-name" className="block text-sm font-semibold text-[#173B63] dark:text-slate-200 mb-1.5">
                    Full Name *
                  </label>
                  <input
                    id="contact-name"
                    type="text"
                    value={name}
                    onChange={(e) => {
                      setName(e.target.value);
                      if (error) setError('');
                      if (sent) setSent(false);
                    }}
                    placeholder="Your name"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#F5F9FD] dark:bg-[#0E1829] border border-[#DCEBFA] dark:border-[#2B4163] text-sm text-[#173B63] dark:text-slate-100 dark:placeholder:text-slate-500 focus:bg-white dark:focus:bg-[#132035] focus:border-[#1677D2] focus:outline-none"
                    required
                  />
                </div>
                <div>
                  <label htmlFor="contact-email" className="block text-sm font-semibold text-[#173B63] dark:text-slate-200 mb-1.5">
                    Email Address *
                  </label>
                  <input
                    id="contact-email"
                    type="email"
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      if (error) setError('');
                      if (sent) setSent(false);
                    }}
                    placeholder="you@example.com"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#F5F9FD] dark:bg-[#0E1829] border border-[#DCEBFA] dark:border-[#2B4163] text-sm text-[#173B63] dark:text-slate-100 dark:placeholder:text-slate-500 focus:bg-white dark:focus:bg-[#132035] focus:border-[#1677D2] focus:outline-none"
                    required
                  />
                </div>
              </div>

              <div>
                <label htmlFor="contact-subject" className="block text-sm font-semibold text-[#173B63] dark:text-slate-200 mb-1.5">
                  Subject
                </label>
                <input
                  id="contact-subject"
                  type="text"
                  value={subject}
                  onChange={(e) => {
                    setSubject(e.target.value);
                    if (error) setError('');
                    if (sent) setSent(false);
                  }}
                  placeholder="Course inquiry, batch schedule, or campus visit"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#F5F9FD] dark:bg-[#0E1829] border border-[#DCEBFA] dark:border-[#2B4163] text-sm text-[#173B63] dark:text-slate-100 dark:placeholder:text-slate-500 focus:bg-white dark:focus:bg-[#132035] focus:border-[#1677D2] focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="contact-message" className="block text-sm font-semibold text-[#173B63] dark:text-slate-200 mb-1.5">
                  Message *
                </label>
                <textarea
                  id="contact-message"
                  rows={5}
                  value={message}
                  onChange={(e) => {
                    setMessage(e.target.value);
                    if (error) setError('');
                    if (sent) setSent(false);
                  }}
                  placeholder="How can our admissions or support team help you?"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#F5F9FD] dark:bg-[#0E1829] border border-[#DCEBFA] dark:border-[#2B4163] text-sm text-[#173B63] dark:text-slate-100 dark:placeholder:text-slate-500 focus:bg-white dark:focus:bg-[#132035] focus:border-[#1677D2] focus:outline-none resize-y"
                  required
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="px-6 py-3 rounded-xl bg-[#1677D2] text-white font-semibold text-sm hover:bg-[#1362B0] disabled:opacity-60 transition-colors"
              >
                {submitting ? 'Sending...' : 'Send Message'}
              </button>
                </form>
              </>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
