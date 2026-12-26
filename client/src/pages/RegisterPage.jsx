import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, Lock, Mail, User, Briefcase, Eye, EyeOff, Layers } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { BrandLogo } from '../components/layout/BrandLogo';
import { Button } from '../components/ui/Button';
import { Field, Input } from '../components/ui/Input';

export function RegisterPage() {
  const { register, isSupabaseConfigured } = useApp();
  const navigate = useNavigate();

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [jobTitle, setJobTitle] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [confirmationSent, setConfirmationSent] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setConfirmationSent(false);

    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setSubmitting(true);
    try {
      const result = await register({ fullName, email, password, jobTitle });
      if (result.error) {
        setError(result.error);
        return;
      }
      if (result.needsConfirmation) {
        setConfirmationSent(true);
        return;
      }
      navigate('/dashboard', { replace: true });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col lg:flex-row">
      {/* Left informational SaaS panel */}
      <div className="hidden lg:flex lg:w-[44%] xl:w-[42%] flex-col justify-between bg-navy-900 text-white p-10 xl:p-14 border-r border-navy-800">
        <div>
          <div className="inline-flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-white text-navy-900">
              <Layers className="h-4.5 w-4.5 stroke-[2.2]" />
            </div>
            <span className="text-base font-bold tracking-tight">TaskFlow</span>
          </div>

          <h1 className="mt-12 text-3xl font-semibold tracking-tight leading-tight text-white">
            Bring projects, teams, and tasks into one calm workspace.
          </h1>
          <p className="mt-4 text-sm leading-relaxed text-slate-300 max-w-md">
            Create your TaskFlow profile to collaborate on group boards, track priorities and
            deadlines, and maintain clear accountability across sprints.
          </p>

          <div className="mt-10 rounded-xl border border-white/10 bg-white/5 p-5 space-y-2.5 max-w-sm">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-300">
              Included in every workspace
            </p>
            <ul className="space-y-2 text-sm text-slate-200">
              <li className="flex items-center gap-2">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                Unlimited group projects & boards
              </li>
              <li className="flex items-center gap-2">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                Drag-and-drop Kanban task tracking
              </li>
              <li className="flex items-center gap-2">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                Team member roles & assignments
              </li>
              <li className="flex items-center gap-2">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                Task comments, priorities & due dates
              </li>
            </ul>
          </div>
        </div>

        <p className="text-xs text-slate-400">
          TaskFlow · CodeAlpha Full Stack Development Project
        </p>
      </div>

      {/* Right form panel */}
      <div className="flex flex-1 flex-col items-center justify-center px-4 py-10 sm:px-8">
        <div className="w-full max-w-md">
          <div className="mb-8 lg:hidden">
            <BrandLogo />
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-6 sm:p-8 shadow-xs">
            <div className="mb-6">
              <h2 className="text-xl font-semibold tracking-tight text-navy-900">
                Create your account
              </h2>
              <p className="mt-1 text-sm text-slate-500">
                Get started with TaskFlow in under a minute.
              </p>
            </div>

            {error && (
              <div className="mb-4 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700">
                {error}
              </div>
            )}

            {confirmationSent && (
              <div className="mb-4 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2.5 text-xs font-medium text-emerald-800">
                Account created. Please check your email to confirm your address before signing in.
              </div>
            )}

            {!isSupabaseConfigured && (
              <div className="mb-4 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2.5 text-xs text-amber-800">
                <span className="font-semibold">Supabase key needed:</span> Add{' '}
                <code className="font-mono">VITE_SUPABASE_ANON_KEY</code> to{' '}
                <code className="font-mono">client/.env</code> and restart the dev server.
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <Field label="Full name" htmlFor="reg-name" required>
                <div className="relative">
                  <User className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <Input
                    id="reg-name"
                    type="text"
                    placeholder="e.g. Neha Kulkarni"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    className="pl-9"
                    autoComplete="name"
                    required
                  />
                </div>
              </Field>

              <Field label="Work email" htmlFor="reg-email" required>
                <div className="relative">
                  <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <Input
                    id="reg-email"
                    type="email"
                    placeholder="you@company.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="pl-9"
                    autoComplete="email"
                    required
                  />
                </div>
              </Field>

              <Field label="Role / Job title" htmlFor="reg-role" hint="Optional — shown to teammates">
                <div className="relative">
                  <Briefcase className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <Input
                    id="reg-role"
                    type="text"
                    placeholder="e.g. Full Stack Intern"
                    value={jobTitle}
                    onChange={(e) => setJobTitle(e.target.value)}
                    className="pl-9"
                  />
                </div>
              </Field>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <Field label="Password" htmlFor="reg-password" required>
                  <div className="relative">
                    <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <Input
                      id="reg-password"
                      type={showPassword ? 'text' : 'password'}
                      placeholder="Min 8 chars"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="pl-9 pr-8"
                      autoComplete="new-password"
                      required
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-0.5 text-slate-400 hover:text-slate-600 cursor-pointer"
                    >
                      {showPassword ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                    </button>
                  </div>
                </Field>

                <Field label="Confirm password" htmlFor="reg-confirm" required>
                  <Input
                    id="reg-confirm"
                    type={showPassword ? 'text' : 'password'}
                    placeholder="Repeat password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    autoComplete="new-password"
                    required
                  />
                </Field>
              </div>

              <Button type="submit" size="lg" className="w-full mt-2" disabled={submitting}>
                <span>{submitting ? 'Creating account...' : 'Create account'}</span>
                <ArrowRight className="h-4 w-4" />
              </Button>
            </form>

            <p className="mt-6 text-center text-sm text-slate-500">
              Already have an account?{' '}
              <Link
                to="/login"
                className="font-semibold text-navy-700 hover:text-navy-900 hover:underline"
              >
                Sign in
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
