import {
  CheckCircle2,
  Clock,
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
import { PageHeader } from '../components/PageHeader';
import { useAcademy } from '../context/AcademyContext';

export function ContactPage() {
  const { siteSettings } = useAcademy();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [sent, setSent] = useState(false);

  const whatsappUrl = `https://wa.me/${siteSettings.whatsappNumber.replace(/\D/g, '')}`;

  const handleContactSubmit = (e: FormEvent) => {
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

    setSent(true);
    setName('');
    setEmail('');
    setSubject('');
    setMessage('');
  };

  return (
    <div className="bg-white min-h-[80vh]">
      <PageHeader
        eyebrow="Contact & Campus Info"
        title="Get in Touch with PMS Academy"
        description="Have questions about course schedules, batch timings, or online classes? Reach out via email, WhatsApp, or the contact form below."
      />

      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          {/* Contact Details + Map Placeholder */}
          <div className="lg:col-span-5 space-y-6">
            <div className="rounded-2xl bg-[#F5F9FD] border border-[#DCEBFA] p-6 sm:p-7 space-y-5">
              <h2 className="font-display font-bold text-xl text-[#173B63]">
                Contact Details
              </h2>

              <ul className="space-y-4 text-sm text-[#173B63]">
                <li className="flex items-start gap-3">
                  <div className="w-9 h-9 rounded-xl bg-white border border-[#DCEBFA] text-[#1677D2] flex items-center justify-center shrink-0">
                    <Mail className="w-4 h-4" />
                  </div>
                  <div>
                    <p className="text-xs text-[#173B63]/65">Academy Email</p>
                    <a href={`mailto:${siteSettings.email}`} className="font-semibold hover:text-[#1677D2]">
                      {siteSettings.email}
                    </a>
                  </div>
                </li>

                <li className="flex items-start gap-3">
                  <div className="w-9 h-9 rounded-xl bg-white border border-[#DCEBFA] text-[#1677D2] flex items-center justify-center shrink-0">
                    <Phone className="w-4 h-4" />
                  </div>
                  <div>
                    <p className="text-xs text-[#173B63]/65">Phone Number (Configurable)</p>
                    <p className="font-semibold tabular-nums">{siteSettings.phonePlaceholder}</p>
                  </div>
                </li>

                <li className="flex items-start gap-3">
                  <div className="w-9 h-9 rounded-xl bg-white border border-[#DCEBFA] text-[#1677D2] flex items-center justify-center shrink-0">
                    <MapPin className="w-4 h-4" />
                  </div>
                  <div>
                    <p className="text-xs text-[#173B63]/65">Campus Address (Placeholder)</p>
                    <p className="font-semibold">{siteSettings.addressPlaceholder}</p>
                  </div>
                </li>

                <li className="flex items-start gap-3">
                  <div className="w-9 h-9 rounded-xl bg-white border border-[#DCEBFA] text-[#1677D2] flex items-center justify-center shrink-0">
                    <Clock className="w-4 h-4" />
                  </div>
                  <div>
                    <p className="text-xs text-[#173B63]/65">Visiting & Support Hours</p>
                    <p className="font-semibold">{siteSettings.officeHours}</p>
                  </div>
                </li>
              </ul>

              <div className="pt-2 space-y-3">
                <a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-[#1677D2] text-white text-sm font-semibold hover:bg-[#1362B0] transition-colors"
                >
                  <MessageCircle className="w-4 h-4" />
                  Message on WhatsApp
                </a>

                <div className="flex items-center justify-between pt-2 border-t border-[#DCEBFA]">
                  <span className="text-xs font-medium text-[#173B63]/70">Follow PMS Academy</span>
                  <div className="flex items-center gap-2">
                    <a
                      href={siteSettings.facebookUrl}
                      target="_blank"
                      rel="noreferrer"
                      aria-label="Facebook"
                      className="w-9 h-9 rounded-lg bg-white border border-[#DCEBFA] text-[#173B63] hover:text-[#1677D2] flex items-center justify-center"
                    >
                      <Facebook className="w-4 h-4" />
                    </a>
                    <a
                      href={siteSettings.youtubeUrl}
                      target="_blank"
                      rel="noreferrer"
                      aria-label="YouTube"
                      className="w-9 h-9 rounded-lg bg-white border border-[#DCEBFA] text-[#173B63] hover:text-[#1677D2] flex items-center justify-center"
                    >
                      <Youtube className="w-4 h-4" />
                    </a>
                    <a
                      href={siteSettings.linkedinUrl}
                      target="_blank"
                      rel="noreferrer"
                      aria-label="LinkedIn"
                      className="w-9 h-9 rounded-lg bg-white border border-[#DCEBFA] text-[#173B63] hover:text-[#1677D2] flex items-center justify-center"
                    >
                      <Linkedin className="w-4 h-4" />
                    </a>
                    <a
                      href={siteSettings.instagramUrl}
                      target="_blank"
                      rel="noreferrer"
                      aria-label="Instagram"
                      className="w-9 h-9 rounded-lg bg-white border border-[#DCEBFA] text-[#173B63] hover:text-[#1677D2] flex items-center justify-center"
                    >
                      <Instagram className="w-4 h-4" />
                    </a>
                  </div>
                </div>
              </div>
            </div>

            {/* Map Placeholder */}
            <div className="rounded-2xl bg-[#EAF5FF] border border-[#CFE3F8] p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="font-display font-bold text-base text-[#173B63]">
                  Campus Location Map (Placeholder)
                </h3>
                <span className="text-xs font-medium text-[#1677D2]">Preview</span>
              </div>
              <div className="relative h-52 rounded-xl bg-white border border-[#DCEBFA] overflow-hidden flex items-center justify-center">
                <svg
                  viewBox="0 0 360 180"
                  className="w-full h-full"
                  fill="none"
                  xmlns="http://www.w3.org/2000/svg"
                  aria-label="Campus location map placeholder"
                >
                  <rect width="360" height="180" fill="#F5F9FD" />
                  <path d="M0 45H360M0 120H360M90 0V180M250 0V180" stroke="#DCEBFA" strokeWidth="2" />
                  <path d="M20 155L180 88L340 30" stroke="#69B7F7" strokeWidth="4" strokeLinecap="round" />
                  <circle cx="180" cy="88" r="24" fill="#1677D2" fillOpacity="0.15" />
                  <circle cx="180" cy="88" r="8" fill="#1677D2" stroke="#FFFFFF" strokeWidth="2.5" />
                </svg>
                <div className="absolute bottom-3 left-3 right-3 rounded-lg bg-white/95 border border-[#DCEBFA] px-3 py-2 flex items-center justify-between gap-2 text-xs">
                  <span className="font-semibold text-[#173B63] truncate">
                    {siteSettings.addressPlaceholder}
                  </span>
                  <span className="text-[#1677D2] font-medium whitespace-nowrap">Configurable</span>
                </div>
              </div>
            </div>
          </div>

          {/* Contact Form UI */}
          <div className="lg:col-span-7 bg-white rounded-2xl border border-[#DCEBFA] p-6 sm:p-8 shadow-sm">
            <div className="space-y-2 mb-6">
              <h2 className="font-display font-bold text-2xl text-[#173B63]">
                Send Us a Message
              </h2>
              <p className="text-sm text-[#173B63]/75">
                Fill out this inquiry form for frontend demonstration. Contact messages are confirmed locally without server storage.
              </p>
            </div>

            {sent && (
              <div
                role="status"
                className="mb-6 rounded-xl bg-emerald-50 border border-emerald-200 p-4 flex items-start gap-3 text-emerald-900"
              >
                <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                <div className="text-sm">
                  <p className="font-semibold">Message Preview Sent</p>
                  <p className="text-emerald-800/85 mt-0.5">
                    Thank you for reaching out. In a live deployment, this form connects to your academy inbox or WhatsApp workflow.
                  </p>
                </div>
              </div>
            )}

            {error && (
              <div
                role="alert"
                className="mb-6 rounded-xl bg-red-50 border border-red-200 p-3.5 text-sm text-red-800"
              >
                {error}
              </div>
            )}

            <form onSubmit={handleContactSubmit} className="space-y-4" noValidate>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="contact-name" className="block text-sm font-semibold text-[#173B63] mb-1.5">
                    Full Name *
                  </label>
                  <input
                    id="contact-name"
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Your name"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#F5F9FD] border border-[#DCEBFA] text-sm text-[#173B63] focus:bg-white focus:border-[#1677D2] focus:outline-none"
                    required
                  />
                </div>
                <div>
                  <label htmlFor="contact-email" className="block text-sm font-semibold text-[#173B63] mb-1.5">
                    Email Address *
                  </label>
                  <input
                    id="contact-email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#F5F9FD] border border-[#DCEBFA] text-sm text-[#173B63] focus:bg-white focus:border-[#1677D2] focus:outline-none"
                    required
                  />
                </div>
              </div>

              <div>
                <label htmlFor="contact-subject" className="block text-sm font-semibold text-[#173B63] mb-1.5">
                  Subject
                </label>
                <input
                  id="contact-subject"
                  type="text"
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  placeholder="Course inquiry, batch schedule, or campus visit"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#F5F9FD] border border-[#DCEBFA] text-sm text-[#173B63] focus:bg-white focus:border-[#1677D2] focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="contact-message" className="block text-sm font-semibold text-[#173B63] mb-1.5">
                  Message *
                </label>
                <textarea
                  id="contact-message"
                  rows={5}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="How can our admissions or support team help you?"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#F5F9FD] border border-[#DCEBFA] text-sm text-[#173B63] focus:bg-white focus:border-[#1677D2] focus:outline-none resize-y"
                  required
                />
              </div>

              <button
                type="submit"
                className="px-6 py-3 rounded-xl bg-[#1677D2] text-white font-semibold text-sm hover:bg-[#1362B0] transition-colors"
              >
                Send Message
              </button>
            </form>
          </div>
        </div>
      </section>
    </div>
  );
}
