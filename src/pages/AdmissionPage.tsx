import { ArrowLeft, ArrowRight, CheckCircle2, Info } from 'lucide-react';
import { FormEvent, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { PageHeader } from '../components/PageHeader';
import { useAcademy } from '../context/AcademyContext';
import { AdmissionApplication } from '../types/academy';

interface FormState {
  fullName: string;
  fatherName: string;
  whatsappNumber: string;
  email: string;
  city: string;
  courseId: string;
  educationQualification: string;
  preferredTiming: string;
  studyMode: 'Online' | 'Physical';
  additionalMessage: string;
}

const TIMING_OPTIONS = [
  'Morning (9:00 AM – 11:00 AM)',
  'Afternoon (2:00 PM – 4:00 PM)',
  'Evening (4:00 PM – 6:00 PM)',
  'Evening (6:00 PM – 8:00 PM)',
  'Weekend Intensive (Sat – Sun)',
];

const QUALIFICATION_OPTIONS = [
  'Matric / O-Levels',
  'Intermediate / FSc / A-Levels',
  'Bachelor Degree (In Progress)',
  'Bachelor Degree (Completed)',
  'Master Degree or Higher',
  'Other / Self-Taught',
];

export function AdmissionPage() {
  const { courses, siteSettings, submitAdmission, publicLoaded } = useAcademy();
  const { controls } = siteSettings;
  const [searchParams] = useSearchParams();
  const formContainerRef = useRef<HTMLDivElement | null>(null);
  const publishedCourses = useMemo(() => courses.filter((c) => c.published), [courses]);

  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [errors, setErrors] = useState<Partial<Record<keyof FormState, string>>>({});
  const [submitError, setSubmitError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submittedRecord, setSubmittedRecord] = useState<AdmissionApplication | null>(null);

  const preselectedCourse = searchParams.get('course') || '';

  const [form, setForm] = useState<FormState>({
    fullName: '',
    fatherName: '',
    whatsappNumber: '',
    email: '',
    city: '',
    courseId: preselectedCourse || publishedCourses[0]?.id || '',
    educationQualification: '',
    preferredTiming: TIMING_OPTIONS[2],
    studyMode: 'Physical',
    additionalMessage: '',
  });

  useEffect(() => {
    if (preselectedCourse && publishedCourses.some((c) => c.id === preselectedCourse)) {
      setForm((prev) => ({ ...prev, courseId: preselectedCourse }));
    }
    // Only re-sync when the URL query parameter changes so user dropdown edits aren't overwritten
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [preselectedCourse]);

  useEffect(() => {
    if (!publicLoaded) return;
    setForm((prev) => {
      if (prev.courseId && publishedCourses.some((c) => c.id === prev.courseId)) {
        return prev;
      }
      const nextId =
        preselectedCourse && publishedCourses.some((c) => c.id === preselectedCourse)
          ? preselectedCourse
          : publishedCourses[0]?.id || '';
      return nextId === prev.courseId ? prev : { ...prev, courseId: nextId };
    });
  }, [publicLoaded, publishedCourses, preselectedCourse]);

  const scrollFormIntoView = () => {
    formContainerRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const updateField = <K extends keyof FormState>(field: K, value: FormState[K]) => {
    setForm((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: undefined }));
    }
  };

  const validateStep = (targetStep: 1 | 2): boolean => {
    const nextErrors: Partial<Record<keyof FormState, string>> = {};

    if (targetStep === 1) {
      if (!form.fullName.trim()) nextErrors.fullName = 'Please enter your full name.';
      if (!form.fatherName.trim()) nextErrors.fatherName = "Please enter your father's name.";
      const digitsOnly = form.whatsappNumber.replace(/\D/g, '');
      const validPhoneChars = /^[+\d\s()-]+$/.test(form.whatsappNumber.trim());
      if (!form.whatsappNumber.trim() || !validPhoneChars || digitsOnly.length < 9 || digitsOnly.length > 15) {
        nextErrors.whatsappNumber = 'Please enter a valid WhatsApp number (9–15 digits).';
      }
      if (!form.email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) {
        nextErrors.email = 'Please enter a valid email address.';
      }
      if (!form.city.trim()) nextErrors.city = 'Please enter your city.';
    }

    if (targetStep === 2) {
      if (!form.courseId) nextErrors.courseId = 'Please select a course.';
      if (!form.educationQualification) {
        nextErrors.educationQualification = 'Please select your education qualification.';
      }
      if (!form.preferredTiming) {
        nextErrors.preferredTiming = 'Please choose a preferred class timing.';
      }
    }

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleNext = () => {
    if (step === 1 && validateStep(1)) {
      setStep(2);
      scrollFormIntoView();
    } else if (step === 2 && validateStep(2)) {
      setStep(3);
      scrollFormIntoView();
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (step < 3) {
      handleNext();
      return;
    }
    setSubmitError('');
    if (!validateStep(1)) {
      setStep(1);
      scrollFormIntoView();
      return;
    }
    if (!validateStep(2)) {
      setStep(2);
      scrollFormIntoView();
      return;
    }

    setSubmitting(true);
    try {
      const created = await submitAdmission({
        fullName: form.fullName.trim(),
        fatherName: form.fatherName.trim(),
        whatsappNumber: form.whatsappNumber.trim(),
        email: form.email.trim(),
        city: form.city.trim(),
        courseId: form.courseId,
        educationQualification: form.educationQualification,
        preferredTiming: form.preferredTiming,
        studyMode: form.studyMode,
        additionalMessage: form.additionalMessage.trim(),
      });
      setSubmittedRecord(created);
      scrollFormIntoView();
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : 'Could not submit application. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const resetForm = () => {
    setSubmittedRecord(null);
    setStep(1);
    setErrors({});
    setForm({
      fullName: '',
      fatherName: '',
      whatsappNumber: '',
      email: '',
      city: '',
      courseId: publishedCourses[0]?.id || '',
      educationQualification: '',
      preferredTiming: TIMING_OPTIONS[2],
      studyMode: 'Physical',
      additionalMessage: '',
    });
    scrollFormIntoView();
  };

  const selectedCourseObj = publishedCourses.find((c) => c.id === form.courseId);

  if (!controls.showAdmissionForm || !siteSettings.admissionsOpen) {
    return (
      <div className="bg-white dark:bg-[#0B1320] min-h-[75vh] transition-colors">
        <PageHeader
          eyebrow="Online Admission"
          title={`Admissions at ${siteSettings.academyName}`}
          description="Online admission applications and batch registrations."
        />
        <section className="max-w-2xl mx-auto px-4 sm:px-6 py-16">
          <div className="rounded-3xl bg-[#F5F9FD] dark:bg-[#111C2E] border border-[#DCEBFA] dark:border-[#243652] p-8 sm:p-10 text-center space-y-4">
            <h2 className="font-display font-bold text-2xl text-[#173B63] dark:text-white">
              Online Admission Form Is Currently Closed
            </h2>
            <p className="text-sm text-[#173B63]/75 dark:text-slate-300 leading-relaxed">
              The administrator has temporarily paused online admission submissions. Please check back soon or reach out to our team for upcoming batch dates.
            </p>
            <div className="pt-2 flex flex-wrap items-center justify-center gap-3">
              <Link
                to="/"
                className="px-5 py-2.5 rounded-xl bg-[#1677D2] text-white text-sm font-semibold hover:bg-[#1362B0]"
              >
                Return Home
              </Link>
              {controls.showContactSection && (
                <Link
                  to="/contact"
                  className="px-5 py-2.5 rounded-xl bg-white dark:bg-[#17263D] border border-[#DCEBFA] dark:border-[#2B4163] text-[#173B63] dark:text-slate-100 text-sm font-semibold hover:bg-[#EAF5FF] dark:hover:bg-[#1E3352]"
                >
                  Contact Team
                </Link>
              )}
            </div>
          </div>
        </section>
      </div>
    );
  }

  return (
    <div className="bg-white dark:bg-[#0B1320] min-h-[80vh] transition-colors">
      <PageHeader
        eyebrow="Online Admission"
        title="Apply for Admission at PMS Academy"
        description="Complete the 3-step admission form below to preview your application details and reserve your preferred batch timing."
      />

      <section ref={formContainerRef} className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-12 scroll-mt-20">
        {submittedRecord ? (
          <div className="rounded-3xl bg-white dark:bg-[#111C2E] border border-[#DCEBFA] dark:border-[#243652] p-8 sm:p-10 shadow-sm space-y-6">
            <div className="flex items-start gap-4">
              <div className="w-12 h-12 rounded-2xl bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800/70 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
                <CheckCircle2 className="w-6 h-6" />
              </div>
              <div>
                <p className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">Application Submitted Successfully</p>
                <h2 className="font-display font-bold text-2xl text-[#173B63] dark:text-white mt-1">
                  Thank You, {submittedRecord.fullName}
                </h2>
                <p className="text-sm text-[#173B63]/75 dark:text-slate-300 mt-1">
                  Reference ID:{' '}
                  <span className="font-mono font-semibold text-[#1677D2] dark:text-[#69B7F7] tabular-nums">
                    {submittedRecord.referenceCode}
                  </span>
                </p>
              </div>
            </div>

            <div className="rounded-2xl bg-[#F5F9FD] dark:bg-[#0E1829] border border-[#DCEBFA] dark:border-[#243652] p-5 grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
              <div>
                <p className="text-xs text-[#173B63]/65 dark:text-slate-400">Course Selected</p>
                <p className="font-semibold text-[#173B63] dark:text-white mt-0.5">{submittedRecord.courseTitle}</p>
              </div>
              <div>
                <p className="text-xs text-[#173B63]/65 dark:text-slate-400">Class Mode & Timing</p>
                <p className="font-semibold text-[#173B63] dark:text-white mt-0.5">
                  {submittedRecord.studyMode} · {submittedRecord.preferredTiming}
                </p>
              </div>
              <div>
                <p className="text-xs text-[#173B63]/65 dark:text-slate-400">WhatsApp Contact</p>
                <p className="font-semibold text-[#173B63] dark:text-white mt-0.5 tabular-nums">
                  {submittedRecord.whatsappNumber}
                </p>
              </div>
              <div>
                <p className="text-xs text-[#173B63]/65 dark:text-slate-400">City</p>
                <p className="font-semibold text-[#173B63] dark:text-white mt-0.5">{submittedRecord.city}</p>
              </div>
            </div>

            <div className="rounded-xl bg-[#EAF5FF] dark:bg-[#172C49] border border-[#CFE3F8] dark:border-[#2B4163] p-4 flex items-start gap-3 text-xs sm:text-sm text-[#173B63] dark:text-slate-200">
              <Info className="w-4 h-4 text-[#1677D2] dark:text-[#69B7F7] shrink-0 mt-0.5" />
              <p>
                Your application has been recorded with PMS Academy Admissions. Save your Reference ID above—our admissions coordinator will contact you via WhatsApp or phone to confirm your batch schedule.
              </p>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
              <button
                type="button"
                onClick={resetForm}
                className="px-5 py-2.5 rounded-xl bg-[#F5F9FD] dark:bg-[#17263D] border border-[#DCEBFA] dark:border-[#2B4163] text-sm font-semibold text-[#173B63] dark:text-slate-100 hover:bg-[#EAF5FF] dark:hover:bg-[#1E3352]"
              >
                Submit Another Application
              </button>
              <Link
                to="/courses"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#1677D2] text-white text-sm font-semibold hover:bg-[#1362B0]"
              >
                Explore Courses
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>
        ) : (
          <div className="rounded-3xl bg-white dark:bg-[#111C2E] border border-[#DCEBFA] dark:border-[#243652] p-6 sm:p-9 shadow-sm">
            {/* Progress Indicator */}
            <div className="mb-8" aria-label="Admission form progress">
              <div className="flex items-center justify-between gap-2 text-[11px] sm:text-xs font-semibold mb-3">
                <span className={step >= 1 ? 'text-[#1677D2] dark:text-[#69B7F7]' : 'text-[#173B63]/50 dark:text-slate-500'}>
                  01. Personal Details
                </span>
                <span className={step >= 2 ? 'text-[#1677D2] dark:text-[#69B7F7]' : 'text-[#173B63]/50 dark:text-slate-500'}>
                  02. Course & Timing
                </span>
                <span className={step >= 3 ? 'text-[#1677D2] dark:text-[#69B7F7]' : 'text-[#173B63]/50 dark:text-slate-500'}>
                  03. Review & Submit
                </span>
              </div>
              <div className="h-2 rounded-full bg-[#EAF5FF] dark:bg-[#17263D] overflow-hidden">
                <div
                  className="h-full bg-[#1677D2] transition-all duration-200 rounded-full"
                  style={{ width: step === 1 ? '33.3%' : step === 2 ? '66.6%' : '100%' }}
                />
              </div>
            </div>

            <form onSubmit={handleSubmit} noValidate className="space-y-6">
              {step === 1 && (
                <div className="space-y-5">
                  <h2 className="font-display font-bold text-xl text-[#173B63] dark:text-white">
                    Personal & Contact Information
                  </h2>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label htmlFor="adm-fullname" className="block text-sm font-semibold text-[#173B63] dark:text-slate-200 mb-1.5">
                        Full Name *
                      </label>
                      <input
                        id="adm-fullname"
                        type="text"
                        value={form.fullName}
                        onChange={(e) => updateField('fullName', e.target.value)}
                        placeholder="Enter your full name"
                        className="w-full px-3.5 py-2.5 rounded-xl bg-[#F5F9FD] dark:bg-[#0E1829] border border-[#DCEBFA] dark:border-[#2B4163] text-sm text-[#173B63] dark:text-slate-100 dark:placeholder:text-slate-500 focus:bg-white dark:focus:bg-[#132035] focus:border-[#1677D2] focus:outline-none"
                      />
                      {errors.fullName && (
                        <p className="text-xs text-red-600 dark:text-red-400 mt-1">{errors.fullName}</p>
                      )}
                    </div>

                    <div>
                      <label htmlFor="adm-fathername" className="block text-sm font-semibold text-[#173B63] dark:text-slate-200 mb-1.5">
                        Father’s Name *
                      </label>
                      <input
                        id="adm-fathername"
                        type="text"
                        value={form.fatherName}
                        onChange={(e) => updateField('fatherName', e.target.value)}
                        placeholder="Enter father's name"
                        className="w-full px-3.5 py-2.5 rounded-xl bg-[#F5F9FD] dark:bg-[#0E1829] border border-[#DCEBFA] dark:border-[#2B4163] text-sm text-[#173B63] dark:text-slate-100 dark:placeholder:text-slate-500 focus:bg-white dark:focus:bg-[#132035] focus:border-[#1677D2] focus:outline-none"
                      />
                      {errors.fatherName && (
                        <p className="text-xs text-red-600 dark:text-red-400 mt-1">{errors.fatherName}</p>
                      )}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label htmlFor="adm-whatsapp" className="block text-sm font-semibold text-[#173B63] dark:text-slate-200 mb-1.5">
                        WhatsApp Number *
                      </label>
                      <input
                        id="adm-whatsapp"
                        type="tel"
                        value={form.whatsappNumber}
                        onChange={(e) => updateField('whatsappNumber', e.target.value)}
                        placeholder="e.g., +92 300 0000000"
                        className="w-full px-3.5 py-2.5 rounded-xl bg-[#F5F9FD] dark:bg-[#0E1829] border border-[#DCEBFA] dark:border-[#2B4163] text-sm text-[#173B63] dark:text-slate-100 dark:placeholder:text-slate-500 focus:bg-white dark:focus:bg-[#132035] focus:border-[#1677D2] focus:outline-none"
                      />
                      {errors.whatsappNumber && (
                        <p className="text-xs text-red-600 dark:text-red-400 mt-1">{errors.whatsappNumber}</p>
                      )}
                    </div>

                    <div>
                      <label htmlFor="adm-email" className="block text-sm font-semibold text-[#173B63] dark:text-slate-200 mb-1.5">
                        Email Address *
                      </label>
                      <input
                        id="adm-email"
                        type="email"
                        value={form.email}
                        onChange={(e) => updateField('email', e.target.value)}
                        placeholder="you@example.com"
                        className="w-full px-3.5 py-2.5 rounded-xl bg-[#F5F9FD] dark:bg-[#0E1829] border border-[#DCEBFA] dark:border-[#2B4163] text-sm text-[#173B63] dark:text-slate-100 dark:placeholder:text-slate-500 focus:bg-white dark:focus:bg-[#132035] focus:border-[#1677D2] focus:outline-none"
                      />
                      {errors.email && (
                        <p className="text-xs text-red-600 dark:text-red-400 mt-1">{errors.email}</p>
                      )}
                    </div>
                  </div>

                  <div>
                    <label htmlFor="adm-city" className="block text-sm font-semibold text-[#173B63] dark:text-slate-200 mb-1.5">
                      City *
                    </label>
                    <input
                      id="adm-city"
                      type="text"
                      value={form.city}
                      onChange={(e) => updateField('city', e.target.value)}
                      placeholder="e.g., Peshawar, Islamabad, Lahore"
                      className="w-full px-3.5 py-2.5 rounded-xl bg-[#F5F9FD] dark:bg-[#0E1829] border border-[#DCEBFA] dark:border-[#2B4163] text-sm text-[#173B63] dark:text-slate-100 dark:placeholder:text-slate-500 focus:bg-white dark:focus:bg-[#132035] focus:border-[#1677D2] focus:outline-none"
                    />
                    {errors.city && <p className="text-xs text-red-600 dark:text-red-400 mt-1">{errors.city}</p>}
                  </div>
                </div>
              )}

              {step === 2 && (
                <div className="space-y-5">
                  <h2 className="font-display font-bold text-xl text-[#173B63] dark:text-white">
                    Course & Class Preferences
                  </h2>

                  <div>
                    <label htmlFor="adm-course" className="block text-sm font-semibold text-[#173B63] dark:text-slate-200 mb-1.5">
                      Course Selection *
                    </label>
                    <select
                      id="adm-course"
                      value={form.courseId}
                      onChange={(e) => updateField('courseId', e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl bg-[#F5F9FD] dark:bg-[#0E1829] border border-[#DCEBFA] dark:border-[#2B4163] text-sm text-[#173B63] dark:text-slate-100 focus:bg-white dark:focus:bg-[#132035] focus:border-[#1677D2] focus:outline-none"
                    >
                      <option value="">Select a course</option>
                      {publishedCourses.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.title} ({c.duration} · {c.fee})
                        </option>
                      ))}
                    </select>
                    {errors.courseId && (
                      <p className="text-xs text-red-600 dark:text-red-400 mt-1">{errors.courseId}</p>
                    )}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label htmlFor="adm-education" className="block text-sm font-semibold text-[#173B63] dark:text-slate-200 mb-1.5">
                        Education Qualification *
                      </label>
                      <select
                        id="adm-education"
                        value={form.educationQualification}
                        onChange={(e) => updateField('educationQualification', e.target.value)}
                        className="w-full px-3.5 py-2.5 rounded-xl bg-[#F5F9FD] dark:bg-[#0E1829] border border-[#DCEBFA] dark:border-[#2B4163] text-sm text-[#173B63] dark:text-slate-100 focus:bg-white dark:focus:bg-[#132035] focus:border-[#1677D2] focus:outline-none"
                      >
                        <option value="">Select qualification</option>
                        {QUALIFICATION_OPTIONS.map((q) => (
                          <option key={q} value={q}>
                            {q}
                          </option>
                        ))}
                      </select>
                      {errors.educationQualification && (
                        <p className="text-xs text-red-600 dark:text-red-400 mt-1">{errors.educationQualification}</p>
                      )}
                    </div>

                    <div>
                      <label htmlFor="adm-timing" className="block text-sm font-semibold text-[#173B63] dark:text-slate-200 mb-1.5">
                        Preferred Class Timing *
                      </label>
                      <select
                        id="adm-timing"
                        value={form.preferredTiming}
                        onChange={(e) => updateField('preferredTiming', e.target.value)}
                        className="w-full px-3.5 py-2.5 rounded-xl bg-[#F5F9FD] dark:bg-[#0E1829] border border-[#DCEBFA] dark:border-[#2B4163] text-sm text-[#173B63] dark:text-slate-100 focus:bg-white dark:focus:bg-[#132035] focus:border-[#1677D2] focus:outline-none"
                      >
                        {TIMING_OPTIONS.map((timing) => (
                          <option key={timing} value={timing}>
                            {timing}
                          </option>
                        ))}
                      </select>
                      {errors.preferredTiming && (
                        <p className="text-xs text-red-600 dark:text-red-400 mt-1">{errors.preferredTiming}</p>
                      )}
                    </div>
                  </div>

                  <div>
                    <span className="block text-sm font-semibold text-[#173B63] dark:text-slate-200 mb-2">
                      Online or Physical Classes *
                    </span>
                    <div className="grid grid-cols-2 gap-3">
                      {(['Physical', 'Online'] as const).map((mode) => {
                        const active = form.studyMode === mode;
                        return (
                          <button
                            key={mode}
                            type="button"
                            onClick={() => updateField('studyMode', mode)}
                            className={`py-3 px-4 rounded-xl border text-sm font-semibold transition-colors ${
                              active
                                ? 'bg-[#1677D2] text-white border-[#1677D2]'
                                : 'bg-[#F5F9FD] dark:bg-[#17263D] text-[#173B63] dark:text-slate-200 border-[#DCEBFA] dark:border-[#2B4163] hover:bg-[#EAF5FF] dark:hover:bg-[#1E3352]'
                            }`}
                          >
                            {mode === 'Physical' ? 'Physical (On-Campus)' : 'Online (Live Classes)'}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}

              {step === 3 && (
                <div className="space-y-5">
                  <h2 className="font-display font-bold text-xl text-[#173B63] dark:text-white">
                    Additional Message & Final Review
                  </h2>

                  <div>
                    <label htmlFor="adm-message" className="block text-sm font-semibold text-[#173B63] dark:text-slate-200 mb-1.5">
                      Additional Message (Optional)
                    </label>
                    <textarea
                      id="adm-message"
                      rows={3}
                      value={form.additionalMessage}
                      onChange={(e) => updateField('additionalMessage', e.target.value)}
                      placeholder="Any questions, prior learning background, or batch notes..."
                      className="w-full px-3.5 py-2.5 rounded-xl bg-[#F5F9FD] dark:bg-[#0E1829] border border-[#DCEBFA] dark:border-[#2B4163] text-sm text-[#173B63] dark:text-slate-100 dark:placeholder:text-slate-500 focus:bg-white dark:focus:bg-[#132035] focus:border-[#1677D2] focus:outline-none resize-y"
                    />
                  </div>

                  <div className="rounded-2xl bg-[#F5F9FD] dark:bg-[#0E1829] border border-[#DCEBFA] dark:border-[#243652] p-5 space-y-3 text-sm">
                    <p className="font-display font-bold text-sm text-[#173B63] dark:text-white">
                      Application Summary
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs sm:text-sm">
                      <div>
                        <span className="text-[#173B63]/65 dark:text-slate-400">Applicant:</span>{' '}
                        <span className="font-semibold text-[#173B63] dark:text-white">{form.fullName}</span>
                      </div>
                      <div>
                        <span className="text-[#173B63]/65 dark:text-slate-400">Father’s Name:</span>{' '}
                        <span className="font-semibold text-[#173B63] dark:text-white">{form.fatherName}</span>
                      </div>
                      <div>
                        <span className="text-[#173B63]/65 dark:text-slate-400">WhatsApp:</span>{' '}
                        <span className="font-semibold text-[#173B63] dark:text-white tabular-nums">{form.whatsappNumber}</span>
                      </div>
                      <div>
                        <span className="text-[#173B63]/65 dark:text-slate-400">Email:</span>{' '}
                        <span className="font-semibold text-[#173B63] dark:text-white break-all">{form.email}</span>
                      </div>
                      <div>
                        <span className="text-[#173B63]/65 dark:text-slate-400">Course:</span>{' '}
                        <span className="font-semibold text-[#1677D2] dark:text-[#69B7F7]">
                          {selectedCourseObj?.title || 'Selected Course'}
                        </span>
                      </div>
                      <div>
                        <span className="text-[#173B63]/65 dark:text-slate-400">Mode & Timing:</span>{' '}
                        <span className="font-semibold text-[#173B63] dark:text-white">
                          {form.studyMode} · {form.preferredTiming}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {submitError && (
                <div role="alert" className="rounded-xl bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-800/70 p-3.5 text-sm text-red-800 dark:text-red-200">
                  {submitError}
                </div>
              )}

              {/* Step Controls */}
              <div className="pt-4 border-t border-[#EAF5FF] dark:border-[#1E2E47] flex items-center justify-between gap-4">
                {step > 1 ? (
                  <button
                    type="button"
                    onClick={() => setStep((prev) => (prev === 3 ? 2 : 1))}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#F5F9FD] dark:bg-[#17263D] border border-[#DCEBFA] dark:border-[#2B4163] text-sm font-semibold text-[#173B63] dark:text-slate-100 hover:bg-[#EAF5FF] dark:hover:bg-[#1E3352] transition-colors"
                  >
                    <ArrowLeft className="w-4 h-4" />
                    Previous
                  </button>
                ) : (
                  <div />
                )}

                {step < 3 ? (
                  <button
                    type="button"
                    onClick={handleNext}
                    className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-[#1677D2] text-white text-sm font-semibold hover:bg-[#1362B0] transition-colors"
                  >
                    Next Step
                    <ArrowRight className="w-4 h-4" />
                  </button>
                ) : (
                  <button
                    type="submit"
                    disabled={submitting}
                    className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#1677D2] text-white text-sm font-semibold hover:bg-[#1362B0] disabled:opacity-60 transition-colors"
                  >
                    {submitting ? 'Submitting...' : 'Submit Application'}
                    <CheckCircle2 className="w-4 h-4" />
                  </button>
                )}
              </div>
            </form>
          </div>
        )}
      </section>
    </div>
  );
}
