import React from 'react';
import { ArrowRight, BookOpen, Calendar, FileText, Trophy, Award } from 'lucide-react';
import { AppSettings, Course, CurrentAffair, Language, LeaderboardEntry, UIControlConfig, UserProfile } from '../types';
import { strings, t } from '../i18n';

interface StudentHomeProps {
  lang: Language;
  settings: AppSettings;
  user: UserProfile | null;
  courses: (Course & { lessonCount: number; isEnrolled: boolean; completedCount: number })[];
  leaderboard: LeaderboardEntry[];
  currentAffairs: CurrentAffair[];
  testCount: number;
  materialCount: number;
  onNavigate: (tab: 'courses' | 'tests' | 'study' | 'profile') => void;
  onSelectCourse: (courseId: string) => void;
}

function getButtonConfig(uiControls: UIControlConfig[] | undefined, id: string, fallbackEn: string, fallbackHi: string) {
  const found = uiControls?.find((c) => c.id === id);
  return {
    visible: found ? found.visible : true,
    labelEn: found?.labelEn || fallbackEn,
    labelHi: found?.labelHi || fallbackHi,
  };
}

export const StudentHome: React.FC<StudentHomeProps> = ({
  lang,
  settings,
  user,
  courses,
  leaderboard,
  currentAffairs,
  testCount,
  materialCount,
  onNavigate,
  onSelectCourse,
}) => {
  const daysLeft = Math.max(
    0,
    Math.ceil((new Date(settings.examDate).getTime() - Date.now()) / 86400_000)
  );

  const exploreBtn = getButtonConfig(settings.uiControls, 'btn_explore_courses', 'Explore Batches', 'बैच देखें');
  const quizBtn = getButtonConfig(settings.uiControls, 'btn_start_mock', 'Start Free Quiz', 'निःशुल्क क्विज़ शुरू करें');

  return (
    <div className="space-y-10">
      {/* Hero Split */}
      <section className="grid grid-cols-1 items-stretch gap-6 lg:grid-cols-12">
        <div className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-6 sm:p-8 lg:col-span-7 dark:border-slate-800 dark:bg-[#141B29]">
          <div className="space-y-4">
            <div className="text-xs font-medium text-[#4B5320] dark:text-[#FF9933]">
              {settings.tagline} · {user ? `${t(strings.home.greeting, lang)}, ${user.fullName}` : t(strings.home.greeting, lang)}
            </div>
            <h1 className="text-3xl font-bold tracking-tight text-slate-900 text-balance sm:text-4xl dark:text-white">
              {settings.appName}
            </h1>
            <p className="max-w-xl text-sm leading-relaxed text-slate-600 sm:text-base dark:text-slate-300">
              {lang === 'hi'
                ? 'भारतीय थल सेना अग्निवीर जीडी, टेक्निकल, क्लर्क और ट्रेड्समैन भर्ती परीक्षा के लिए संरचित वीडियो बैच, नकारात्मक अंकन आधारित मॉक टेस्ट एवं द्विभाषी स्टडी नोट्स।'
                : 'Structured preparation for Indian Army Agniveer GD, Technical, Clerk/SKT, and Tradesman exams with negative-marking CBT mock tests, bilingual study sheets, and verified rank analytics.'}
            </p>
          </div>

          <div className="mt-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-4 rounded-lg border border-slate-200 bg-[#F6F7F4] px-4 py-3 dark:border-slate-800 dark:bg-[#0B111C]">
              <div className="flex items-center gap-3">
                <Calendar className="h-5 w-5 text-[#4B5320] dark:text-[#FF9933]" />
                <div>
                  <div className="text-xs text-slate-500 dark:text-slate-400">
                    {t(strings.home.countdownLabel, lang)}
                  </div>
                  <div className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                    {lang === 'hi' ? settings.examTitleHi : settings.examTitle}
                  </div>
                </div>
              </div>
              <div className="text-right">
                <span className="font-mono text-2xl font-bold tabular-nums text-[#0A1D37] dark:text-[#D4AF37]">
                  {daysLeft}
                </span>
                <span className="ml-1.5 text-xs font-medium text-slate-600 dark:text-slate-400">
                  {t(strings.home.daysLeft, lang)}
                </span>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              {exploreBtn.visible && (
                <button
                  onClick={() => onNavigate('courses')}
                  className="inline-flex items-center gap-2 rounded-lg bg-[#4B5320] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#3A4118] whitespace-nowrap shrink-0 dark:bg-[#FF9933] dark:text-[#0A1D37] dark:hover:bg-[#e68626]"
                >
                  <span>{lang === 'hi' ? exploreBtn.labelHi : exploreBtn.labelEn}</span>
                  <ArrowRight className="h-4 w-4" />
                </button>
              )}
              {quizBtn.visible && (
                <button
                  onClick={() => onNavigate('tests')}
                  className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-5 py-2.5 text-sm font-semibold text-slate-800 transition-colors hover:bg-slate-50 whitespace-nowrap shrink-0 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:hover:bg-slate-800"
                >
                  <span>{lang === 'hi' ? quizBtn.labelHi : quizBtn.labelEn}</span>
                </button>
              )}
            </div>
          </div>
        </div>

        <div className="relative min-h-[260px] overflow-hidden rounded-xl border border-slate-200 bg-[#0A1D37] lg:col-span-5 dark:border-slate-800">
          {settings.bannerUrl ? (
            <img
              src={settings.bannerUrl}
              alt={settings.appName}
              referrerPolicy="no-referrer"
              className="h-full w-full object-cover lg:h-full"
            />
          ) : (
            <div className="flex h-full items-center justify-center bg-gradient-to-br from-[#0A1D37] to-[#4B5320] p-8 text-center text-white">
              <span className="font-display text-2xl font-bold">{settings.appName}</span>
            </div>
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent" />
          <div className="absolute bottom-0 left-0 right-0 p-6 text-white">
            <div className="text-xs font-medium text-amber-300">
              {lang === 'hi' ? 'दैनिक अनुशासन · लक्षित अभ्यास' : 'Daily Discipline · Focused Preparation'}
            </div>
            <p className="mt-1 text-base font-semibold">
              {lang === 'hi'
                ? 'रक्षा परीक्षा पैटर्न के अनुरूप मॉक टेस्ट व संपूर्ण मार्गदर्शन'
                : 'Exam-Pattern CBT Practice & Complete Batch Guidance'}
            </p>
          </div>
        </div>
      </section>

      {/* Full-Width 4-Column KPI Strip */}
      <section className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <button
          onClick={() => onNavigate('courses')}
          className="rounded-xl border border-slate-200 bg-white p-5 text-left transition-colors hover:border-[#4B5320] dark:border-slate-800 dark:bg-[#141B29] dark:hover:border-[#FF9933]"
        >
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400">
            <span className="text-xs font-medium">{lang === 'hi' ? 'सक्रिय बैच' : 'Structured Batches'}</span>
            <BookOpen className="h-4 w-4" />
          </div>
          <div className="mt-2 font-mono text-2xl font-bold tabular-nums text-slate-900 dark:text-white">
            {courses.length}
          </div>
        </button>

        <button
          onClick={() => onNavigate('tests')}
          className="rounded-xl border border-slate-200 bg-white p-5 text-left transition-colors hover:border-[#4B5320] dark:border-slate-800 dark:bg-[#141B29] dark:hover:border-[#FF9933]"
        >
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400">
            <span className="text-xs font-medium">{lang === 'hi' ? 'ऑनलाइन मॉक टेस्ट' : 'Online Mock Tests'}</span>
            <Trophy className="h-4 w-4" />
          </div>
          <div className="mt-2 font-mono text-2xl font-bold tabular-nums text-slate-900 dark:text-white">
            {testCount}
          </div>
        </button>

        <button
          onClick={() => onNavigate('study')}
          className="rounded-xl border border-slate-200 bg-white p-5 text-left transition-colors hover:border-[#4B5320] dark:border-slate-800 dark:bg-[#141B29] dark:hover:border-[#FF9933]"
        >
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400">
            <span className="text-xs font-medium">{lang === 'hi' ? 'स्टडी शीट्स' : 'Study Notes Library'}</span>
            <FileText className="h-4 w-4" />
          </div>
          <div className="mt-2 font-mono text-2xl font-bold tabular-nums text-slate-900 dark:text-white">
            {materialCount}
          </div>
        </button>

        <button
          onClick={() => onNavigate('profile')}
          className="rounded-xl border border-slate-200 bg-white p-5 text-left transition-colors hover:border-[#4B5320] dark:border-slate-800 dark:bg-[#141B29] dark:hover:border-[#FF9933]"
        >
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400">
            <span className="text-xs font-medium">{lang === 'hi' ? 'रैंक किए गए कैडेट' : 'Ranked Cadets'}</span>
            <Award className="h-4 w-4" />
          </div>
          <div className="mt-2 font-mono text-2xl font-bold tabular-nums text-slate-900 dark:text-white">
            {leaderboard.length}
          </div>
        </button>
      </section>

      {/* Featured Batches */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-semibold text-slate-900 dark:text-white">
            {t(strings.home.featuredBatches, lang)}
          </h2>
          <button
            onClick={() => onNavigate('courses')}
            className="text-sm font-medium text-[#4B5320] hover:underline dark:text-[#FF9933]"
          >
            {lang === 'hi' ? 'सभी बैच देखें' : 'View all batches'}
          </button>
        </div>

        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-4">
          {courses.slice(0, 4).map((course) => (
            <div
              key={course.id}
              onClick={() => onSelectCourse(course.id)}
              className="group cursor-pointer overflow-hidden rounded-xl border border-slate-200 bg-white transition-colors hover:border-[#4B5320] dark:border-slate-800 dark:bg-[#141B29] dark:hover:border-[#FF9933]"
            >
              <div className="aspect-[4/3] w-full overflow-hidden bg-slate-100 dark:bg-slate-800">
                <img
                  src={course.thumbnailUrl}
                  alt={course.title}
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                />
              </div>
              <div className="p-4">
                <div className="text-xs text-slate-500 dark:text-slate-400">
                  {course.category} · {course.durationText}
                  {course.liveActive && ' · LIVE'}
                </div>
                <h3 className="mt-1 line-clamp-2 text-base font-semibold text-slate-900 dark:text-white">
                  {lang === 'hi' ? course.titleHi : course.title}
                </h3>
                <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-3 text-sm dark:border-slate-800">
                  <span className="font-mono font-semibold tabular-nums text-[#4B5320] dark:text-[#D4AF37]">
                    {course.isFree ? (lang === 'hi' ? 'निःशुल्क' : 'Free') : `₹${course.price}`}
                  </span>
                  <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
                    {course.isEnrolled
                      ? t(strings.courses.openClassroom, lang)
                      : `${course.lessonCount} ${lang === 'hi' ? 'पाठ' : 'lessons'}`}
                  </span>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Leaderboard + Current Affairs */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="rounded-xl border border-slate-200 bg-white p-6 lg:col-span-6 dark:border-slate-800 dark:bg-[#141B29]">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3 dark:border-slate-800">
            <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
              {t(strings.home.topRankers, lang)}
            </h2>
            <span className="text-xs text-slate-500 dark:text-slate-400">
              {lang === 'hi' ? 'सत्यापित टेस्ट स्कोर' : 'Verified Test Scores'}
            </span>
          </div>
          <div className="mt-3 divide-y divide-slate-100 dark:divide-slate-800">
            {leaderboard.slice(0, 6).map((entry) => (
              <div key={entry.userId} className="flex items-center justify-between py-2.5 text-sm">
                <div className="flex items-center gap-3">
                  <span className="w-7 font-mono text-xs font-bold tabular-nums text-slate-500 dark:text-slate-400">
                    #{entry.rank}
                  </span>
                  <div>
                    <div className="font-medium text-slate-900 dark:text-slate-100">{entry.fullName}</div>
                    <div className="text-xs text-slate-500 dark:text-slate-400">
                      {entry.state} · {entry.testsTaken} {lang === 'hi' ? 'टेस्ट' : 'tests'}
                    </div>
                  </div>
                </div>
                <span className="font-mono text-sm font-semibold tabular-nums text-[#4B5320] dark:text-[#FF9933]">
                  {entry.totalScore} pts
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-6 lg:col-span-6 dark:border-slate-800 dark:bg-[#141B29]">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3 dark:border-slate-800">
            <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
              {t(strings.home.latestDefence, lang)}
            </h2>
            <button
              onClick={() => onNavigate('study')}
              className="text-xs font-medium text-[#4B5320] hover:underline dark:text-[#FF9933]"
            >
              {lang === 'hi' ? 'पूरा आर्काइव' : 'Full Archive'}
            </button>
          </div>
          <div className="mt-3 divide-y divide-slate-100 dark:divide-slate-800">
            {currentAffairs.slice(0, 4).map((ca) => (
              <div key={ca.id} className="py-3">
                <div className="text-xs text-slate-500 dark:text-slate-400">
                  {ca.category} · {ca.frequency} · {ca.publishedDate}
                </div>
                <h3 className="mt-1 text-sm font-semibold text-slate-900 dark:text-slate-100">
                  {lang === 'hi' ? ca.titleHi : ca.title}
                </h3>
                <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                  {lang === 'hi' ? ca.contentHi : ca.content}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
};
