import React, { useEffect, useState } from 'react';
import { Award, Bell, MessageSquare, Printer, Receipt, ShieldAlert, X } from 'lucide-react';
import { apiRequest } from '../api';
import {
  AppNotification,
  AppSettings,
  Certificate,
  Course,
  Doubt,
  Language,
  PaymentRecord,
  UserProfile,
} from '../types';
import { strings, t } from '../i18n';

interface ProfileViewProps {
  lang: Language;
  settings: AppSettings;
  user: UserProfile | null;
  courses: Course[];
  notifications: AppNotification[];
  onRequireAuth: () => void;
  onUserUpdated: (user: UserProfile) => void;
}

export const ProfileView: React.FC<ProfileViewProps> = ({
  lang,
  settings,
  user,
  courses,
  notifications,
  onRequireAuth,
  onUserUpdated,
}) => {
  const [fullName, setFullName] = useState(user?.fullName || '');
  const [mobile, setMobile] = useState(user?.mobile || '');
  const [stateName, setStateName] = useState(user?.state || '');
  const [district, setDistrict] = useState(user?.district || '');
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileMsg, setProfileMsg] = useState<string | null>(null);

  const [certificates, setCertificates] = useState<Certificate[]>([]);
  const [payments, setPayments] = useState<PaymentRecord[]>([]);
  const [doubts, setDoubts] = useState<Doubt[]>([]);
  const [selectedCert, setSelectedCert] = useState<Certificate | null>(null);

  const [doubtCourseId, setDoubtCourseId] = useState(courses[0]?.id || '');
  const [doubtText, setDoubtText] = useState('');
  const [sendingDoubt, setSendingDoubt] = useState(false);

  const doubtBtn = settings.uiControls?.find((c) => c.id === 'btn_ask_doubt');
  const showDoubtBtn = doubtBtn ? doubtBtn.visible : true;

  useEffect(() => {
    if (!user) return;
    setFullName(user.fullName);
    setMobile(user.mobile);
    setStateName(user.state);
    setDistrict(user.district);

    apiRequest<Certificate[]>('/api/certificates/my').then(setCertificates).catch(() => {});
    apiRequest<PaymentRecord[]>('/api/payments/my').then(setPayments).catch(() => {});
    apiRequest<Doubt[]>('/api/doubts').then(setDoubts).catch(() => {});
  }, [user]);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    setProfileMsg(null);
    try {
      const res = await apiRequest<{ user: UserProfile }>('/api/auth/profile', {
        method: 'PATCH',
        body: JSON.stringify({ fullName, mobile, state: stateName, district }),
      });
      onUserUpdated(res.user);
      setProfileMsg(lang === 'hi' ? 'प्रोफ़ाइल सहेजी गई।' : 'Profile updated.');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleAskDoubt = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!doubtText.trim()) return;
    setSendingDoubt(true);
    try {
      const created = await apiRequest<Doubt>('/api/doubts', {
        method: 'POST',
        body: JSON.stringify({ courseId: doubtCourseId, question: doubtText }),
      });
      setDoubts((prev) => [created, ...prev]);
      setDoubtText('');
    } finally {
      setSendingDoubt(false);
    }
  };

  return (
    <div className="space-y-8">
      {!user ? (
        <div className="rounded-xl border border-slate-200 bg-white p-8 text-center dark:border-slate-800 dark:bg-[#141B29]">
          <h2 className="text-xl font-bold text-slate-900 dark:text-white">
            {lang === 'hi' ? 'कैडेट प्रोफ़ाइल व प्रमाणपत्र' : 'Cadet Profile, Certificates & Doubts'}
          </h2>
          <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
            {lang === 'hi'
              ? 'अपने प्रमाणपत्र, रसीदें और प्रश्न देखने के लिए साइन इन करें।'
              : 'Sign in or create a cadet account to view earned certificates, payment receipts, and ask faculty doubts.'}
          </p>
          <button
            onClick={onRequireAuth}
            className="mt-4 rounded-lg bg-[#4B5320] px-5 py-2.5 text-sm font-semibold text-white dark:bg-[#FF9933] dark:text-[#0A1D37]"
          >
            {t(strings.auth.signIn, lang)}
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="rounded-xl border border-slate-200 bg-white p-6 lg:col-span-5 dark:border-slate-800 dark:bg-[#141B29]">
            <div className="border-b border-slate-100 pb-4 dark:border-slate-800">
              <div className="font-mono text-xs font-semibold text-[#4B5320] dark:text-[#FF9933]">
                {user.studentCode} · {user.role.replace('_', ' ').toUpperCase()}
              </div>
              <h2 className="mt-1 text-xl font-bold text-slate-900 dark:text-white">{user.fullName}</h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">{user.email}</p>
            </div>

            <form onSubmit={handleSaveProfile} className="mt-4 space-y-3">
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-300">
                  {t(strings.auth.fullName, lang)}
                </label>
                <input
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-300">
                  {t(strings.auth.mobile, lang)}
                </label>
                <input
                  value={mobile}
                  onChange={(e) => setMobile(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-300">
                    {t(strings.auth.state, lang)}
                  </label>
                  <input
                    value={stateName}
                    onChange={(e) => setStateName(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-300">
                    {t(strings.auth.district, lang)}
                  </label>
                  <input
                    value={district}
                    onChange={(e) => setDistrict(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                  />
                </div>
              </div>
              {profileMsg && <p className="text-xs font-medium text-emerald-600 dark:text-emerald-400">{profileMsg}</p>}
              <button
                type="submit"
                disabled={savingProfile}
                className="rounded-lg bg-[#0A1D37] px-4 py-2 text-sm font-semibold text-white dark:bg-[#FF9933] dark:text-[#0A1D37]"
              >
                {savingProfile ? 'Saving...' : 'Save Profile'}
              </button>
            </form>
          </div>

          <div className="space-y-6 lg:col-span-7">
            <div className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-[#141B29]">
              <div className="flex items-center gap-2 border-b border-slate-100 pb-3 dark:border-slate-800">
                <Award className="h-5 w-5 text-[#D4AF37]" />
                <h3 className="text-lg font-semibold text-slate-900 dark:text-white">
                  {t(strings.profile.certificates, lang)}
                </h3>
              </div>
              {certificates.length === 0 ? (
                <p className="mt-3 text-sm text-slate-500 dark:text-slate-400">
                  Complete all lessons in any enrolled batch to unlock a verified completion certificate.
                </p>
              ) : (
                <div className="mt-3 divide-y divide-slate-100 dark:divide-slate-800">
                  {certificates.map((cert) => (
                    <div key={cert.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                      <div>
                        <div className="font-semibold text-slate-900 dark:text-white">{cert.courseTitle}</div>
                        <div className="font-mono text-xs text-slate-500 dark:text-slate-400">
                          {cert.certificateCode} · Issued {cert.issuedAt.slice(0, 10)}
                        </div>
                      </div>
                      <button
                        onClick={() => setSelectedCert(cert)}
                        className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                      >
                        View & Print
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-[#141B29]">
              <div className="flex items-center gap-2 border-b border-slate-100 pb-3 dark:border-slate-800">
                <Receipt className="h-5 w-5 text-[#4B5320] dark:text-[#FF9933]" />
                <h3 className="text-lg font-semibold text-slate-900 dark:text-white">
                  {t(strings.profile.receipts, lang)}
                </h3>
              </div>
              {payments.length === 0 ? (
                <p className="mt-3 text-sm text-slate-500 dark:text-slate-400">No paid batch receipts recorded yet.</p>
              ) : (
                <div className="mt-3 divide-y divide-slate-100 dark:divide-slate-800">
                  {payments.map((p) => (
                    <div key={p.id} className="flex items-center justify-between py-2.5 text-sm">
                      <div>
                        <div className="font-medium text-slate-900 dark:text-slate-100">{p.courseTitle}</div>
                        <div className="font-mono text-xs text-slate-500 dark:text-slate-400">
                          {p.receiptNumber} · {p.status.replace('_', ' ')}
                          {p.transactionRef ? ` · UTR ${p.transactionRef}` : ''}
                        </div>
                      </div>
                      <span className="font-mono font-semibold tabular-nums text-slate-900 dark:text-white">
                        ₹{p.amount}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Ask a Teacher & Announcements */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {user && showDoubtBtn && (
          <div className="rounded-xl border border-slate-200 bg-white p-6 lg:col-span-6 dark:border-slate-800 dark:bg-[#141B29]">
            <div className="flex items-center gap-2 border-b border-slate-100 pb-3 dark:border-slate-800">
              <MessageSquare className="h-5 w-5 text-[#4B5320] dark:text-[#FF9933]" />
              <h3 className="text-lg font-semibold text-slate-900 dark:text-white">
                {t(strings.profile.doubts, lang)}
              </h3>
            </div>
            <form onSubmit={handleAskDoubt} className="mt-4 space-y-3">
              <select
                value={doubtCourseId}
                onChange={(e) => setDoubtCourseId(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900 dark:text-white"
              >
                {courses.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.title}
                  </option>
                ))}
              </select>
              <textarea
                rows={2}
                value={doubtText}
                onChange={(e) => setDoubtText(e.target.value)}
                placeholder="Ask any syllabus, CEE cut-off, or numerical question..."
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900 dark:text-white"
              />
              <button
                type="submit"
                disabled={sendingDoubt}
                className="rounded-lg bg-[#4B5320] px-4 py-2 text-xs font-semibold text-white dark:bg-[#FF9933] dark:text-[#0A1D37]"
              >
                {sendingDoubt ? 'Sending...' : lang === 'hi' ? doubtBtn?.labelHi || 'संदेह पूछें' : doubtBtn?.labelEn || 'Submit Doubt'}
              </button>
            </form>

            <div className="mt-4 space-y-3">
              {doubts.map((d) => (
                <div
                  key={d.id}
                  className="rounded-lg border border-slate-200 bg-[#F6F7F4] p-3 text-sm dark:border-slate-800 dark:bg-[#0B111C]"
                >
                  <div className="text-xs text-slate-500 dark:text-slate-400">{d.courseTitle}</div>
                  <p className="mt-1 font-medium text-slate-900 dark:text-slate-100">{d.question}</p>
                  {d.teacherReply ? (
                    <p className="mt-2 border-t border-slate-200 pt-2 text-xs text-emerald-800 dark:border-slate-800 dark:text-emerald-300">
                      <span className="font-semibold">{d.repliedByName}:</span> {d.teacherReply}
                    </p>
                  ) : (
                    <p className="mt-1 text-xs text-amber-600 dark:text-amber-400">Awaiting faculty reply</p>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        <div
          className={`rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-[#141B29] ${
            user && showDoubtBtn ? 'lg:col-span-6' : 'lg:col-span-12'
          }`}
        >
          <div className="flex items-center gap-2 border-b border-slate-100 pb-3 dark:border-slate-800">
            <Bell className="h-5 w-5 text-[#4B5320] dark:text-[#FF9933]" />
            <h3 className="text-lg font-semibold text-slate-900 dark:text-white">
              {lang === 'hi' ? 'सूचनाएं एवं घोषणाएं' : 'Announcements & Exam Alerts'}
            </h3>
          </div>
          <div className="mt-3 divide-y divide-slate-100 dark:divide-slate-800">
            {notifications.map((n) => (
              <div key={n.id} className="py-3">
                <div className="text-xs text-slate-500 dark:text-slate-400">
                  {n.category} · {n.createdAt.slice(0, 10)}
                </div>
                <div className="mt-0.5 text-sm font-semibold text-slate-900 dark:text-slate-100">{n.title}</div>
                <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">{n.body}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* About & Disclaimer */}
      <section className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-[#141B29]">
        <div className="flex items-center gap-2 border-b border-slate-100 pb-3 dark:border-slate-800">
          <ShieldAlert className="h-5 w-5 text-slate-600 dark:text-slate-300" />
          <h3 className="text-lg font-semibold text-slate-900 dark:text-white">
            {t(strings.profile.aboutDisclaimer, lang)}
          </h3>
        </div>
        <div className="mt-4 grid grid-cols-1 gap-6 md:grid-cols-3">
          <div>
            <h4 className="text-sm font-semibold text-slate-900 dark:text-white">About {settings.appName}</h4>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-slate-300">{settings.aboutUs}</p>
          </div>
          <div>
            <h4 className="text-sm font-semibold text-slate-900 dark:text-white">Privacy Policy</h4>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
              {settings.privacyPolicy}
            </p>
          </div>
          <div>
            <h4 className="text-sm font-semibold text-slate-900 dark:text-white">Terms & Contact</h4>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
              {settings.termsConditions}
            </p>
            <div className="mt-2 text-xs text-slate-500 dark:text-slate-400">
              {settings.contactPhone} · {settings.contactEmail}
            </div>
          </div>
        </div>
      </section>

      {selectedCert && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
          <div className="w-full max-w-2xl rounded-xl bg-white p-6 shadow-2xl dark:bg-[#141B29]">
            <div className="no-print mb-4 flex items-center justify-between">
              <span className="text-sm font-semibold text-slate-700 dark:text-slate-200">
                Verified Completion Certificate
              </span>
              <div className="flex gap-2">
                <button
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#4B5320] px-3 py-1.5 text-xs font-semibold text-white"
                >
                  <Printer className="h-3.5 w-3.5" />
                  <span>Print / Save PDF</span>
                </button>
                <button
                  onClick={() => setSelectedCert(null)}
                  className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
            </div>

            <div className="rounded-lg border-4 border-double border-[#0A1D37] bg-[#F6F7F4] p-8 text-center text-slate-900">
              <img
                src={settings.logoUrl}
                alt={settings.appName}
                referrerPolicy="no-referrer"
                className="mx-auto h-16 w-16 rounded-full border-2 border-[#D4AF37] object-cover"
              />
              <div className="mt-3 font-display text-xl font-bold tracking-wide text-[#0A1D37]">
                {settings.appName}
              </div>
              <div className="mt-1 text-xs font-semibold uppercase tracking-widest text-[#4B5320]">
                Certificate of Completion
              </div>
              <p className="mt-5 text-xs text-slate-600">This certifies that</p>
              <div className="mt-1 font-display text-2xl font-bold text-[#0A1D37]">{selectedCert.studentName}</div>
              <p className="mt-2 text-sm text-slate-700">
                has successfully completed all curriculum modules of{' '}
                <span className="font-semibold">{selectedCert.courseTitle}</span>.
              </p>
              <div className="mt-6 flex flex-wrap items-center justify-between border-t border-slate-300 pt-4 text-xs text-slate-600">
                <span className="font-mono">ID: {selectedCert.certificateCode}</span>
                <span>Issued: {selectedCert.issuedAt.slice(0, 10)}</span>
                <span>Authorized: Kuldeep Singh (Founder)</span>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
