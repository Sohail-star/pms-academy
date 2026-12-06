import { ArrowLeft, CheckCircle2, Eye, EyeOff, Lock, Mail, ShieldCheck } from 'lucide-react';
import { FormEvent, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AcademyLogo } from '../components/AcademyVisuals';
import { ThemeToggleSwitch } from '../components/ThemeToggleSwitch';
import { useAcademy } from '../context/AcademyContext';
import { ApiError, apiRequest } from '../lib/api';

export function AdminLoginPage() {
  const navigate = useNavigate();
  const { siteSettings, checkAdminAuth, refreshAdminData } = useAcademy();

  const [checking, setChecking] = useState(true);
  const [setupRequired, setSetupRequired] = useState(false);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    let active = true;
    async function init() {
      try {
        const [authStatus, setupStatus] = await Promise.all([
          checkAdminAuth(),
          apiRequest<{ setupRequired: boolean }>('/api/admin/auth/setup-status'),
        ]);
        if (!active) return;
        if (authStatus.authenticated) {
          navigate('/admin', { replace: true });
          return;
        }
        setSetupRequired(Boolean(setupStatus.setupRequired));
      } catch {
        if (active) {
          setSetupRequired(false);
          setError('Unable to reach authentication service. Please refresh and try again.');
        }
      } finally {
        if (active) setChecking(false);
      }
    }
    void init();
    return () => {
      active = false;
    };
  }, [checkAdminAuth, navigate]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccessMessage('');

    const normalizedEmail = email.trim().toLowerCase();
    if (!normalizedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
      setError('Please enter a valid email address.');
      return;
    }

    if (setupRequired) {
      if (password.length < 8) {
        setError('Password must be at least 8 characters long.');
        return;
      }
      if (password !== confirmPassword) {
        setError('Passwords do not match.');
        return;
      }
    } else if (!password) {
      setError('Please enter your password.');
      return;
    }

    setSubmitting(true);
    try {
      if (setupRequired) {
        await apiRequest<{
          ok: boolean;
          setupRequired: boolean;
          email: string;
          message?: string;
        }>('/api/admin/auth/setup', {
          method: 'POST',
          body: { email: normalizedEmail, password },
        });

        setSetupRequired(false);
        setPassword('');
        setConfirmPassword('');
        setShowPassword(false);
        setEmail(normalizedEmail);
        await checkAdminAuth().catch(() => undefined);
        setSuccessMessage(
          'Super Admin account created and saved permanently. Initial setup is now disabled. Please sign in below.'
        );
      } else {
        await apiRequest('/api/admin/auth/login', {
          method: 'POST',
          body: { email: normalizedEmail, password },
        });
        await refreshAdminData();
        navigate('/admin', { replace: true });
      }
    } catch (err) {
      if (setupRequired && err instanceof ApiError && err.status === 403) {
        setSetupRequired(false);
        setPassword('');
        setConfirmPassword('');
        setShowPassword(false);
        setError('Super Admin account is already configured. Please sign in with your credentials.');
      } else {
        setError(err instanceof Error ? err.message : 'Authentication failed.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#EAF5FF] via-[#F5F9FD] to-white dark:from-[#0B1320] dark:via-[#0F1829] dark:to-[#111C2E] flex flex-col justify-center py-12 px-4 sm:px-6 lg:px-8 relative transition-colors">
      <div className="absolute top-4 right-4 sm:top-6 sm:right-8">
        <ThemeToggleSwitch compact />
      </div>

      <div className="max-w-md w-full mx-auto space-y-6">
        <div className="text-center space-y-3">
          <Link to="/" className="inline-flex items-center gap-2.5 bg-transparent">
            <AcademyLogo className="w-10 h-10 bg-transparent" logoUrl={siteSettings.logoUrl} />
            <span className="font-display font-bold text-2xl text-[#173B63] dark:text-slate-100">
              {siteSettings.academyName}
            </span>
          </Link>
          <p className="text-xs font-semibold text-[#1677D2] dark:text-[#69B7F7] uppercase tracking-wider">
            Authorized Super Admin Portal
          </p>
        </div>

        <div className="bg-white dark:bg-[#111C2E] rounded-3xl border border-[#DCEBFA] dark:border-[#243652] shadow-[0_20px_50px_-15px_rgba(23,59,99,0.12)] dark:shadow-none p-7 sm:p-9 space-y-6">
          {checking ? (
            <div className="py-10 text-center space-y-3">
              <div className="w-8 h-8 border-2 border-[#1677D2] border-t-transparent rounded-full animate-spin mx-auto" />
              <p className="text-sm text-[#173B63]/70 dark:text-slate-300">Verifying session...</p>
            </div>
          ) : (
            <>
              <div className="space-y-2">
                <div className="w-11 h-11 rounded-2xl bg-[#EAF5FF] dark:bg-[#182B47] text-[#1677D2] dark:text-[#69B7F7] flex items-center justify-center">
                  <ShieldCheck className="w-5 h-5" />
                </div>
                <h1 className="font-display font-bold text-2xl text-[#173B63] dark:text-slate-100">
                  {setupRequired ? 'Initialize Single Super Admin' : 'Super Admin Sign In'}
                </h1>
                <p className="text-sm text-[#173B63]/75 dark:text-slate-300 leading-relaxed">
                  {setupRequired
                    ? 'Create the sole authorized Super Admin account for PMS Academy. This one-time setup locks automatically once completed.'
                    : 'Sign in with your Super Admin credentials to access Website Controls, courses, admissions, reviews, and official settings.'}
                </p>
              </div>

              {successMessage && (
                <div
                  role="status"
                  className="rounded-xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800/70 p-3.5 text-sm text-emerald-800 dark:text-emerald-300 flex items-start gap-2.5"
                >
                  <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{successMessage}</span>
                </div>
              )}

              {error && (
                <div
                  role="alert"
                  className="rounded-xl bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-800/70 p-3.5 text-sm text-red-800 dark:text-red-300"
                >
                  {error}
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-4" noValidate>
                <div>
                  <label
                    htmlFor="admin-email"
                    className="block text-sm font-semibold text-[#173B63] dark:text-slate-200 mb-1.5"
                  >
                    Super Admin Email
                  </label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-[#173B63]/45 dark:text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      id="admin-email"
                      type="email"
                      autoComplete="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="admin@pmsacademy.com"
                      className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-[#F5F9FD] dark:bg-[#0E1829] border border-[#DCEBFA] dark:border-[#2B4163] text-sm text-[#173B63] dark:text-slate-100 placeholder:text-[#173B63]/45 dark:placeholder:text-slate-500 focus:bg-white dark:focus:bg-[#132035] focus:border-[#1677D2] dark:focus:border-[#69B7F7] focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="admin-password"
                    className="block text-sm font-semibold text-[#173B63] dark:text-slate-200 mb-1.5"
                  >
                    Password
                  </label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-[#173B63]/45 dark:text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      id="admin-password"
                      type={showPassword ? 'text' : 'password'}
                      autoComplete={setupRequired ? 'new-password' : 'current-password'}
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder={setupRequired ? 'Minimum 8 characters' : 'Enter your password'}
                      className="w-full pl-10 pr-11 py-2.5 rounded-xl bg-[#F5F9FD] dark:bg-[#0E1829] border border-[#DCEBFA] dark:border-[#2B4163] text-sm text-[#173B63] dark:text-slate-100 placeholder:text-[#173B63]/45 dark:placeholder:text-slate-500 focus:bg-white dark:focus:bg-[#132035] focus:border-[#1677D2] dark:focus:border-[#69B7F7] focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-[#173B63]/55 dark:text-slate-400 hover:text-[#173B63] dark:hover:text-slate-100"
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                {setupRequired && (
                  <div>
                    <label
                      htmlFor="admin-confirm-password"
                      className="block text-sm font-semibold text-[#173B63] dark:text-slate-200 mb-1.5"
                    >
                      Confirm Password
                    </label>
                    <div className="relative">
                      <Lock className="w-4 h-4 text-[#173B63]/45 dark:text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        id="admin-confirm-password"
                        type={showPassword ? 'text' : 'password'}
                        autoComplete="new-password"
                        required
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        placeholder="Re-enter password"
                        className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-[#F5F9FD] dark:bg-[#0E1829] border border-[#DCEBFA] dark:border-[#2B4163] text-sm text-[#173B63] dark:text-slate-100 placeholder:text-[#173B63]/45 dark:placeholder:text-slate-500 focus:bg-white dark:focus:bg-[#132035] focus:border-[#1677D2] dark:focus:border-[#69B7F7] focus:outline-none"
                      />
                    </div>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full py-3 px-5 rounded-xl bg-[#1677D2] text-white font-semibold text-sm hover:bg-[#1362B0] disabled:opacity-60 transition-colors shadow-sm"
                >
                  {submitting
                    ? setupRequired
                      ? 'Creating Super Admin...'
                      : 'Signing In...'
                    : setupRequired
                    ? 'Create Super Admin Account'
                    : 'Sign In to Super Admin Dashboard'}
                </button>
              </form>
            </>
          )}
        </div>

        <div className="text-center">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#173B63]/80 dark:text-slate-300 hover:text-[#1677D2] dark:hover:text-[#69B7F7]"
          >
            <ArrowLeft className="w-4 h-4" />
            Return to {siteSettings.academyName} Website
          </Link>
        </div>
      </div>
    </div>
  );
}
