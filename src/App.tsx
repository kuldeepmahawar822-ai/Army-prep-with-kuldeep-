import { useCallback, useEffect, useState } from 'react';
import { BookOpen, ClipboardCheck, FileText, Home, Moon, Shield, Sun, User } from 'lucide-react';
import { apiRequest, getStoredToken, setStoredToken } from './api';
import {
  AppNotification,
  AppSettings,
  Course,
  CurrentAffair,
  Language,
  LeaderboardEntry,
  StudyMaterial,
  Test,
  UserProfile,
} from './types';
import { strings, t } from './i18n';
import { AuthModal } from './components/AuthModal';
import { StudentHome } from './components/StudentHome';
import { CoursesView } from './components/CoursesView';
import { TestEngineView } from './components/TestEngineView';
import { StudyLibraryView } from './components/StudyLibraryView';
import { ProfileView } from './components/ProfileView';
import { AdminPanelView } from './components/AdminPanelView';
import { ErrorBoundary } from './components/ErrorBoundary';
import { PWAInstallButton } from './components/PWAInstallButton';
import { OfflineIndicator } from './components/OfflineIndicator';

type Tab = 'home' | 'courses' | 'tests' | 'study' | 'profile';

const DEFAULT_SETTINGS: AppSettings = {
  appName: 'ARMY PREP WITH KULDEEP',
  tagline: 'Your Army Dream, Our Mission',
  logoUrl: '/src/assets/images/army_prep_emblem_1796288233572.jpg',
  bannerUrl: '/src/assets/images/hero_agniveer_banner_1796288235676.jpg',
  examTitle: 'Agniveer Common Entrance Exam (CEE)',
  examTitleHi: 'अग्निवीर सामान्य प्रवेश परीक्षा (CEE)',
  examDate: new Date(Date.now() + 42 * 86400_000).toISOString().slice(0, 10),
  contactPhone: '+91 98765 43210',
  contactEmail: 'support@armyprepwithkuldeep.in',
  youtubeUrl: '',
  telegramUrl: '',
  instagramUrl: '',
  aboutUs: '',
  privacyPolicy: '',
  termsConditions: '',
  paymentConfig: {
    mode: 'both',
    upiId: 'kuldeep@upi',
    upiPayeeName: 'Kuldeep Singh · Army Prep',
    upiQrUrl: '',
    razorpayKeyId: '',
    razorpayEnabled: false,
  },
  uiControls: [],
  updatedAt: '',
};

export default function App() {
  const [activeTab, setActiveTab] = useState<Tab>('home');
  const [workspaceMode, setWorkspaceMode] = useState<'student' | 'admin'>('student');
  const [lang, setLang] = useState<Language>('en');
  const [darkMode, setDarkMode] = useState(false);

  const [user, setUser] = useState<UserProfile | null>(null);
  const [authPortal, setAuthPortal] = useState<'student' | 'staff' | null>(null);
  const [selectedCourseId, setSelectedCourseId] = useState<string | null>(null);

  const [settings, setSettings] = useState<AppSettings>(DEFAULT_SETTINGS);
  const [courses, setCourses] = useState<
    (Course & { lessonCount: number; isEnrolled: boolean; completedCount: number })[]
  >([]);
  const [tests, setTests] = useState<Test[]>([]);
  const [materials, setMaterials] = useState<(StudyMaterial & { isBookmarked?: boolean })[]>([]);
  const [currentAffairs, setCurrentAffairs] = useState<CurrentAffair[]>([]);
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);
  const [notifications, setNotifications] = useState<AppNotification[]>([]);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', darkMode);
  }, [darkMode]);

  const loadPublicData = useCallback(async () => {
    const [s, c, tst, mat, ca, lb, notif] = await Promise.all([
      apiRequest<AppSettings>('/api/settings'),
      apiRequest<(Course & { lessonCount: number; isEnrolled: boolean; completedCount: number })[]>('/api/courses'),
      apiRequest<Test[]>('/api/tests'),
      apiRequest<(StudyMaterial & { isBookmarked?: boolean })[]>('/api/materials'),
      apiRequest<CurrentAffair[]>('/api/current-affairs'),
      apiRequest<LeaderboardEntry[]>('/api/leaderboard'),
      apiRequest<AppNotification[]>('/api/notifications'),
    ]);
    setSettings(s);
    setCourses(c);
    setTests(tst);
    setMaterials(mat);
    setCurrentAffairs(ca);
    setLeaderboard(lb);
    setNotifications(notif);
  }, []);

  useEffect(() => {
    const init = async () => {
      const wantsAdminPath = window.location.pathname.startsWith('/admin');
      if (getStoredToken()) {
        try {
          const me = await apiRequest<{ user: UserProfile }>('/api/auth/me');
          setUser(me.user);
          if (wantsAdminPath && ['super_admin', 'admin', 'teacher'].includes(me.user.role)) {
            setWorkspaceMode('admin');
          }
        } catch {
          setStoredToken(null);
          if (wantsAdminPath) setAuthPortal('staff');
        }
      } else if (wantsAdminPath) {
        setAuthPortal('staff');
      }
      await loadPublicData();
    };
    init();
  }, [loadPublicData]);

  const isStaff = Boolean(user && ['super_admin', 'admin', 'teacher'].includes(user.role));

  const getNavLabel = (tabId: Tab, defaultEntry: { en: string; hi: string }) => {
    const ctrl = settings.uiControls?.find((c) => c.id === `nav_${tabId}`);
    if (ctrl) return lang === 'hi' ? ctrl.labelHi : ctrl.labelEn;
    return t(defaultEntry, lang);
  };

  const isNavVisible = (tabId: Tab) => {
    const ctrl = settings.uiControls?.find((c) => c.id === `nav_${tabId}`);
    return ctrl ? ctrl.visible : true;
  };

  const navDefs: [Tab, { en: string; hi: string }, typeof Home][] = [
    ['home', strings.nav.home, Home],
    ['courses', strings.nav.courses, BookOpen],
    ['tests', strings.nav.tests, ClipboardCheck],
    ['study', strings.nav.study, FileText],
    ['profile', strings.nav.profile, User],
  ];

  const visibleNavDefs = navDefs.filter(([id]) => isNavVisible(id));

  const handleSignOut = () => {
    setStoredToken(null);
    setUser(null);
    setWorkspaceMode('student');
    loadPublicData();
  };

  const handleAuthSuccess = (signedInUser: UserProfile) => {
    setUser(signedInUser);
    if (['super_admin', 'admin', 'teacher'].includes(signedInUser.role)) {
      setWorkspaceMode('admin');
    } else {
      setWorkspaceMode('student');
    }
    loadPublicData();
  };

  const handleOpenCourse = (courseId: string) => {
    setSelectedCourseId(courseId);
    setActiveTab('courses');
    setWorkspaceMode('student');
  };

  return (
    <ErrorBoundary>
    <div className="min-h-screen bg-[#F6F7F4] text-slate-900 transition-colors dark:bg-[#0B111C] dark:text-slate-100">
      {/* Strict 3-Zone Top Bar Contract */}
      <header className="no-print sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur-xs dark:border-slate-800 dark:bg-[#0A1D37]/95">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-8 px-4 py-3 sm:px-6">
          <button
            onClick={() => {
              setWorkspaceMode('student');
              setActiveTab('home');
            }}
            className="flex items-center gap-2.5 text-left whitespace-nowrap shrink-0"
          >
            <img
              src={settings.logoUrl}
              alt={settings.appName}
              referrerPolicy="no-referrer"
              className="h-8 w-8 rounded-full border border-slate-300 object-cover dark:border-slate-700"
            />
            <span className="font-display text-base font-bold tracking-tight text-slate-900 sm:text-lg dark:text-white">
              {settings.appName}
            </span>
          </button>

          <nav className="hidden items-center gap-6 md:flex">
            {visibleNavDefs.map(([id, label]) => (
              <button
                key={id}
                onClick={() => {
                  setWorkspaceMode('student');
                  setActiveTab(id);
                }}
                className={`text-sm font-medium transition-colors hover:underline whitespace-nowrap shrink-0 ${
                  workspaceMode === 'student' && activeTab === id
                    ? 'text-[#4B5320] underline underline-offset-4 dark:text-[#FF9933]'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
                }`}
              >
                {getNavLabel(id, label)}
              </button>
            ))}
          </nav>

          <div className="shrink-0">
            {user ? (
              <button
                onClick={handleSignOut}
                className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-800 transition-colors hover:bg-slate-50 whitespace-nowrap shrink-0 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:hover:bg-slate-800"
              >
                {t(strings.auth.signOut, lang)}
              </button>
            ) : (
              <button
                onClick={() => setAuthPortal('student')}
                className="rounded-lg bg-[#4B5320] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#3A4118] whitespace-nowrap shrink-0 dark:bg-[#FF9933] dark:text-[#0A1D37] dark:hover:bg-[#e68626]"
              >
                {t(strings.auth.signIn, lang)}
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Workspace Utility Strip */}
      <div className="no-print border-b border-slate-200/80 bg-[#F6F7F4] dark:border-slate-800/80 dark:bg-[#0B111C]">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-2 text-xs sm:px-6">
          <div className="flex items-center gap-3 text-slate-600 dark:text-slate-300">
            {user ? (
              <span>
                {user.fullName} · {user.role.replace('_', ' ')}
              </span>
            ) : (
              <span>{lang === 'hi' ? 'अभ्यास मोड · अपना खाता साइन इन करें' : 'Student Preparation Portal'}</span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {isStaff && (
              <div className="flex rounded-lg bg-slate-200/80 p-0.5 dark:bg-slate-800">
                <button
                  onClick={() => setWorkspaceMode('student')}
                  className={`rounded-md px-3 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                    workspaceMode === 'student'
                      ? 'bg-white text-slate-900 shadow-xs dark:bg-[#141B29] dark:text-white'
                      : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  Student App
                </button>
                <button
                  onClick={() => setWorkspaceMode('admin')}
                  className={`inline-flex items-center gap-1 rounded-md px-3 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                    workspaceMode === 'admin'
                      ? 'bg-[#0A1D37] text-white shadow-xs dark:bg-[#FF9933] dark:text-[#0A1D37]'
                      : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  <Shield className="h-3 w-3" />
                  <span>{t(strings.nav.admin, lang)}</span>
                </button>
              </div>
            )}

            <button
              onClick={() => setLang((l) => (l === 'en' ? 'hi' : 'en'))}
              className="rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs font-semibold text-slate-800 hover:bg-slate-50 whitespace-nowrap shrink-0 dark:border-slate-700 dark:bg-[#141B29] dark:text-slate-100"
            >
              {lang === 'en' ? 'हिंदी' : 'ENG'}
            </button>

            <PWAInstallButton lang={lang} />

            <button
              onClick={() => setDarkMode((d) => !d)}
              aria-label="Toggle theme"
              className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-800 hover:bg-slate-50 whitespace-nowrap shrink-0 dark:border-slate-700 dark:bg-[#141B29] dark:text-slate-100"
            >
              {darkMode ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
              <span>{darkMode ? 'Light' : 'Dark'}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <main className="mx-auto max-w-7xl px-4 py-8 pb-24 sm:px-6 md:pb-12">
        {workspaceMode === 'admin' && user && isStaff ? (
          <AdminPanelView
            user={user}
            settings={settings}
            courses={courses}
            tests={tests}
            onSettingsUpdated={setSettings}
            onRefreshAll={loadPublicData}
          />
        ) : (
          <>
            {activeTab === 'home' && (
              <StudentHome
                lang={lang}
                settings={settings}
                user={user}
                courses={courses}
                leaderboard={leaderboard}
                currentAffairs={currentAffairs}
                testCount={tests.length}
                materialCount={materials.length}
                onNavigate={setActiveTab}
                onSelectCourse={handleOpenCourse}
              />
            )}
            {activeTab === 'courses' && (
              <CoursesView
                lang={lang}
                settings={settings}
                user={user}
                courses={courses}
                initialCourseId={selectedCourseId}
                onClearInitialCourse={() => setSelectedCourseId(null)}
                onRequireAuth={() => setAuthPortal('student')}
                onRefresh={loadPublicData}
              />
            )}
            {activeTab === 'tests' && (
              <TestEngineView
                lang={lang}
                user={user}
                tests={tests}
                onRequireAuth={() => setAuthPortal('student')}
                onRefreshLeaderboard={loadPublicData}
              />
            )}
            {activeTab === 'study' && (
              <StudyLibraryView
                lang={lang}
                user={user}
                materials={materials}
                currentAffairs={currentAffairs}
                onRequireAuth={() => setAuthPortal('student')}
                onRefreshMaterials={loadPublicData}
              />
            )}
            {activeTab === 'profile' && (
              <ProfileView
                lang={lang}
                settings={settings}
                user={user}
                courses={courses}
                notifications={notifications}
                onRequireAuth={() => setAuthPortal('student')}
                onUserUpdated={setUser}
              />
            )}
          </>
        )}
      </main>

      {/* Mobile Bottom Navigation */}
      <nav
        className="no-print fixed bottom-0 left-0 right-0 z-30 grid border-t border-slate-200 bg-white py-1.5 md:hidden dark:border-slate-800 dark:bg-[#0A1D37]"
        style={{ gridTemplateColumns: `repeat(${Math.max(1, visibleNavDefs.length)}, minmax(0, 1fr))` }}
      >
        {visibleNavDefs.map(([id, label, Icon]) => (
          <button
            key={id}
            onClick={() => {
              setWorkspaceMode('student');
              setActiveTab(id);
            }}
            className={`flex flex-col items-center justify-center gap-0.5 py-1 text-[11px] font-medium ${
              workspaceMode === 'student' && activeTab === id
                ? 'text-[#4B5320] dark:text-[#FF9933]'
                : 'text-slate-500 dark:text-slate-400'
            }`}
          >
            <Icon className="h-4 w-4" />
            <span className="truncate max-w-[64px]">{getNavLabel(id, label)}</span>
          </button>
        ))}
      </nav>

      {/* Clean Footer with separate Staff & Admin Portal Login Entry */}
      <footer className="no-print border-t border-slate-200 bg-white py-6 pb-20 text-xs text-slate-500 md:pb-6 dark:border-slate-800 dark:bg-[#0A1D37] dark:text-slate-400">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-6">
          <span>
            {settings.appName} · {settings.tagline}
          </span>
          <div className="flex flex-wrap items-center gap-4">
            <span>Independent coaching platform — not affiliated with the Indian Army.</span>
            {!isStaff && (
              <button
                onClick={() => setAuthPortal('staff')}
                className="font-medium text-slate-700 underline underline-offset-2 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white"
              >
                Staff & Admin Portal
              </button>
            )}
          </div>
        </div>
      </footer>

      {authPortal && (
        <AuthModal
          lang={lang}
          logoUrl={settings.logoUrl}
          appName={settings.appName}
          portal={authPortal}
          onClose={() => setAuthPortal(null)}
          onSuccess={handleAuthSuccess}
        />
      )}
      <OfflineIndicator lang={lang} />
    </div>
    </ErrorBoundary>
  );
}
