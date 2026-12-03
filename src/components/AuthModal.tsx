import React, { useState } from 'react';
import { Shield, X } from 'lucide-react';
import { apiRequest, setStoredToken } from '../api';
import { Language, UserProfile } from '../types';
import { strings, t } from '../i18n';

interface AuthModalProps {
  lang: Language;
  logoUrl: string;
  appName: string;
  portal: 'student' | 'staff';
  onClose: () => void;
  onSuccess: (user: UserProfile) => void;
}

export const AuthModal: React.FC<AuthModalProps> = ({
  lang,
  logoUrl,
  appName,
  portal,
  onClose,
  onSuccess,
}) => {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [staffRole, setStaffRole] = useState<'super_admin' | 'admin' | 'teacher'>('super_admin');
  const [fullName, setFullName] = useState('');
  const [mobile, setMobile] = useState('');
  const [stateName, setStateName] = useState('Rajasthan');
  const [district, setDistrict] = useState('Jaipur');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isStaffPortal = portal === 'staff';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const cleanEmail = email.trim();
      const endpoint = mode === 'login' || isStaffPortal ? '/api/auth/login' : '/api/auth/register';
      const body =
        mode === 'login' || isStaffPortal
          ? { email: cleanEmail, password, portal, ...(isStaffPortal ? { role: staffRole } : {}) }
          : { fullName, email: cleanEmail, mobile, state: stateName, district, password };
      const res = await apiRequest<{ token: string; user: UserProfile }>(endpoint, {
        method: 'POST',
        body: JSON.stringify(body),
      });
      setStoredToken(res.token);
      onSuccess(res.user);
      onClose();
    } catch (err: any) {
      setError(err.message || 'Authentication failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs">
      <div className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-6 shadow-xl dark:border-slate-800 dark:bg-[#141B29]">
        <div className="flex items-start justify-between gap-4 border-b border-slate-200 pb-4 dark:border-slate-800">
          <div className="flex items-center gap-3">
            <img
              src={logoUrl}
              alt={appName}
              referrerPolicy="no-referrer"
              className="h-10 w-10 rounded-lg border border-slate-200 object-cover dark:border-slate-700"
            />
            <div>
              <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
                {isStaffPortal
                  ? 'Staff & Super Admin Login'
                  : mode === 'login'
                  ? t(strings.auth.signIn, lang)
                  : t(strings.auth.register, lang)}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {isStaffPortal ? 'Authorized Faculty, Admin & Founder Portal' : appName}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
            aria-label="Close"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {!isStaffPortal && (
          <div className="mt-4 flex gap-1 rounded-lg bg-slate-100 p-1 dark:bg-slate-800/80">
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setError(null);
              }}
              className={`flex-1 rounded-md py-2 text-sm font-medium transition-colors ${
                mode === 'login'
                  ? 'bg-white text-slate-900 shadow-xs dark:bg-[#1E293B] dark:text-white'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400'
              }`}
            >
              {t(strings.auth.signIn, lang)}
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('register');
                setError(null);
              }}
              className={`flex-1 rounded-md py-2 text-sm font-medium transition-colors ${
                mode === 'register'
                  ? 'bg-white text-slate-900 shadow-xs dark:bg-[#1E293B] dark:text-white'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400'
              }`}
            >
              {t(strings.auth.register, lang)}
            </button>
          </div>
        )}

        {isStaffPortal && (
          <div className="mt-4 flex items-center gap-2 rounded-lg border border-slate-200 bg-[#F6F7F4] px-3 py-2 text-xs text-slate-700 dark:border-slate-800 dark:bg-[#0B111C] dark:text-slate-300">
            <Shield className="h-4 w-4 shrink-0 text-[#4B5320] dark:text-[#FF9933]" />
            <span>Sign in with your Super Admin, Admin, or Teacher email & password.</span>
          </div>
        )}

        {error && (
          <div className="mt-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700 dark:border-red-900/50 dark:bg-red-950/40 dark:text-red-300">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-4 space-y-3">
          {!isStaffPortal && mode === 'register' && (
            <>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-300">
                  {t(strings.auth.fullName, lang)}
                </label>
                <input
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="e.g. Rohit Kumar Yadav"
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-[#4B5320] focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                />
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-300">
                    {t(strings.auth.mobile, lang)}
                  </label>
                  <input
                    value={mobile}
                    onChange={(e) => setMobile(e.target.value)}
                    placeholder="9876543210"
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-[#4B5320] focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-300">
                    {t(strings.auth.state, lang)}
                  </label>
                  <input
                    value={stateName}
                    onChange={(e) => setStateName(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-[#4B5320] focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-300">
                    {t(strings.auth.district, lang)}
                  </label>
                  <input
                    value={district}
                    onChange={(e) => setDistrict(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-[#4B5320] focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                  />
                </div>
              </div>
            </>
          )}

          {isStaffPortal && (
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-300">
                Select Role
              </label>
              <select
                value={staffRole}
                onChange={(e) => setStaffRole(e.target.value as 'super_admin' | 'admin' | 'teacher')}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-[#4B5320] focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
              >
                <option value="super_admin">Super Admin</option>
                <option value="admin">Admin</option>
                <option value="teacher">Teacher</option>
              </select>
            </div>
          )}

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-300">
              {t(strings.auth.email, lang)}
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder={isStaffPortal ? 'kuldeep@army02.com' : 'student@example.com'}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-[#4B5320] focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-300">
              {t(strings.auth.password, lang)}
            </label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-[#4B5320] focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-lg bg-[#4B5320] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#3A4118] disabled:opacity-50 dark:bg-[#FF9933] dark:text-[#0A1D37] dark:hover:bg-[#e68626]"
          >
            {loading
              ? 'Please wait...'
              : isStaffPortal
              ? 'Sign In to Staff Portal'
              : mode === 'login'
              ? t(strings.auth.signIn, lang)
              : t(strings.auth.register, lang)}
          </button>
        </form>
      </div>
    </div>
  );
};
