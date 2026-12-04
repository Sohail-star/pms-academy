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
  const { courses, submitAdmission } = useAcademy();
  const [searchParams] = useSearchParams();
  const formContainerRef = useRef<HTMLDivElement | null>(null);
  const publishedCourses = useMemo(() => courses.filter((c) => c.published), [courses]);

  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [errors, setErrors] = useState<Partial<Record<keyof FormState, string>>>({});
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

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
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

    const selectedCourse = courses.find((c) => c.id === form.courseId);
    const created = submitAdmission({
      fullName: form.fullName.trim(),
      fatherName: form.fatherName.trim(),
      whatsappNumber: form.whatsappNumber.trim(),
      email: form.email.trim(),
      city: form.city.trim(),
      courseId: form.courseId,
      courseTitle: selectedCourse?.title || 'Selected Program',
      educationQualification: form.educationQualification,
      preferredTiming: form.preferredTiming,
      studyMode: form.studyMode,
      additionalMessage: form.additionalMessage.trim(),
    });
    setSubmittedRecord(created);
    scrollFormIntoView();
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

  const selectedCourseObj = courses.find((c) => c.id === form.courseId);

  return (
    <div className="bg-white min-h-[80vh]">
      <PageHeader
        eyebrow="Online Admission"
        title="Apply for Admission at PMS Academy"
        description="Complete the 3-step admission form below to preview your application details and reserve your preferred batch timing."
      />

      <section ref={formContainerRef} className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-12 scroll-mt-20">
        {submittedRecord ? (
          <div className="rounded-3xl bg-white border border-[#DCEBFA] p-8 sm:p-10 shadow-sm space-y-6">
            <div className="flex items-start gap-4">
              <div className="w-12 h-12 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-600 flex items-center justify-center shrink-0">
                <CheckCircle2 className="w-6 h-6" />
              </div>
              <div>
                <p className="text-xs font-semibold text-emerald-700">Application Preview Submitted</p>
                <h2 className="font-display font-bold text-2xl text-[#173B63] mt-1">
                  Thank You, {submittedRecord.fullName}
                </h2>
                <p className="text-sm text-[#173B63]/75 mt-1">
                  Reference ID:{' '}
                  <span className="font-mono font-semibold text-[#1677D2] tabular-nums">
                    {submittedRecord.referenceCode}
                  </span>
                </p>
              </div>
            </div>

            <div className="rounded-2xl bg-[#F5F9FD] border border-[#DCEBFA] p-5 grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
              <div>
                <p className="text-xs text-[#173B63]/65">Course Selected</p>
                <p className="font-semibold text-[#173B63] mt-0.5">{submittedRecord.courseTitle}</p>
              </div>
              <div>
                <p className="text-xs text-[#173B63]/65">Class Mode & Timing</p>
                <p className="font-semibold text-[#173B63] mt-0.5">
                  {submittedRecord.studyMode} · {submittedRecord.preferredTiming}
                </p>
              </div>
              <div>
                <p className="text-xs text-[#173B63]/65">WhatsApp Contact</p>
                <p className="font-semibold text-[#173B63] mt-0.5 tabular-nums">
                  {submittedRecord.whatsappNumber}
                </p>
              </div>
              <div>
                <p className="text-xs text-[#173B63]/65">City</p>
                <p className="font-semibold text-[#173B63] mt-0.5">{submittedRecord.city}</p>
              </div>
            </div>

            <div className="rounded-xl bg-[#EAF5FF] border border-[#CFE3F8] p-4 flex items-start gap-3 text-xs sm:text-sm text-[#173B63]">
              <Info className="w-4 h-4 text-[#1677D2] shrink-0 mt-0.5" />
              <p>
                Frontend demonstration note: This application is simulated locally in your browser session (and visible in the <Link to="/admin" className="font-semibold text-[#1677D2] underline">Admin UI Preview</Link>). No data was transmitted to an external server.
              </p>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
              <button
                type="button"
                onClick={resetForm}
                className="px-5 py-2.5 rounded-xl bg-[#F5F9FD] border border-[#DCEBFA] text-sm font-semibold text-[#173B63] hover:bg-[#EAF5FF]"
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
          <div className="rounded-3xl bg-white border border-[#DCEBFA] p-6 sm:p-9 shadow-sm">
            {/* Progress Indicator */}
            <div className="mb-8" aria-label="Admission form progress">
              <div className="flex items-center justify-between text-xs font-semibold mb-3">
                <span className={step >= 1 ? 'text-[#1677D2]' : 'text-[#173B63]/50'}>
                  01. Personal Details
                </span>
                <span className={step >= 2 ? 'text-[#1677D2]' : 'text-[#173B63]/50'}>
                  02. Course & Timing
                </span>
                <span className={step >= 3 ? 'text-[#1677D2]' : 'text-[#173B63]/50'}>
                  03. Review & Submit
                </span>
              </div>
              <div className="h-2 rounded-full bg-[#EAF5FF] overflow-hidden">
                <div
                  className="h-full bg-[#1677D2] transition-all duration-200 rounded-full"
                  style={{ width: step === 1 ? '33.3%' : step === 2 ? '66.6%' : '100%' }}
                />
              </div>
            </div>

            <form onSubmit={handleSubmit} noValidate className="space-y-6">
              {step === 1 && (
                <div className="space-y-5">
                  <h2 className="font-display font-bold text-xl text-[#173B63]">
                    Personal & Contact Information
                  </h2>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label htmlFor="adm-fullname" className="block text-sm font-semibold text-[#173B63] mb-1.5">
                        Full Name *
                      </label>
                      <input
                        id="adm-fullname"
                        type="text"
                        value={form.fullName}
                        onChange={(e) => updateField('fullName', e.target.value)}
                        placeholder="Enter your full name"
                        className="w-full px-3.5 py-2.5 rounded-xl bg-[#F5F9FD] border border-[#DCEBFA] text-sm text-[#173B63] focus:bg-white focus:border-[#1677D2] focus:outline-none"
                      />
                      {errors.fullName && (
                        <p className="text-xs text-red-600 mt-1">{errors.fullName}</p>
                      )}
                    </div>

                    <div>
                      <label htmlFor="adm-fathername" className="block text-sm font-semibold text-[#173B63] mb-1.5">
                        Father’s Name *
                      </label>
                      <input
                        id="adm-fathername"
                        type="text"
                        value={form.fatherName}
                        onChange={(e) => updateField('fatherName', e.target.value)}
                        placeholder="Enter father's name"
                        className="w-full px-3.5 py-2.5 rounded-xl bg-[#F5F9FD] border border-[#DCEBFA] text-sm text-[#173B63] focus:bg-white focus:border-[#1677D2] focus:outline-none"
                      />
                      {errors.fatherName && (
                        <p className="text-xs text-red-600 mt-1">{errors.fatherName}</p>
                      )}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label htmlFor="adm-whatsapp" className="block text-sm font-semibold text-[#173B63] mb-1.5">
                        WhatsApp Number *
                      </label>
                      <input
                        id="adm-whatsapp"
                        type="tel"
                        value={form.whatsappNumber}
                        onChange={(e) => updateField('whatsappNumber', e.target.value)}
                        placeholder="e.g., +92 300 0000000"
                        className="w-full px-3.5 py-2.5 rounded-xl bg-[#F5F9FD] border border-[#DCEBFA] text-sm text-[#173B63] focus:bg-white focus:border-[#1677D2] focus:outline-none"
                      />
                      {errors.whatsappNumber && (
                        <p className="text-xs text-red-600 mt-1">{errors.whatsappNumber}</p>
                      )}
                    </div>

                    <div>
                      <label htmlFor="adm-email" className="block text-sm font-semibold text-[#173B63] mb-1.5">
                        Email Address *
                      </label>
                      <input
                        id="adm-email"
                        type="email"
                        value={form.email}
                        onChange={(e) => updateField('email', e.target.value)}
                        placeholder="you@example.com"
                        className="w-full px-3.5 py-2.5 rounded-xl bg-[#F5F9FD] border border-[#DCEBFA] text-sm text-[#173B63] focus:bg-white focus:border-[#1677D2] focus:outline-none"
                      />
                      {errors.email && (
                        <p className="text-xs text-red-600 mt-1">{errors.email}</p>
                      )}
                    </div>
                  </div>

                  <div>
                    <label htmlFor="adm-city" className="block text-sm font-semibold text-[#173B63] mb-1.5">
                      City *
                    </label>
                    <input
                      id="adm-city"
                      type="text"
                      value={form.city}
                      onChange={(e) => updateField('city', e.target.value)}
                      placeholder="e.g., Peshawar, Islamabad, Lahore"
                      className="w-full px-3.5 py-2.5 rounded-xl bg-[#F5F9FD] border border-[#DCEBFA] text-sm text-[#173B63] focus:bg-white focus:border-[#1677D2] focus:outline-none"
                    />
                    {errors.city && <p className="text-xs text-red-600 mt-1">{errors.city}</p>}
                  </div>
                </div>
              )}

              {step === 2 && (
                <div className="space-y-5">
                  <h2 className="font-display font-bold text-xl text-[#173B63]">
                    Course & Class Preferences
                  </h2>

                  <div>
                    <label htmlFor="adm-course" className="block text-sm font-semibold text-[#173B63] mb-1.5">
                      Course Selection *
                    </label>
                    <select
                      id="adm-course"
                      value={form.courseId}
                      onChange={(e) => updateField('courseId', e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl bg-[#F5F9FD] border border-[#DCEBFA] text-sm text-[#173B63] focus:bg-white focus:border-[#1677D2] focus:outline-none"
                    >
                      <option value="">Select a course</option>
                      {publishedCourses.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.title} ({c.duration} · {c.fee})
                        </option>
                      ))}
                    </select>
                    {errors.courseId && (
                      <p className="text-xs text-red-600 mt-1">{errors.courseId}</p>
                    )}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label htmlFor="adm-education" className="block text-sm font-semibold text-[#173B63] mb-1.5">
                        Education Qualification *
                      </label>
                      <select
                        id="adm-education"
                        value={form.educationQualification}
                        onChange={(e) => updateField('educationQualification', e.target.value)}
                        className="w-full px-3.5 py-2.5 rounded-xl bg-[#F5F9FD] border border-[#DCEBFA] text-sm text-[#173B63] focus:bg-white focus:border-[#1677D2] focus:outline-none"
                      >
                        <option value="">Select qualification</option>
                        {QUALIFICATION_OPTIONS.map((q) => (
                          <option key={q} value={q}>
                            {q}
                          </option>
                        ))}
                      </select>
                      {errors.educationQualification && (
                        <p className="text-xs text-red-600 mt-1">{errors.educationQualification}</p>
                      )}
                    </div>

                    <div>
                      <label htmlFor="adm-timing" className="block text-sm font-semibold text-[#173B63] mb-1.5">
                        Preferred Class Timing *
                      </label>
                      <select
                        id="adm-timing"
                        value={form.preferredTiming}
                        onChange={(e) => updateField('preferredTiming', e.target.value)}
                        className="w-full px-3.5 py-2.5 rounded-xl bg-[#F5F9FD] border border-[#DCEBFA] text-sm text-[#173B63] focus:bg-white focus:border-[#1677D2] focus:outline-none"
                      >
                        {TIMING_OPTIONS.map((timing) => (
                          <option key={timing} value={timing}>
                            {timing}
                          </option>
                        ))}
                      </select>
                      {errors.preferredTiming && (
                        <p className="text-xs text-red-600 mt-1">{errors.preferredTiming}</p>
                      )}
                    </div>
                  </div>

                  <div>
                    <span className="block text-sm font-semibold text-[#173B63] mb-2">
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
                                : 'bg-[#F5F9FD] text-[#173B63] border-[#DCEBFA] hover:bg-[#EAF5FF]'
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
                  <h2 className="font-display font-bold text-xl text-[#173B63]">
                    Additional Message & Final Review
                  </h2>

                  <div>
                    <label htmlFor="adm-message" className="block text-sm font-semibold text-[#173B63] mb-1.5">
                      Additional Message (Optional)
                    </label>
                    <textarea
                      id="adm-message"
                      rows={3}
                      value={form.additionalMessage}
                      onChange={(e) => updateField('additionalMessage', e.target.value)}
                      placeholder="Any questions, prior learning background, or batch notes..."
                      className="w-full px-3.5 py-2.5 rounded-xl bg-[#F5F9FD] border border-[#DCEBFA] text-sm text-[#173B63] focus:bg-white focus:border-[#1677D2] focus:outline-none resize-y"
                    />
                  </div>

                  <div className="rounded-2xl bg-[#F5F9FD] border border-[#DCEBFA] p-5 space-y-3 text-sm">
                    <p className="font-display font-bold text-sm text-[#173B63]">
                      Application Summary
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs sm:text-sm">
                      <div>
                        <span className="text-[#173B63]/65">Applicant:</span>{' '}
                        <span className="font-semibold text-[#173B63]">{form.fullName}</span>
                      </div>
                      <div>
                        <span className="text-[#173B63]/65">Father’s Name:</span>{' '}
                        <span className="font-semibold text-[#173B63]">{form.fatherName}</span>
                      </div>
                      <div>
                        <span className="text-[#173B63]/65">WhatsApp:</span>{' '}
                        <span className="font-semibold text-[#173B63] tabular-nums">{form.whatsappNumber}</span>
                      </div>
                      <div>
                        <span className="text-[#173B63]/65">Email:</span>{' '}
                        <span className="font-semibold text-[#173B63]">{form.email}</span>
                      </div>
                      <div>
                        <span className="text-[#173B63]/65">Course:</span>{' '}
                        <span className="font-semibold text-[#1677D2]">
                          {selectedCourseObj?.title || 'Selected Course'}
                        </span>
                      </div>
                      <div>
                        <span className="text-[#173B63]/65">Mode & Timing:</span>{' '}
                        <span className="font-semibold text-[#173B63]">
                          {form.studyMode} · {form.preferredTiming}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Step Controls */}
              <div className="pt-4 border-t border-[#EAF5FF] flex items-center justify-between gap-4">
                {step > 1 ? (
                  <button
                    type="button"
                    onClick={() => setStep((prev) => (prev === 3 ? 2 : 1))}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#F5F9FD] border border-[#DCEBFA] text-sm font-semibold text-[#173B63] hover:bg-[#EAF5FF] transition-colors"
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
                    className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#1677D2] text-white text-sm font-semibold hover:bg-[#1362B0] transition-colors"
                  >
                    Submit Application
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
