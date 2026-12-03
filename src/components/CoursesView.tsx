import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Award,
  CheckCircle2,
  Copy,
  CreditCard,
  Lock,
  PlayCircle,
  QrCode,
  Radio,
  Tag,
} from 'lucide-react';
import { apiRequest } from '../api';
import { AppSettings, Certificate, Course, Language, Lesson, UIControlConfig, UserProfile } from '../types';
import { strings, t } from '../i18n';

type CourseWithMeta = Course & { lessonCount: number; isEnrolled: boolean; completedCount: number };

interface CoursesViewProps {
  lang: Language;
  settings: AppSettings;
  user: UserProfile | null;
  courses: CourseWithMeta[];
  initialCourseId: string | null;
  onClearInitialCourse: () => void;
  onRequireAuth: () => void;
  onRefresh: () => void;
}

function getButtonConfig(uiControls: UIControlConfig[] | undefined, id: string, fallbackEn: string, fallbackHi: string) {
  const found = uiControls?.find((c) => c.id === id);
  return {
    visible: found ? found.visible : true,
    labelEn: found?.labelEn || fallbackEn,
    labelHi: found?.labelHi || fallbackHi,
  };
}

function toYouTubeEmbedUrl(url: string): string | null {
  if (!url) return null;
  try {
    const u = new URL(url);
    if (u.hostname.includes('youtube.com')) {
      if (u.pathname.startsWith('/embed/')) return url;
      const v = u.searchParams.get('v');
      if (v) return `https://www.youtube.com/embed/${v}`;
      if (u.pathname.startsWith('/live/')) {
        const id = u.pathname.split('/live/')[1]?.split('/')[0];
        if (id) return `https://www.youtube.com/embed/${id}`;
      }
    }
    if (u.hostname.includes('youtu.be')) {
      const id = u.pathname.replace('/', '');
      if (id) return `https://www.youtube.com/embed/${id}`;
    }
  } catch {
    return null;
  }
  return null;
}

function renderVideoStage(url: string, title: string, subtitle: string) {
  const ytEmbed = toYouTubeEmbedUrl(url);
  if (ytEmbed) {
    return (
      <div className="aspect-video w-full overflow-hidden rounded-lg border border-slate-200 bg-black dark:border-slate-800">
        <iframe
          src={ytEmbed}
          title={title}
          className="h-full w-full"
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
          allowFullScreen
        />
      </div>
    );
  }
  if (url && (url.endsWith('.mp4') || url.endsWith('.webm') || url.startsWith('data:video'))) {
    return (
      <div className="aspect-video w-full overflow-hidden rounded-lg border border-slate-200 bg-black dark:border-slate-800">
        <video src={url} controls className="h-full w-full" />
      </div>
    );
  }
  return (
    <div className="flex aspect-video flex-col items-center justify-center rounded-lg border border-slate-200 bg-[#0A1D37] p-6 text-center text-white dark:border-slate-800">
      <PlayCircle className="h-12 w-12 text-[#FF9933]" />
      <div className="mt-3 text-base font-semibold">{title}</div>
      <p className="mt-1 max-w-md text-xs text-slate-300">{subtitle}</p>
      {url && (
        <a
          href={url}
          target="_blank"
          rel="noreferrer"
          className="mt-3 rounded-lg bg-[#FF9933] px-3 py-1.5 text-xs font-semibold text-[#0A1D37]"
        >
          Open Stream Link
        </a>
      )}
    </div>
  );
}

export const CoursesView: React.FC<CoursesViewProps> = ({
  lang,
  settings,
  user,
  courses,
  initialCourseId,
  onClearInitialCourse,
  onRequireAuth,
  onRefresh,
}) => {
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [activeCourseId, setActiveCourseId] = useState<string | null>(initialCourseId);
  const [courseDetail, setCourseDetail] = useState<Course | null>(null);
  const [lessons, setLessons] = useState<(Lesson & { unlocked: boolean; completed: boolean })[]>([]);
  const [isEnrolled, setIsEnrolled] = useState(false);
  const [activeLessonId, setActiveLessonId] = useState<string | null>(null);
  const [loadingLessons, setLoadingLessons] = useState(false);

  const [checkoutCourse, setCheckoutCourse] = useState<CourseWithMeta | null>(null);
  const [couponCode, setCouponCode] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<'upi_qr' | 'razorpay'>(
    settings.paymentConfig?.mode === 'razorpay' ? 'razorpay' : 'upi_qr'
  );
  const [utrRef, setUtrRef] = useState('');
  const [checkoutBusy, setCheckoutBusy] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [claimedCert, setClaimedCert] = useState<Certificate | null>(null);

  const enrollBtnCfg = getButtonConfig(settings.uiControls, 'btn_enroll', 'Enroll Now', 'अभी जुड़ें');
  const certBtnCfg = getButtonConfig(
    settings.uiControls,
    'btn_certificate',
    'Generate Completion Certificate',
    'प्रमाणपत्र प्राप्त करें'
  );

  useEffect(() => {
    if (initialCourseId) {
      setActiveCourseId(initialCourseId);
      onClearInitialCourse();
    }
  }, [initialCourseId, onClearInitialCourse]);

  useEffect(() => {
    if (!activeCourseId) return;
    setLoadingLessons(true);
    apiRequest<{ course: Course; isEnrolled: boolean; lessons: (Lesson & { unlocked: boolean; completed: boolean })[] }>(
      `/api/courses/${activeCourseId}/lessons`
    )
      .then((res) => {
        setCourseDetail(res.course);
        setLessons(res.lessons);
        setIsEnrolled(res.isEnrolled);
        if (res.lessons.length > 0) {
          setActiveLessonId((prev) => (prev && res.lessons.some((l) => l.id === prev) ? prev : res.lessons[0].id));
        } else {
          setActiveLessonId(null);
        }
      })
      .finally(() => setLoadingLessons(false));
  }, [activeCourseId, user]);

  const categories = ['all', ...Array.from(new Set(courses.map((c) => c.category)))];
  const filtered = selectedCategory === 'all' ? courses : courses.filter((c) => c.category === selectedCategory);
  const activeCourse = courseDetail || courses.find((c) => c.id === activeCourseId) || null;
  const activeLesson = lessons.find((l) => l.id === activeLessonId) || null;

  const handleToggleLesson = async (lessonId: string) => {
    if (!user) {
      onRequireAuth();
      return;
    }
    const res = await apiRequest<{ lessonId: string; completed: boolean }>(`/api/lessons/${lessonId}/toggle-complete`, {
      method: 'POST',
    });
    setLessons((prev) => prev.map((l) => (l.id === lessonId ? { ...l, completed: res.completed } : l)));
    onRefresh();
  };

  const handleEnroll = async (course: Course, code?: string) => {
    if (!user) {
      onRequireAuth();
      return;
    }
    setCheckoutBusy(true);
    setFeedback(null);
    try {
      const res = await apiRequest<{ enrolled: boolean; status?: string; message?: string }>(
        '/api/enrollments/checkout',
        {
          method: 'POST',
          body: JSON.stringify({
            courseId: course.id,
            couponCode: code || undefined,
            paymentMethod: course.isFree ? 'free' : paymentMethod,
            transactionRef: utrRef || undefined,
          }),
        }
      );
      setCheckoutCourse(null);
      setCouponCode('');
      setUtrRef('');
      onRefresh();
      if (res.enrolled) {
        setIsEnrolled(true);
        if (activeCourseId === course.id) {
          const refreshed = await apiRequest<{
            course: Course;
            isEnrolled: boolean;
            lessons: (Lesson & { unlocked: boolean; completed: boolean })[];
          }>(`/api/courses/${course.id}/lessons`);
          setCourseDetail(refreshed.course);
          setLessons(refreshed.lessons);
          setIsEnrolled(refreshed.isEnrolled);
        } else {
          setActiveCourseId(course.id);
        }
        setFeedback(lang === 'hi' ? 'बैच में सफलतापूर्वक नामांकन हो गया।' : 'Enrolled in batch successfully.');
      } else {
        setFeedback(
          res.message || 'UPI payment submitted for verification. Your batch will unlock once Admin approves.'
        );
      }
    } catch (err: any) {
      setFeedback(err.message || 'Enrollment failed');
    } finally {
      setCheckoutBusy(false);
    }
  };

  const handleClaimCertificate = async (courseId: string) => {
    if (!user) {
      onRequireAuth();
      return;
    }
    setFeedback(null);
    try {
      const cert = await apiRequest<Certificate>('/api/certificates/claim', {
        method: 'POST',
        body: JSON.stringify({ courseId }),
      });
      setClaimedCert(cert);
    } catch (err: any) {
      setFeedback(err.message || 'Cannot issue certificate yet');
    }
  };

  if (activeCourse && activeCourseId) {
    const completedTotal = lessons.filter((l) => l.completed).length;
    const progressPct = lessons.length > 0 ? Math.round((completedTotal / lessons.length) * 100) : 0;
    const activeCourseMeta = courses.find((c) => c.id === activeCourse.id);

    return (
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <button
            onClick={() => {
              setActiveCourseId(null);
              setCourseDetail(null);
              setClaimedCert(null);
              setFeedback(null);
            }}
            className="inline-flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>{lang === 'hi' ? 'सभी बैच पर लौटें' : 'Back to all batches'}</span>
          </button>

          <div className="flex flex-wrap items-center gap-3">
            {!isEnrolled && enrollBtnCfg.visible && (
              <button
                onClick={() =>
                  activeCourse.isFree
                    ? handleEnroll(activeCourse)
                    : activeCourseMeta && setCheckoutCourse(activeCourseMeta)
                }
                className="rounded-lg bg-[#4B5320] px-4 py-2 text-sm font-semibold text-white hover:bg-[#3A4118] dark:bg-[#FF9933] dark:text-[#0A1D37]"
              >
                {activeCourse.isFree
                  ? t(strings.courses.enrollFree, lang)
                  : `${lang === 'hi' ? enrollBtnCfg.labelHi : enrollBtnCfg.labelEn} · ₹${activeCourse.price}`}
              </button>
            )}
            {isEnrolled && certBtnCfg.visible && (
              <button
                onClick={() => handleClaimCertificate(activeCourse.id)}
                className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-800 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
              >
                <Award className="h-4 w-4 text-[#D4AF37]" />
                <span>{lang === 'hi' ? certBtnCfg.labelHi : certBtnCfg.labelEn}</span>
              </button>
            )}
          </div>
        </div>

        {feedback && (
          <div className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-2.5 text-sm text-amber-900 dark:border-amber-900/50 dark:bg-amber-950/40 dark:text-amber-200">
            {feedback}
          </div>
        )}

        {claimedCert && (
          <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-900 dark:border-emerald-900/50 dark:bg-emerald-950/30 dark:text-emerald-200">
            Certificate issued: <span className="font-mono font-semibold">{claimedCert.certificateCode}</span> for{' '}
            {claimedCert.courseTitle}. Open your Profile tab to view & print it.
          </div>
        )}

        {/* Per-Course Live Stream Session */}
        {activeCourse.liveActive && (
          <div className="rounded-xl border border-red-300 bg-white p-5 dark:border-red-900/60 dark:bg-[#141B29]">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-red-600 dark:text-red-400">
                <Radio className="h-4 w-4" />
                <span className="text-xs font-bold uppercase tracking-wider">Live Class Active</span>
              </div>
              <span className="text-xs text-slate-500 dark:text-slate-400">
                {activeCourse.teacherName} · {activeCourse.title}
              </span>
            </div>
            <h3 className="mb-3 text-lg font-bold text-slate-900 dark:text-white">
              {activeCourse.liveTitle || `${activeCourse.title} Live Session`}
            </h3>
            {isEnrolled || user?.role !== 'student' ? (
              renderVideoStage(
                activeCourse.liveStreamUrl || '',
                activeCourse.liveTitle || 'Live Batch Class',
                'Live interactive class is broadcasting for this batch.'
              )
            ) : (
              <div className="rounded-lg border border-slate-200 bg-[#F6F7F4] p-4 text-sm text-slate-700 dark:border-slate-800 dark:bg-[#0B111C] dark:text-slate-300">
                Enroll in this batch to join the active live session.
              </div>
            )}
          </div>
        )}

        <div className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-[#141B29]">
          <div className="text-xs text-slate-500 dark:text-slate-400">
            {activeCourse.category} · {activeCourse.teacherName} · {activeCourse.durationText}
          </div>
          <h2 className="mt-1 text-2xl font-bold text-slate-900 dark:text-white">
            {lang === 'hi' ? activeCourse.titleHi : activeCourse.title}
          </h2>
          <p className="mt-2 max-w-3xl text-sm text-slate-600 dark:text-slate-300">
            {lang === 'hi' ? activeCourse.descriptionHi : activeCourse.description}
          </p>

          <div className="mt-4 max-w-md">
            <div className="mb-1 flex justify-between text-xs font-medium text-slate-600 dark:text-slate-300">
              <span>{t(strings.courses.lessonsCompleted, lang)}</span>
              <span className="font-mono tabular-nums">
                {completedTotal}/{lessons.length} ({progressPct}%)
              </span>
            </div>
            <div className="h-2 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
              <div
                className="h-full bg-[#4B5320] transition-all dark:bg-[#FF9933]"
                style={{ width: `${progressPct}%` }}
              />
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="rounded-xl border border-slate-200 bg-white p-4 lg:col-span-5 dark:border-slate-800 dark:bg-[#141B29]">
            <h3 className="mb-3 text-sm font-semibold text-slate-900 dark:text-white">
              {lang === 'hi' ? 'अध्याय और वीडियो कक्षाएं' : 'Curriculum & Video Lessons'}
            </h3>
            {loadingLessons ? (
              <div className="py-8 text-center text-sm text-slate-500">Loading curriculum...</div>
            ) : lessons.length === 0 ? (
              <div className="py-8 text-center text-sm text-slate-500">No lessons added yet.</div>
            ) : (
              <div className="space-y-2">
                {lessons.map((lesson, idx) => {
                  const isActive = lesson.id === activeLessonId;
                  return (
                    <button
                      key={lesson.id}
                      onClick={() => setActiveLessonId(lesson.id)}
                      className={`flex w-full items-start justify-between gap-3 rounded-lg border p-3 text-left transition-colors ${
                        isActive
                          ? 'border-[#4B5320] bg-[#F6F7F4] dark:border-[#FF9933] dark:bg-slate-800/70'
                          : 'border-slate-200 hover:bg-slate-50 dark:border-slate-800 dark:hover:bg-slate-800/40'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="text-[11px] text-slate-500 dark:text-slate-400">
                          0{idx + 1}. {lesson.chapterName} · {lesson.durationMinutes} min
                        </div>
                        <div className="mt-0.5 text-sm font-medium text-slate-900 dark:text-slate-100">
                          {lang === 'hi' ? lesson.titleHi : lesson.title}
                        </div>
                      </div>
                      <div className="shrink-0 pt-1">
                        {!lesson.unlocked ? (
                          <Lock className="h-4 w-4 text-slate-400" />
                        ) : lesson.completed ? (
                          <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                        ) : (
                          <PlayCircle className="h-4 w-4 text-[#4B5320] dark:text-[#FF9933]" />
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-6 lg:col-span-7 dark:border-slate-800 dark:bg-[#141B29]">
            {activeLesson ? (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3 dark:border-slate-800">
                  <div>
                    <div className="text-xs text-slate-500 dark:text-slate-400">{activeLesson.chapterName}</div>
                    <h3 className="text-lg font-semibold text-slate-900 dark:text-white">
                      {lang === 'hi' ? activeLesson.titleHi : activeLesson.title}
                    </h3>
                  </div>
                  {activeLesson.unlocked && (
                    <button
                      onClick={() => handleToggleLesson(activeLesson.id)}
                      className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                        activeLesson.completed
                          ? 'border border-emerald-300 bg-emerald-50 text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300'
                          : 'bg-[#4B5320] text-white hover:bg-[#3A4118] dark:bg-[#FF9933] dark:text-[#0A1D37]'
                      }`}
                    >
                      {activeLesson.completed
                        ? lang === 'hi'
                          ? 'पूर्ण चिह्नित'
                          : 'Completed'
                        : lang === 'hi'
                        ? 'पूर्ण के रूप में चिह्नित करें'
                        : 'Mark as Completed'}
                    </button>
                  )}
                </div>

                {activeLesson.unlocked ? (
                  <>
                    {renderVideoStage(
                      activeLesson.videoUrl,
                      lang === 'hi' ? activeLesson.titleHi : activeLesson.title,
                      `${activeLesson.description || 'Structured video module'} · ${activeLesson.durationMinutes} min`
                    )}
                    <div className="rounded-lg border border-slate-200 bg-[#F6F7F4] p-4 dark:border-slate-800 dark:bg-[#0B111C]">
                      <div className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                        {lang === 'hi' ? 'अध्ययन सारांश एवं मुख्य बिंदु' : 'Key Lecture Takeaways & Revision Notes'}
                      </div>
                      <p className="mt-2 text-sm leading-relaxed text-slate-700 dark:text-slate-300">
                        {activeLesson.notesSummary}
                      </p>
                    </div>
                  </>
                ) : (
                  <div className="flex flex-col items-center justify-center rounded-lg border border-slate-200 bg-slate-50 px-6 py-12 text-center dark:border-slate-800 dark:bg-slate-900/50">
                    <Lock className="h-8 w-8 text-slate-400" />
                    <p className="mt-3 text-sm font-medium text-slate-700 dark:text-slate-200">
                      {activeLesson.notesSummary}
                    </p>
                    {activeCourseMeta && (
                      <button
                        onClick={() => setCheckoutCourse(activeCourseMeta)}
                        className="mt-4 rounded-lg bg-[#4B5320] px-4 py-2 text-sm font-semibold text-white dark:bg-[#FF9933] dark:text-[#0A1D37]"
                      >
                        {lang === 'hi' ? enrollBtnCfg.labelHi : enrollBtnCfg.labelEn} · ₹{activeCourse.price}
                      </button>
                    )}
                  </div>
                )}
              </div>
            ) : (
              <div className="py-16 text-center text-sm text-slate-500">Select a lesson to start studying.</div>
            )}
          </div>
        </div>

        {/* Direct Owner UPI QR & Razorpay Checkout Modal */}
        {checkoutCourse && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
            <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-xl border border-slate-200 bg-white p-6 shadow-xl dark:border-slate-800 dark:bg-[#141B29]">
              <h3 className="text-lg font-semibold text-slate-900 dark:text-white">
                {lang === 'hi' ? 'सुरक्षित बैच भुगतान' : 'Direct Verified Batch Checkout'}
              </h3>
              <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">{checkoutCourse.title}</p>

              <div className="mt-4 rounded-lg border border-slate-200 bg-[#F6F7F4] p-3 text-sm dark:border-slate-800 dark:bg-[#0B111C]">
                <div className="flex justify-between">
                  <span>Batch Fee</span>
                  <span className="font-mono font-semibold tabular-nums">₹{checkoutCourse.price}</span>
                </div>
                <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  Coupons: <span className="font-mono">JAIHIND20</span> (20% off) ·{' '}
                  <span className="font-mono">AGNIVEER50</span> (50% off)
                </div>
              </div>

              <div className="mt-4">
                <label className="mb-1 flex items-center gap-1.5 text-xs font-medium text-slate-600 dark:text-slate-300">
                  <Tag className="h-3.5 w-3.5" />
                  <span>{t(strings.courses.applyCoupon, lang)}</span>
                </label>
                <input
                  value={couponCode}
                  onChange={(e) => setCouponCode(e.target.value)}
                  placeholder="JAIHIND20"
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm uppercase dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                />
              </div>

              {/* Payment Method Switcher */}
              <div className="mt-4">
                <div className="mb-2 text-xs font-medium text-slate-600 dark:text-slate-300">
                  Select Verified Owner Payment Method
                </div>
                <div className="flex gap-2">
                  {(settings.paymentConfig?.mode === 'upi_qr' || settings.paymentConfig?.mode === 'both') && (
                    <button
                      type="button"
                      onClick={() => setPaymentMethod('upi_qr')}
                      className={`flex flex-1 items-center justify-center gap-2 rounded-lg border px-3 py-2 text-xs font-semibold ${
                        paymentMethod === 'upi_qr'
                          ? 'border-[#4B5320] bg-[#4B5320]/10 text-[#4B5320] dark:border-[#FF9933] dark:text-[#FF9933]'
                          : 'border-slate-300 text-slate-600 dark:border-slate-700 dark:text-slate-300'
                      }`}
                    >
                      <QrCode className="h-4 w-4" />
                      <span>Direct UPI QR</span>
                    </button>
                  )}
                  {(settings.paymentConfig?.mode === 'razorpay' || settings.paymentConfig?.mode === 'both') && (
                    <button
                      type="button"
                      onClick={() => setPaymentMethod('razorpay')}
                      className={`flex flex-1 items-center justify-center gap-2 rounded-lg border px-3 py-2 text-xs font-semibold ${
                        paymentMethod === 'razorpay'
                          ? 'border-[#4B5320] bg-[#4B5320]/10 text-[#4B5320] dark:border-[#FF9933] dark:text-[#FF9933]'
                          : 'border-slate-300 text-slate-600 dark:border-slate-700 dark:text-slate-300'
                      }`}
                    >
                      <CreditCard className="h-4 w-4" />
                      <span>Razorpay</span>
                    </button>
                  )}
                </div>
              </div>

              {paymentMethod === 'upi_qr' && (
                <div className="mt-4 space-y-3 rounded-lg border border-slate-200 bg-[#F6F7F4] p-4 dark:border-slate-800 dark:bg-[#0B111C]">
                  <div className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                    Pay directly to: {settings.paymentConfig?.upiPayeeName || settings.appName}
                  </div>
                  {settings.paymentConfig?.upiQrUrl ? (
                    <img
                      src={settings.paymentConfig.upiQrUrl}
                      alt="Owner UPI QR Code"
                      referrerPolicy="no-referrer"
                      className="mx-auto h-48 w-48 rounded-lg border border-slate-300 bg-white object-contain p-2 dark:border-slate-700"
                    />
                  ) : (
                    <div className="rounded-lg border border-dashed border-slate-300 p-4 text-center text-xs text-slate-500">
                      Super Admin has not uploaded a QR image yet. Pay via UPI ID below.
                    </div>
                  )}
                  <div className="flex items-center justify-between rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-900">
                    <span className="font-mono font-semibold text-slate-900 dark:text-white">
                      {settings.paymentConfig?.upiId || 'Not configured'}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        settings.paymentConfig?.upiId &&
                        navigator.clipboard?.writeText(settings.paymentConfig.upiId)
                      }
                      className="inline-flex items-center gap-1 text-[#4B5320] dark:text-[#FF9933]"
                    >
                      <Copy className="h-3.5 w-3.5" />
                      <span>Copy UPI</span>
                    </button>
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-300">
                      UPI Transaction / UTR Reference Number
                    </label>
                    <input
                      value={utrRef}
                      onChange={(e) => setUtrRef(e.target.value)}
                      placeholder="e.g. 429108441298"
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-mono dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                    />
                  </div>
                </div>
              )}

              {paymentMethod === 'razorpay' && (
                <div className="mt-4 rounded-lg border border-slate-200 bg-[#F6F7F4] p-4 text-xs text-slate-700 dark:border-slate-800 dark:bg-[#0B111C] dark:text-slate-300">
                  {settings.paymentConfig?.razorpayKeyId ? (
                    <div>
                      Connected Merchant Key ID:{' '}
                      <span className="font-mono font-semibold">{settings.paymentConfig.razorpayKeyId}</span>
                      <p className="mt-1 text-slate-500">
                        All Razorpay payments settle directly into the Super Admin’s verified Razorpay account.
                      </p>
                    </div>
                  ) : (
                    <div className="text-amber-700 dark:text-amber-300">
                      Razorpay Key ID is not configured yet in Super Admin → Payment Gateway. Please switch to Direct UPI QR or ask Super Admin to connect Razorpay.
                    </div>
                  )}
                </div>
              )}

              <div className="mt-5 flex justify-end gap-2">
                <button
                  onClick={() => setCheckoutCourse(null)}
                  className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 dark:border-slate-700 dark:text-slate-300"
                >
                  Cancel
                </button>
                <button
                  disabled={checkoutBusy}
                  onClick={() => handleEnroll(checkoutCourse, couponCode)}
                  className="rounded-lg bg-[#4B5320] px-4 py-2 text-sm font-semibold text-white hover:bg-[#3A4118] disabled:opacity-50 dark:bg-[#FF9933] dark:text-[#0A1D37]"
                >
                  {checkoutBusy ? 'Processing...' : paymentMethod === 'upi_qr' ? 'Submit UTR & Enroll' : 'Pay & Unlock'}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-900 dark:text-white">
            {t(strings.home.featuredBatches, lang)}
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            {lang === 'hi'
              ? 'अपनी परीक्षा श्रेणी के अनुसार बैच चुनें और अध्यायवार वीडियो एवं लाइव कक्षाएं शुरू करें।'
              : 'Select an Agniveer or Foundation batch for video lectures, live sessions, notes, and certificates.'}
          </p>
        </div>

        <div className="flex flex-wrap gap-1 rounded-lg bg-slate-200/70 p-1 dark:bg-slate-800">
          {categories.map((cat) => (
            <button
              key={cat}
              onClick={() => setSelectedCategory(cat)}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                selectedCategory === cat
                  ? 'bg-white text-slate-900 shadow-xs dark:bg-[#141B29] dark:text-white'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
              }`}
            >
              {cat === 'all' ? t(strings.courses.allCategories, lang) : cat}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
        {filtered.map((course) => {
          const pct =
            course.lessonCount > 0 ? Math.round((course.completedCount / course.lessonCount) * 100) : 0;
          return (
            <div
              key={course.id}
              className="flex flex-col overflow-hidden rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-[#141B29]"
            >
              <div className="aspect-[4/3] w-full overflow-hidden bg-slate-100 dark:bg-slate-800">
                <img
                  src={course.thumbnailUrl}
                  alt={course.title}
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover"
                />
              </div>
              <div className="flex flex-1 flex-col justify-between p-5">
                <div>
                  <div className="text-xs text-slate-500 dark:text-slate-400">
                    {course.category} · {course.teacherName} · {course.durationText}
                    {course.liveActive && ' · LIVE NOW'}
                  </div>
                  <h3 className="mt-1.5 text-lg font-semibold text-slate-900 dark:text-white">
                    {lang === 'hi' ? course.titleHi : course.title}
                  </h3>
                  <p className="mt-2 line-clamp-2 text-sm text-slate-600 dark:text-slate-300">
                    {lang === 'hi' ? course.descriptionHi : course.description}
                  </p>
                </div>

                <div className="mt-5 space-y-3 border-t border-slate-100 pt-4 dark:border-slate-800">
                  {course.isEnrolled && (
                    <div>
                      <div className="mb-1 flex justify-between text-xs text-slate-500 dark:text-slate-400">
                        <span>{t(strings.courses.enrolled, lang)}</span>
                        <span className="font-mono tabular-nums">{pct}%</span>
                      </div>
                      <div className="h-1.5 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
                        <div className="h-full bg-[#4B5320] dark:bg-[#FF9933]" style={{ width: `${pct}%` }} />
                      </div>
                    </div>
                  )}

                  <div className="flex items-center justify-between">
                    <span className="font-mono text-base font-bold tabular-nums text-[#4B5320] dark:text-[#D4AF37]">
                      {course.isFree ? (lang === 'hi' ? 'निःशुल्क' : 'Free') : `₹${course.price}`}
                    </span>
                    <button
                      onClick={() => setActiveCourseId(course.id)}
                      className="rounded-lg bg-[#0A1D37] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#132f57] whitespace-nowrap shrink-0 dark:bg-[#FF9933] dark:text-[#0A1D37]"
                    >
                      {course.isEnrolled
                        ? t(strings.courses.openClassroom, lang)
                        : lang === 'hi'
                        ? 'विवरण देखें'
                        : 'View Batch'}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
