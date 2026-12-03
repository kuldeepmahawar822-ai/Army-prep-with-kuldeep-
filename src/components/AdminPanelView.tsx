import React, { useEffect, useState } from 'react';
import {
  BarChart3,
  BookPlus,
  CheckCircle2,
  ClipboardPlus,
  CreditCard,
  Edit3,
  Eye,
  EyeOff,
  FilePlus2,
  HardDrive,
  ImagePlus,
  Megaphone,
  Radio,
  RotateCcw,
  Shield,
  Sliders,
  Trash2,
  Users,
} from 'lucide-react';
import { apiRequest } from '../api';
import { GoogleDriveWorkspace } from './GoogleDriveWorkspace';
import {
  ActivityLog,
  AppSettings,
  Course,
  Doubt,
  Lesson,
  PaymentRecord,
  Test,
  UIControlConfig,
  UserProfile,
} from '../types';

interface AdminPanelViewProps {
  user: UserProfile;
  settings: AppSettings;
  courses: (Course & { lessonCount: number; isEnrolled: boolean; completedCount: number })[];
  tests: Test[];
  onSettingsUpdated: (s: AppSettings) => void;
  onRefreshAll: () => void;
}

type AdminSection = 'overview' | 'branding' | 'payments' | 'courses' | 'drive' | 'tests' | 'ui_editor' | 'content' | 'staff';

export const AdminPanelView: React.FC<AdminPanelViewProps> = ({
  user,
  settings,
  courses,
  tests,
  onSettingsUpdated,
  onRefreshAll,
}) => {
  const isSuperAdmin = user.role === 'super_admin';
  const [section, setSection] = useState<AdminSection>('overview');
  const [toast, setToast] = useState<string | null>(null);

  const [overview, setOverview] = useState<{
    totalStudents: number;
    totalRevenue: number;
    totalCourses: number;
    totalTests: number;
    totalAttempts: number;
    openDoubts: number;
    recentPayments: PaymentRecord[];
    activityLogs: ActivityLog[];
  } | null>(null);

  // Staff / Users
  const [usersList, setUsersList] = useState<UserProfile[]>([]);
  const [staffName, setStaffName] = useState('');
  const [staffEmail, setStaffEmail] = useState('');
  const [staffMobile, setStaffMobile] = useState('');
  const [staffRole, setStaffRole] = useState<'admin' | 'teacher'>('teacher');
  const [staffPassword, setStaffPassword] = useState('Armyprep@02');

  // Branding
  const [brandForm, setBrandForm] = useState<AppSettings>(settings);
  const [savingBrand, setSavingBrand] = useState(false);

  // Payment Gateway (UPI QR & Razorpay)
  const [payMode, setPayMode] = useState<'upi_qr' | 'razorpay' | 'both'>(settings.paymentConfig?.mode || 'both');
  const [upiId, setUpiId] = useState(settings.paymentConfig?.upiId || '');
  const [upiPayeeName, setUpiPayeeName] = useState(settings.paymentConfig?.upiPayeeName || '');
  const [upiQrUrl, setUpiQrUrl] = useState(settings.paymentConfig?.upiQrUrl || '');
  const [razorpayKeyId, setRazorpayKeyId] = useState(settings.paymentConfig?.razorpayKeyId || '');
  const [razorpayKeySecret, setRazorpayKeySecret] = useState('');
  const [savingPay, setSavingPay] = useState(false);

  // UI Button Editor
  const [uiDraft, setUiDraft] = useState<UIControlConfig[]>(settings.uiControls || []);

  // Courses CRUD + Per-Course Live + Per-Course Video Lessons
  const [courseTitle, setCourseTitle] = useState('');
  const [courseCategory, setCourseCategory] = useState('Indian Army Agniveer GD');
  const [coursePrice, setCoursePrice] = useState('799');
  const [courseIsFree, setCourseIsFree] = useState(false);
  const [courseDuration, setCourseDuration] = useState('4 Months');
  const [courseDesc, setCourseDesc] = useState('');
  const [editingCourse, setEditingCourse] = useState<Course | null>(null);

  const [managedCourseId, setManagedCourseId] = useState(courses[0]?.id || '');
  const [courseLessons, setCourseLessons] = useState<Lesson[]>([]);
  const [liveTitle, setLiveTitle] = useState('');
  const [liveUrl, setLiveUrl] = useState('');

  const [lessonChapter, setLessonChapter] = useState('Unit 01 · Video Lecture');
  const [lessonTitle, setLessonTitle] = useState('');
  const [lessonDuration, setLessonDuration] = useState('30');
  const [lessonProvider, setLessonProvider] = useState<'youtube' | 'mp4' | 'recorded'>('youtube');
  const [lessonVideoUrl, setLessonVideoUrl] = useState('');
  const [lessonNotes, setLessonNotes] = useState('');

  // Test builder
  const [testTitle, setTestTitle] = useState('');
  const [testCategory, setTestCategory] = useState('Daily Quiz');
  const [testSubject, setTestSubject] = useState('General Knowledge');
  const [testDuration, setTestDuration] = useState('15');
  const [testMarksPerQ, setTestMarksPerQ] = useState('2');
  const [testNegative, setTestNegative] = useState('0.5');
  const [qText, setQText] = useState('');
  const [qOptA, setQOptA] = useState('');
  const [qOptB, setQOptB] = useState('');
  const [qOptC, setQOptC] = useState('');
  const [qOptD, setQOptD] = useState('');
  const [qCorrect, setQCorrect] = useState<'A' | 'B' | 'C' | 'D'>('A');
  const [qExplanation, setQExplanation] = useState('');
  const [draftQuestions, setDraftQuestions] = useState<any[]>([]);

  // Doubts, CA, Alerts
  const [doubts, setDoubts] = useState<Doubt[]>([]);
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});
  const [caTitle, setCaTitle] = useState('');
  const [caCategory, setCaCategory] = useState('Defence');
  const [caFrequency, setCaFrequency] = useState<'Daily' | 'Weekly' | 'Monthly'>('Daily');
  const [caContent, setCaContent] = useState('');
  const [notifTitle, setNotifTitle] = useState('');
  const [notifBody, setNotifBody] = useState('');

  useEffect(() => {
    setBrandForm(settings);
    if (settings.paymentConfig) {
      setPayMode(settings.paymentConfig.mode);
      setUpiId(settings.paymentConfig.upiId);
      setUpiPayeeName(settings.paymentConfig.upiPayeeName);
      setUpiQrUrl(settings.paymentConfig.upiQrUrl);
      setRazorpayKeyId(settings.paymentConfig.razorpayKeyId);
    }
    if (settings.uiControls) setUiDraft(settings.uiControls);
  }, [settings]);

  useEffect(() => {
    if (!managedCourseId && courses[0]?.id) {
      setManagedCourseId(courses[0].id);
    }
  }, [courses, managedCourseId]);

  const loadManagedCourseLessons = (cid: string) => {
    if (!cid) return;
    apiRequest<{ course: Course; lessons: Lesson[] }>(`/api/courses/${cid}/lessons`)
      .then((res) => {
        setCourseLessons(res.lessons);
        setLiveTitle(res.course.liveTitle || '');
        setLiveUrl(res.course.liveStreamUrl || '');
      })
      .catch(() => setCourseLessons([]));
  };

  useEffect(() => {
    if (section === 'courses' && managedCourseId) {
      loadManagedCourseLessons(managedCourseId);
    }
  }, [section, managedCourseId]);

  const loadAdminData = () => {
    apiRequest<any>('/api/admin/overview').then(setOverview).catch(() => {});
    apiRequest<Doubt[]>('/api/doubts').then(setDoubts).catch(() => {});
    if (user.role === 'super_admin' || user.role === 'admin') {
      apiRequest<UserProfile[]>('/api/admin/users').then(setUsersList).catch(() => {});
    }
  };

  useEffect(() => {
    loadAdminData();
  }, [user.role]);

  const notify = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 4000);
  };

  const readFileAsDataUrl = (file: File, cb: (dataUrl: string) => void) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') cb(reader.result);
    };
    reader.readAsDataURL(file);
  };

  const saveBranding = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingBrand(true);
    try {
      const updated = await apiRequest<AppSettings>('/api/settings', {
        method: 'PUT',
        body: JSON.stringify(brandForm),
      });
      onSettingsUpdated(updated);
      loadAdminData();
      notify('Custom app logo and branding settings saved.');
    } catch (err: any) {
      notify(err.message || 'Failed to save branding');
    } finally {
      setSavingBrand(false);
    }
  };

  const savePaymentConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingPay(true);
    try {
      const updated = await apiRequest<AppSettings>('/api/settings/payment', {
        method: 'PUT',
        body: JSON.stringify({
          mode: payMode,
          upiId,
          upiPayeeName,
          upiQrUrl,
          razorpayKeyId,
          razorpayKeySecret: razorpayKeySecret || undefined,
          razorpayEnabled: Boolean(razorpayKeyId.trim()),
        }),
      });
      setRazorpayKeySecret('');
      onSettingsUpdated(updated);
      loadAdminData();
      notify('Direct UPI QR & Razorpay gateway saved securely.');
    } catch (err: any) {
      notify(err.message || 'Could not update payment configuration');
    } finally {
      setSavingPay(false);
    }
  };

  const handleVerifyPayment = async (paymentId: string, decision: 'approve' | 'reject') => {
    await apiRequest(`/api/admin/payments/${paymentId}/verify`, {
      method: 'POST',
      body: JSON.stringify({ decision }),
    });
    loadAdminData();
    onRefreshAll();
    notify(decision === 'approve' ? 'Payment verified & batch unlocked for student.' : 'Payment marked rejected.');
  };

  const handleCreateOrUpdateCourse = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingCourse) {
        await apiRequest(`/api/courses/${editingCourse.id}`, {
          method: 'PATCH',
          body: JSON.stringify({
            title: courseTitle,
            category: courseCategory,
            price: courseIsFree ? 0 : Number(coursePrice),
            durationText: courseDuration,
            description: courseDesc,
          }),
        });
        setEditingCourse(null);
        notify('Course updated successfully.');
      } else {
        await apiRequest('/api/courses', {
          method: 'POST',
          body: JSON.stringify({
            title: courseTitle,
            category: courseCategory,
            price: courseIsFree ? 0 : Number(coursePrice),
            isFree: courseIsFree,
            durationText: courseDuration,
            description: courseDesc,
            isPublished: true,
          }),
        });
        notify('Batch created and published.');
      }
      setCourseTitle('');
      setCourseDesc('');
      onRefreshAll();
      loadAdminData();
    } catch (err: any) {
      notify(err.message || 'Could not save batch');
    }
  };

  const startEditCourse = (c: Course) => {
    setEditingCourse(c);
    setCourseTitle(c.title);
    setCourseCategory(c.category);
    setCoursePrice(String(c.price));
    setCourseIsFree(c.isFree);
    setCourseDuration(c.durationText);
    setCourseDesc(c.description);
  };

  const handleDeleteCourse = async (courseId: string, title: string) => {
    await apiRequest(`/api/courses/${courseId}`, { method: 'DELETE' });
    if (managedCourseId === courseId) {
      setManagedCourseId('');
      setCourseLessons([]);
    }
    onRefreshAll();
    loadAdminData();
    notify(`Deleted course "${title}".`);
  };

  const handleTogglePublish = async (courseId: string, current: boolean) => {
    await apiRequest(`/api/courses/${courseId}`, {
      method: 'PATCH',
      body: JSON.stringify({ isPublished: !current }),
    });
    onRefreshAll();
  };

  const handleToggleLiveForCourse = async (active: boolean) => {
    if (!managedCourseId) return;
    await apiRequest(`/api/courses/${managedCourseId}`, {
      method: 'PATCH',
      body: JSON.stringify({
        liveActive: active,
        liveTitle: liveTitle || 'Live Class Session',
        liveStreamUrl: liveUrl,
      }),
    });
    onRefreshAll();
    notify(active ? 'Live class started for this course!' : 'Live class ended for this course.');
  };

  const handleAddLesson = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!managedCourseId) return;
    await apiRequest(`/api/courses/${managedCourseId}/lessons`, {
      method: 'POST',
      body: JSON.stringify({
        chapterName: lessonChapter,
        title: lessonTitle,
        durationMinutes: Number(lessonDuration),
        videoProvider: lessonProvider,
        videoUrl: lessonVideoUrl,
        notesSummary: lessonNotes,
        isFreePreview: false,
      }),
    });
    setLessonTitle('');
    setLessonVideoUrl('');
    setLessonNotes('');
    loadManagedCourseLessons(managedCourseId);
    onRefreshAll();
    notify('Video lesson added to selected course.');
  };

  const handleDeleteLesson = async (lessonId: string) => {
    await apiRequest(`/api/lessons/${lessonId}`, { method: 'DELETE' });
    loadManagedCourseLessons(managedCourseId);
    onRefreshAll();
    notify('Video lesson deleted.');
  };

  const saveUiControls = async (reset = false) => {
    const updated = await apiRequest<AppSettings>('/api/settings/ui-controls', {
      method: 'PUT',
      body: JSON.stringify(reset ? { reset: true } : { uiControls: uiDraft }),
    });
    onSettingsUpdated(updated);
    setUiDraft(updated.uiControls);
    notify(reset ? 'App buttons restored to defaults.' : 'Button edits & visibility saved across the app.');
  };

  const addQuestionToDraft = () => {
    if (!qText.trim() || !qOptA.trim() || !qOptB.trim() || !qOptC.trim() || !qOptD.trim()) return;
    setDraftQuestions((prev) => [
      ...prev,
      {
        questionText: qText.trim(),
        optionA: qOptA.trim(),
        optionB: qOptB.trim(),
        optionC: qOptC.trim(),
        optionD: qOptD.trim(),
        correctOption: qCorrect,
        explanation: qExplanation.trim(),
      },
    ]);
    setQText('');
    setQOptA('');
    setQOptB('');
    setQOptC('');
    setQOptD('');
    setQExplanation('');
  };

  const handlePublishTest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (draftQuestions.length === 0) {
      notify('Add at least 1 question before publishing.');
      return;
    }
    await apiRequest('/api/tests', {
      method: 'POST',
      body: JSON.stringify({
        title: testTitle,
        category: testCategory,
        subject: testSubject,
        durationMinutes: Number(testDuration),
        marksPerQuestion: Number(testMarksPerQ),
        negativeMarks: Number(testNegative),
        isFree: true,
        questions: draftQuestions,
      }),
    });
    setTestTitle('');
    setDraftQuestions([]);
    onRefreshAll();
    loadAdminData();
    notify('Online test published.');
  };

  const handleDeleteTest = async (testId: string) => {
    await apiRequest(`/api/tests/${testId}`, { method: 'DELETE' });
    onRefreshAll();
    notify('Test deleted.');
  };

  const handleReplyDoubt = async (doubtId: string) => {
    const reply = replyDrafts[doubtId];
    if (!reply?.trim()) return;
    const updated = await apiRequest<Doubt>(`/api/doubts/${doubtId}/reply`, {
      method: 'POST',
      body: JSON.stringify({ reply }),
    });
    setDoubts((prev) => prev.map((d) => (d.id === doubtId ? updated : d)));
    setReplyDrafts((prev) => ({ ...prev, [doubtId]: '' }));
    notify('Doubt reply sent to student.');
  };

  const handlePublishCA = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiRequest('/api/current-affairs', {
      method: 'POST',
      body: JSON.stringify({ title: caTitle, category: caCategory, frequency: caFrequency, content: caContent }),
    });
    setCaTitle('');
    setCaContent('');
    onRefreshAll();
    notify('Current affairs published.');
  };

  const handleBroadcast = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiRequest('/api/notifications', {
      method: 'POST',
      body: JSON.stringify({ title: notifTitle, body: notifBody, category: 'Announcement' }),
    });
    setNotifTitle('');
    setNotifBody('');
    onRefreshAll();
    notify('Announcement sent.');
  };

  const handleCreateStaff = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiRequest('/api/admin/staff', {
        method: 'POST',
        body: JSON.stringify({
          fullName: staffName,
          email: staffEmail,
          mobile: staffMobile,
          role: staffRole,
          password: staffPassword,
        }),
      });
      setStaffName('');
      setStaffEmail('');
      setStaffMobile('');
      loadAdminData();
      notify(`New ${staffRole} account created.`);
    } catch (err: any) {
      notify(err.message || 'Could not create staff');
    }
  };

  const handleToggleBlock = async (targetId: string) => {
    await apiRequest(`/api/admin/users/${targetId}/block`, { method: 'PATCH' });
    loadAdminData();
  };

  const managedCourse = courses.find((c) => c.id === managedCourseId) || null;

  const navItems: { id: AdminSection; label: string; icon: React.ReactNode; superOnly?: boolean; hideForTeacher?: boolean }[] = [
    { id: 'overview', label: 'Analytics & Payments', icon: <BarChart3 className="h-4 w-4" /> },
    { id: 'courses', label: 'Courses, Videos & Live', icon: <BookPlus className="h-4 w-4" /> },
    { id: 'drive', label: 'Google Drive & Cloud', icon: <HardDrive className="h-4 w-4" /> },
    { id: 'payments', label: 'UPI QR & Razorpay', icon: <CreditCard className="h-4 w-4" />, superOnly: true },
    { id: 'ui_editor', label: 'UI & Button Editor', icon: <Sliders className="h-4 w-4" />, hideForTeacher: true },
    { id: 'branding', label: 'App Logo & Branding', icon: <ImagePlus className="h-4 w-4" />, superOnly: true },
    { id: 'tests', label: 'Test Builder', icon: <ClipboardPlus className="h-4 w-4" /> },
    { id: 'content', label: 'Doubts, CA & Alerts', icon: <Megaphone className="h-4 w-4" /> },
    { id: 'staff', label: 'Staff & Cadets', icon: <Users className="h-4 w-4" />, hideForTeacher: true },
  ];

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      <aside className="rounded-xl border border-slate-200 bg-white p-4 lg:col-span-3 dark:border-slate-800 dark:bg-[#141B29]">
        <div className="border-b border-slate-100 pb-3 dark:border-slate-800">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#4B5320] dark:text-[#FF9933]">
            <Shield className="h-4 w-4" />
            <span>{user.role.replace('_', ' ').toUpperCase()}</span>
          </div>
          <div className="mt-1 text-base font-bold text-slate-900 dark:text-white">{user.fullName}</div>
        </div>

        <nav className="mt-3 space-y-1">
          {navItems
            .filter((item) => !item.superOnly || isSuperAdmin)
            .filter((item) => !item.hideForTeacher || user.role !== 'teacher')
            .map((item) => (
              <button
                key={item.id}
                onClick={() => setSection(item.id)}
                className={`flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-sm font-medium transition-colors ${
                  section === item.id
                    ? 'bg-[#4B5320] text-white dark:bg-[#FF9933] dark:text-[#0A1D37]'
                    : 'text-slate-700 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800/70'
                }`}
              >
                {item.icon}
                <span>{item.label}</span>
              </button>
            ))}
        </nav>
      </aside>

      <div className="space-y-6 lg:col-span-9">
        {toast && (
          <div className="flex items-center gap-2 rounded-lg border border-emerald-300 bg-emerald-50 px-4 py-2.5 text-sm font-medium text-emerald-900 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-200">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span>{toast}</span>
          </div>
        )}

        {section === 'overview' && overview && (
          <div className="space-y-6">
            <div className="grid grid-cols-2 gap-4 md:grid-cols-3">
              <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#141B29]">
                <div className="text-xs text-slate-500 dark:text-slate-400">Registered Cadets</div>
                <div className="mt-1 font-mono text-2xl font-bold tabular-nums text-slate-900 dark:text-white">
                  {overview.totalStudents}
                </div>
              </div>
              <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#141B29]">
                <div className="text-xs text-slate-500 dark:text-slate-400">Verified Revenue</div>
                <div className="mt-1 font-mono text-2xl font-bold tabular-nums text-[#4B5320] dark:text-[#FF9933]">
                  ₹{overview.totalRevenue}
                </div>
              </div>
              <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#141B29]">
                <div className="text-xs text-slate-500 dark:text-slate-400">Exam Attempts</div>
                <div className="mt-1 font-mono text-2xl font-bold tabular-nums text-slate-900 dark:text-white">
                  {overview.totalAttempts}
                </div>
              </div>
              <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#141B29]">
                <div className="text-xs text-slate-500 dark:text-slate-400">Courses</div>
                <div className="mt-1 font-mono text-2xl font-bold tabular-nums text-slate-900 dark:text-white">
                  {overview.totalCourses}
                </div>
              </div>
              <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#141B29]">
                <div className="text-xs text-slate-500 dark:text-slate-400">Mock Tests</div>
                <div className="mt-1 font-mono text-2xl font-bold tabular-nums text-slate-900 dark:text-white">
                  {overview.totalTests}
                </div>
              </div>
              <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#141B29]">
                <div className="text-xs text-slate-500 dark:text-slate-400">Pending Doubts</div>
                <div className="mt-1 font-mono text-2xl font-bold tabular-nums text-amber-600 dark:text-amber-400">
                  {overview.openDoubts}
                </div>
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-[#141B29]">
              <h3 className="text-base font-semibold text-slate-900 dark:text-white">
                Direct UPI QR & Razorpay Payments Verification
              </h3>
              <div className="mt-3 overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-slate-200 text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
                      <th className="py-2 pr-3">Student</th>
                      <th className="py-2 pr-3">Course</th>
                      <th className="py-2 pr-3">Method / UTR</th>
                      <th className="py-2 pr-3 text-right">Amount</th>
                      <th className="py-2 text-right">Status / Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {overview.recentPayments.map((p) => (
                      <tr key={p.id}>
                        <td className="py-2.5 pr-3 text-xs font-medium">{p.studentName || p.receiptNumber}</td>
                        <td className="py-2.5 pr-3 text-xs">{p.courseTitle}</td>
                        <td className="py-2.5 pr-3 font-mono text-xs">
                          {p.paymentMethod} {p.transactionRef ? `· ${p.transactionRef}` : ''}
                        </td>
                        <td className="py-2.5 pr-3 text-right font-mono font-semibold tabular-nums">₹{p.amount}</td>
                        <td className="py-2.5 text-right">
                          {p.status === 'pending_verification' && (isSuperAdmin || user.role === 'admin') ? (
                            <div className="inline-flex gap-1.5">
                              <button
                                onClick={() => handleVerifyPayment(p.id, 'approve')}
                                className="rounded bg-emerald-700 px-2.5 py-1 text-xs font-semibold text-white"
                              >
                                Approve
                              </button>
                              <button
                                onClick={() => handleVerifyPayment(p.id, 'reject')}
                                className="rounded border border-red-300 px-2.5 py-1 text-xs font-semibold text-red-600"
                              >
                                Reject
                              </button>
                            </div>
                          ) : (
                            <span className="font-mono text-xs uppercase text-slate-600 dark:text-slate-300">
                              {p.status}
                            </span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {isSuperAdmin && overview.activityLogs.length > 0 && (
              <div className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-[#141B29]">
                <h3 className="text-base font-semibold text-slate-900 dark:text-white">Super Admin Audit Log</h3>
                <div className="mt-3 divide-y divide-slate-100 text-xs dark:divide-slate-800">
                  {overview.activityLogs.map((log) => (
                    <div key={log.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5">
                      <div>
                        <span className="font-semibold text-slate-900 dark:text-white">{log.actorName}</span> ·{' '}
                        <span className="font-mono text-[#4B5320] dark:text-[#FF9933]">{log.action}</span> —{' '}
                        <span className="text-slate-600 dark:text-slate-300">{log.details}</span>
                      </div>
                      <span className="font-mono text-slate-400">{log.createdAt.slice(0, 10)}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* DIRECT UPI QR & RAZORPAY SETTINGS */}
        {section === 'payments' && isSuperAdmin && (
          <form
            onSubmit={savePaymentConfig}
            className="space-y-6 rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-[#141B29]"
          >
            <div>
              <h2 className="text-xl font-bold text-slate-900 dark:text-white">
                Direct Owner Payment Setup (UPI QR & Razorpay)
              </h2>
              <p className="text-sm text-slate-500 dark:text-slate-400">
                Configure your personal UPI QR code and Razorpay Merchant credentials so 100% of student fees go directly to your account.
              </p>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-600 dark:text-slate-300">
                Active Checkout Mode
              </label>
              <select
                value={payMode}
                onChange={(e) => setPayMode(e.target.value as 'upi_qr' | 'razorpay' | 'both')}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900 dark:text-white"
              >
                <option value="both">Both Direct UPI QR & Razorpay</option>
                <option value="upi_qr">Direct UPI QR Code Only</option>
                <option value="razorpay">Razorpay Only</option>
              </select>
            </div>

            <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
              <div className="space-y-3 rounded-lg border border-slate-200 bg-[#F6F7F4] p-4 dark:border-slate-800 dark:bg-[#0B111C]">
                <div className="text-sm font-semibold text-slate-900 dark:text-white">My Direct UPI QR Code</div>
                <input
                  value={upiPayeeName}
                  onChange={(e) => setUpiPayeeName(e.target.value)}
                  placeholder="Account / Payee Name"
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                />
                <input
                  value={upiId}
                  onChange={(e) => setUpiId(e.target.value)}
                  placeholder="Your UPI ID (e.g. kuldeep@okicici)"
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-mono dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                />
                <div className="flex items-center gap-4">
                  {upiQrUrl ? (
                    <img
                      src={upiQrUrl}
                      alt="UPI QR"
                      className="h-24 w-24 rounded-lg border border-slate-300 bg-white object-contain p-1"
                    />
                  ) : (
                    <div className="flex h-24 w-24 items-center justify-center rounded-lg border border-dashed border-slate-400 text-[11px] text-slate-500">
                      No QR uploaded
                    </div>
                  )}
                  <label className="cursor-pointer rounded-lg bg-[#0A1D37] px-3 py-2 text-xs font-semibold text-white dark:bg-[#FF9933] dark:text-[#0A1D37]">
                    Upload My QR Image
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) =>
                        e.target.files?.[0] && readFileAsDataUrl(e.target.files[0], setUpiQrUrl)
                      }
                    />
                  </label>
                </div>
              </div>

              <div className="space-y-3 rounded-lg border border-slate-200 bg-[#F6F7F4] p-4 dark:border-slate-800 dark:bg-[#0B111C]">
                <div className="text-sm font-semibold text-slate-900 dark:text-white">Razorpay Merchant Connect</div>
                <div>
                  <label className="mb-1 block text-xs text-slate-500">Razorpay Key ID (rzp_live_... / rzp_test_...)</label>
                  <input
                    value={razorpayKeyId}
                    onChange={(e) => setRazorpayKeyId(e.target.value)}
                    placeholder="rzp_live_xxxxxxxxxxxx"
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-mono dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs text-slate-500">
                    Razorpay Key Secret (Stored server-side only)
                  </label>
                  <input
                    type="password"
                    value={razorpayKeySecret}
                    onChange={(e) => setRazorpayKeySecret(e.target.value)}
                    placeholder="Leave blank to keep existing secret"
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-mono dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                  />
                </div>
              </div>
            </div>

            <button
              type="submit"
              disabled={savingPay}
              className="rounded-lg bg-[#4B5320] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#3A4118] disabled:opacity-50 dark:bg-[#FF9933] dark:text-[#0A1D37]"
            >
              {savingPay ? 'Saving...' : 'Save Payment Gateway Settings'}
            </button>
          </form>
        )}

        {/* COURSES, PER-COURSE VIDEOS & PER-COURSE LIVE CLASSES */}
        {section === 'courses' && (
          <div className="space-y-6">
            {/* Add / Edit Course */}
            <form
              onSubmit={handleCreateOrUpdateCourse}
              className="space-y-4 rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-[#141B29]"
            >
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-semibold text-slate-900 dark:text-white">
                  {editingCourse ? `Edit Course: ${editingCourse.title}` : 'Add New Course / Batch'}
                </h3>
                {editingCourse && (
                  <button
                    type="button"
                    onClick={() => {
                      setEditingCourse(null);
                      setCourseTitle('');
                      setCourseDesc('');
                    }}
                    className="text-xs font-medium text-slate-500 hover:underline"
                  >
                    Cancel Edit
                  </button>
                )}
              </div>
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <input
                  required
                  value={courseTitle}
                  onChange={(e) => setCourseTitle(e.target.value)}
                  placeholder="Batch Title (e.g. Agniveer Tradesman 2026)"
                  className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                />
                <input
                  required
                  value={courseCategory}
                  onChange={(e) => setCourseCategory(e.target.value)}
                  placeholder="Category"
                  className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                />
                <input
                  value={courseDuration}
                  onChange={(e) => setCourseDuration(e.target.value)}
                  placeholder="Duration (e.g. 4 Months)"
                  className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                />
                <div className="flex items-center gap-3">
                  <input
                    type="number"
                    disabled={courseIsFree}
                    value={coursePrice}
                    onChange={(e) => setCoursePrice(e.target.value)}
                    placeholder="Price (₹)"
                    className="flex-1 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm disabled:opacity-50 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                  />
                  <label className="flex items-center gap-1.5 text-xs font-medium text-slate-700 dark:text-slate-300">
                    <input
                      type="checkbox"
                      checked={courseIsFree}
                      onChange={(e) => setCourseIsFree(e.target.checked)}
                    />
                    Free Batch
                  </label>
                </div>
              </div>
              <textarea
                rows={2}
                value={courseDesc}
                onChange={(e) => setCourseDesc(e.target.value)}
                placeholder="Syllabus overview & included mock tests..."
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900 dark:text-white"
              />
              <button
                type="submit"
                className="rounded-lg bg-[#4B5320] px-4 py-2 text-sm font-semibold text-white dark:bg-[#FF9933] dark:text-[#0A1D37]"
              >
                {editingCourse ? 'Save Course Changes' : 'Create & Publish Batch'}
              </button>
            </form>

            {/* Existing Courses List with Edit & Delete */}
            <div className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-[#141B29]">
              <h3 className="text-base font-semibold text-slate-900 dark:text-white">
                Manage Courses (Edit, Publish, Delete & Select for Videos/Live)
              </h3>
              <div className="mt-3 divide-y divide-slate-100 dark:divide-slate-800">
                {courses.map((c) => (
                  <div key={c.id} className="flex flex-wrap items-center justify-between gap-3 py-3 text-sm">
                    <div>
                      <div className="font-semibold text-slate-900 dark:text-white">
                        {c.title}{' '}
                        {c.liveActive && (
                          <span className="ml-2 text-xs font-bold text-red-600 dark:text-red-400">LIVE NOW</span>
                        )}
                      </div>
                      <div className="text-xs text-slate-500">
                        {c.category} · {c.lessonCount} videos/lessons · {c.isFree ? 'Free' : `₹${c.price}`}
                      </div>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        onClick={() => setManagedCourseId(c.id)}
                        className={`rounded-lg border px-2.5 py-1 text-xs font-medium ${
                          managedCourseId === c.id
                            ? 'border-[#4B5320] bg-[#4B5320]/10 text-[#4B5320] dark:border-[#FF9933] dark:text-[#FF9933]'
                            : 'border-slate-300 text-slate-700 dark:border-slate-700 dark:text-slate-300'
                        }`}
                      >
                        Manage Videos & Live
                      </button>
                      <button
                        onClick={() => startEditCourse(c)}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-300 px-2.5 py-1 text-xs font-medium text-slate-700 dark:border-slate-700 dark:text-slate-300"
                      >
                        <Edit3 className="h-3 w-3" /> Edit
                      </button>
                      <button
                        onClick={() => handleTogglePublish(c.id, c.isPublished)}
                        className="rounded-lg border border-slate-300 px-2.5 py-1 text-xs font-medium text-slate-700 dark:border-slate-700 dark:text-slate-300"
                      >
                        {c.isPublished ? 'Published' : 'Draft'}
                      </button>
                      {(isSuperAdmin || user.role === 'admin') && (
                        <button
                          onClick={() => handleDeleteCourse(c.id, c.title)}
                          className="inline-flex items-center gap-1 rounded-lg border border-red-300 px-2.5 py-1 text-xs font-medium text-red-600 hover:bg-red-50 dark:border-red-900 dark:text-red-400"
                        >
                          <Trash2 className="h-3 w-3" /> Delete
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Per-Course Live Class & Video Lectures Manager */}
            {managedCourse && (
              <div className="space-y-6 rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-[#141B29]">
                <div className="border-b border-slate-100 pb-3 dark:border-slate-800">
                  <div className="text-xs font-semibold text-[#4B5320] dark:text-[#FF9933]">
                    SELECTED COURSE WORKSPACE
                  </div>
                  <h3 className="text-lg font-bold text-slate-900 dark:text-white">{managedCourse.title}</h3>
                </div>

                {/* Live Class Controller for this Course */}
                <div className="space-y-3 rounded-lg border border-slate-200 bg-[#F6F7F4] p-4 dark:border-slate-800 dark:bg-[#0B111C]">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-white">
                      <Radio className="h-4 w-4 text-red-600" />
                      <span>Course Live Class Stream</span>
                    </div>
                    <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                      Status: {managedCourse.liveActive ? 'LIVE NOW' : 'Offline'}
                    </span>
                  </div>
                  <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                    <input
                      value={liveTitle}
                      onChange={(e) => setLiveTitle(e.target.value)}
                      placeholder="Live Class Topic (e.g. Maths Profit & Loss Live)"
                      className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                    />
                    <input
                      value={liveUrl}
                      onChange={(e) => setLiveUrl(e.target.value)}
                      placeholder="YouTube Live / Stream URL"
                      className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                    />
                  </div>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => handleToggleLiveForCourse(true)}
                      className="rounded-lg bg-red-600 px-4 py-2 text-xs font-semibold text-white hover:bg-red-700"
                    >
                      Start Live Class for This Course
                    </button>
                    {managedCourse.liveActive && (
                      <button
                        type="button"
                        onClick={() => handleToggleLiveForCourse(false)}
                        className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-800 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                      >
                        Stop Live Class
                      </button>
                    )}
                  </div>
                </div>

                {/* Add Video Lecture */}
                <form onSubmit={handleAddLesson} className="space-y-3">
                  <h4 className="text-sm font-semibold text-slate-900 dark:text-white">
                    Add Video Lecture to {managedCourse.title}
                  </h4>
                  <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
                    <input
                      value={lessonChapter}
                      onChange={(e) => setLessonChapter(e.target.value)}
                      placeholder="Chapter / Unit"
                      className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                    />
                    <input
                      required
                      value={lessonTitle}
                      onChange={(e) => setLessonTitle(e.target.value)}
                      placeholder="Video Lesson Title"
                      className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                    />
                    <input
                      type="number"
                      value={lessonDuration}
                      onChange={(e) => setLessonDuration(e.target.value)}
                      placeholder="Minutes"
                      className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                    />
                  </div>
                  <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
                    <select
                      value={lessonProvider}
                      onChange={(e) => setLessonProvider(e.target.value as 'youtube' | 'mp4' | 'recorded')}
                      className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                    >
                      <option value="youtube">YouTube Link</option>
                      <option value="mp4">Direct MP4 Video URL</option>
                      <option value="recorded">Recorded Notes Module</option>
                    </select>
                    <input
                      value={lessonVideoUrl}
                      onChange={(e) => setLessonVideoUrl(e.target.value)}
                      placeholder="Paste YouTube or Video URL (https://...)"
                      className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm md:col-span-2 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                    />
                  </div>
                  <textarea
                    rows={2}
                    value={lessonNotes}
                    onChange={(e) => setLessonNotes(e.target.value)}
                    placeholder="Key lecture notes & formulas..."
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                  />
                  <button
                    type="submit"
                    className="rounded-lg bg-[#0A1D37] px-4 py-2 text-xs font-semibold text-white dark:bg-[#FF9933] dark:text-[#0A1D37]"
                  >
                    + Add Video to Course
                  </button>
                </form>

                {/* Existing Videos in this Course with Delete */}
                <div className="divide-y divide-slate-100 border-t border-slate-200 pt-3 dark:divide-slate-800 dark:border-slate-800">
                  {courseLessons.map((l) => (
                    <div key={l.id} className="flex items-center justify-between gap-3 py-2.5 text-sm">
                      <div>
                        <div className="font-medium text-slate-900 dark:text-white">{l.title}</div>
                        <div className="text-xs text-slate-500">
                          {l.chapterName} · {l.durationMinutes} min {l.videoUrl ? `· ${l.videoUrl}` : ''}
                        </div>
                      </div>
                      <button
                        onClick={() => handleDeleteLesson(l.id)}
                        className="inline-flex items-center gap-1 rounded-lg border border-red-300 px-2.5 py-1 text-xs font-medium text-red-600 hover:bg-red-50 dark:border-red-900 dark:text-red-400"
                      >
                        <Trash2 className="h-3 w-3" /> Delete Video
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* UI & BUTTON EDITOR */}
        {section === 'ui_editor' && (
          <div className="space-y-5 rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-[#141B29]">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h2 className="text-xl font-bold text-slate-900 dark:text-white">
                  App Button & Navigation Editor
                </h2>
                <p className="text-sm text-slate-500 dark:text-slate-400">
                  Rename any navigation tab or action button in English/Hindi, or hide/delete any button you do not want students to see.
                </p>
              </div>
              <button
                type="button"
                onClick={() => saveUiControls(true)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300"
              >
                <RotateCcw className="h-3.5 w-3.5" /> Restore Defaults
              </button>
            </div>

            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {uiDraft.map((ctrl, idx) => (
                <div key={ctrl.id} className="grid grid-cols-1 items-center gap-3 py-3 md:grid-cols-12">
                  <div className="md:col-span-3">
                    <div className="font-mono text-xs text-slate-500">{ctrl.id}</div>
                    <div className="text-[11px] uppercase text-slate-400">{ctrl.group}</div>
                  </div>
                  <div className="md:col-span-3">
                    <input
                      value={ctrl.labelEn}
                      onChange={(e) =>
                        setUiDraft((prev) =>
                          prev.map((item, i) => (i === idx ? { ...item, labelEn: e.target.value } : item))
                        )
                      }
                      placeholder="English Label"
                      className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                    />
                  </div>
                  <div className="md:col-span-3">
                    <input
                      value={ctrl.labelHi}
                      onChange={(e) =>
                        setUiDraft((prev) =>
                          prev.map((item, i) => (i === idx ? { ...item, labelHi: e.target.value } : item))
                        )
                      }
                      placeholder="Hindi Label"
                      className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                    />
                  </div>
                  <div className="flex justify-end md:col-span-3">
                    <button
                      type="button"
                      onClick={() =>
                        setUiDraft((prev) =>
                          prev.map((item, i) => (i === idx ? { ...item, visible: !item.visible } : item))
                        )
                      }
                      className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold ${
                        ctrl.visible
                          ? 'border-emerald-300 bg-emerald-50 text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300'
                          : 'border-red-300 bg-red-50 text-red-700 dark:border-red-900 dark:bg-red-950/40 dark:text-red-300'
                      }`}
                    >
                      {ctrl.visible ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
                      <span>{ctrl.visible ? 'Visible' : 'Hidden / Deleted'}</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>

            <button
              type="button"
              onClick={() => saveUiControls(false)}
              className="rounded-lg bg-[#4B5320] px-5 py-2.5 text-sm font-semibold text-white dark:bg-[#FF9933] dark:text-[#0A1D37]"
            >
              Save Button Changes
            </button>
          </div>
        )}

        {section === 'branding' && isSuperAdmin && (
          <form
            onSubmit={saveBranding}
            className="space-y-6 rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-[#141B29]"
          >
            <div>
              <h2 className="text-xl font-bold text-slate-900 dark:text-white">
                App Logo, Banner & Identity Settings
              </h2>
              <p className="text-sm text-slate-500 dark:text-slate-400">
                Upload your custom logo image below. Changes apply immediately across the app.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
              <div className="rounded-lg border border-slate-200 bg-[#F6F7F4] p-4 dark:border-slate-800 dark:bg-[#0B111C]">
                <div className="text-xs font-semibold text-slate-700 dark:text-slate-200">Custom App Logo</div>
                <div className="mt-3 flex items-center gap-4">
                  <img
                    src={brandForm.logoUrl}
                    alt="Current Logo"
                    referrerPolicy="no-referrer"
                    className="h-16 w-16 rounded-full border border-slate-300 object-cover dark:border-slate-700"
                  />
                  <label className="cursor-pointer rounded-lg bg-[#0A1D37] px-3 py-2 text-xs font-semibold text-white hover:bg-[#143059] dark:bg-[#FF9933] dark:text-[#0A1D37]">
                    Upload New Logo (PNG/JPG)
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) =>
                        e.target.files?.[0] &&
                        readFileAsDataUrl(e.target.files[0], (url) =>
                          setBrandForm((prev) => ({ ...prev, logoUrl: url }))
                        )
                      }
                    />
                  </label>
                </div>
              </div>

              <div className="rounded-lg border border-slate-200 bg-[#F6F7F4] p-4 dark:border-slate-800 dark:bg-[#0B111C]">
                <div className="text-xs font-semibold text-slate-700 dark:text-slate-200">Home Hero Banner</div>
                <div className="mt-3 flex items-center gap-4">
                  <img
                    src={brandForm.bannerUrl}
                    alt="Hero Banner"
                    referrerPolicy="no-referrer"
                    className="h-16 w-28 rounded-lg border border-slate-300 object-cover dark:border-slate-700"
                  />
                  <label className="cursor-pointer rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100">
                    Upload Banner Image
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) =>
                        e.target.files?.[0] &&
                        readFileAsDataUrl(e.target.files[0], (url) =>
                          setBrandForm((prev) => ({ ...prev, bannerUrl: url }))
                        )
                      }
                    />
                  </label>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-300">App Name</label>
                <input
                  value={brandForm.appName}
                  onChange={(e) => setBrandForm({ ...brandForm, appName: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-300">Tagline</label>
                <input
                  value={brandForm.tagline}
                  onChange={(e) => setBrandForm({ ...brandForm, tagline: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-300">
                  Target Exam Title
                </label>
                <input
                  value={brandForm.examTitle}
                  onChange={(e) => setBrandForm({ ...brandForm, examTitle: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-300">
                  Target Exam Date
                </label>
                <input
                  type="date"
                  value={brandForm.examDate}
                  onChange={(e) => setBrandForm({ ...brandForm, examDate: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                />
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-300">
                About Us & Independence Disclaimer
              </label>
              <textarea
                rows={3}
                value={brandForm.aboutUs}
                onChange={(e) => setBrandForm({ ...brandForm, aboutUs: e.target.value })}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900 dark:text-white"
              />
            </div>

            <button
              type="submit"
              disabled={savingBrand}
              className="rounded-lg bg-[#4B5320] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#3A4118] disabled:opacity-50 dark:bg-[#FF9933] dark:text-[#0A1D37]"
            >
              {savingBrand ? 'Saving...' : 'Publish Branding Updates'}
            </button>
          </form>
        )}

        {section === 'tests' && (
          <div className="space-y-6">
            <form
              onSubmit={handlePublishTest}
              className="space-y-5 rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-[#141B29]"
            >
              <div>
                <h3 className="text-lg font-semibold text-slate-900 dark:text-white">
                  Online Mock Test & Negative Marking Builder
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Add questions below and publish directly to students.
                </p>
              </div>

              <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                <input
                  required
                  value={testTitle}
                  onChange={(e) => setTestTitle(e.target.value)}
                  placeholder="Test Title"
                  className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm md:col-span-2 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                />
                <select
                  value={testCategory}
                  onChange={(e) => setTestCategory(e.target.value)}
                  className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                >
                  <option value="Daily Quiz">Daily Quiz</option>
                  <option value="Full Mock Test">Full Mock Test</option>
                  <option value="Subject-wise Test">Subject-wise Test</option>
                  <option value="Previous Year">Previous Year</option>
                </select>
                <input
                  value={testSubject}
                  onChange={(e) => setTestSubject(e.target.value)}
                  placeholder="Subject"
                  className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                />
                <input
                  type="number"
                  value={testDuration}
                  onChange={(e) => setTestDuration(e.target.value)}
                  placeholder="Duration (min)"
                  className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                />
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="number"
                    step="0.5"
                    value={testMarksPerQ}
                    onChange={(e) => setTestMarksPerQ(e.target.value)}
                    placeholder="+Marks"
                    className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                  />
                  <input
                    type="number"
                    step="0.25"
                    value={testNegative}
                    onChange={(e) => setTestNegative(e.target.value)}
                    placeholder="-Neg"
                    className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                  />
                </div>
              </div>

              <div className="space-y-3 rounded-lg border border-slate-200 bg-[#F6F7F4] p-4 dark:border-slate-800 dark:bg-[#0B111C]">
                <div className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                  Add Question ({draftQuestions.length} queued)
                </div>
                <input
                  value={qText}
                  onChange={(e) => setQText(e.target.value)}
                  placeholder="Question prompt..."
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                />
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  <input
                    value={qOptA}
                    onChange={(e) => setQOptA(e.target.value)}
                    placeholder="Option A"
                    className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                  />
                  <input
                    value={qOptB}
                    onChange={(e) => setQOptB(e.target.value)}
                    placeholder="Option B"
                    className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                  />
                  <input
                    value={qOptC}
                    onChange={(e) => setQOptC(e.target.value)}
                    placeholder="Option C"
                    className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                  />
                  <input
                    value={qOptD}
                    onChange={(e) => setQOptD(e.target.value)}
                    placeholder="Option D"
                    className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                  />
                </div>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                  <select
                    value={qCorrect}
                    onChange={(e) => setQCorrect(e.target.value as 'A' | 'B' | 'C' | 'D')}
                    className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                  >
                    <option value="A">Correct: A</option>
                    <option value="B">Correct: B</option>
                    <option value="C">Correct: C</option>
                    <option value="D">Correct: D</option>
                  </select>
                  <input
                    value={qExplanation}
                    onChange={(e) => setQExplanation(e.target.value)}
                    placeholder="Explanation (optional)"
                    className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm sm:col-span-2 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                  />
                </div>
                <button
                  type="button"
                  onClick={addQuestionToDraft}
                  className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                >
                  + Queue Question
                </button>
              </div>

              <button
                type="submit"
                className="rounded-lg bg-[#4B5320] px-5 py-2.5 text-sm font-semibold text-white dark:bg-[#FF9933] dark:text-[#0A1D37]"
              >
                Publish Test ({draftQuestions.length} Questions)
              </button>
            </form>

            <div className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-[#141B29]">
              <h3 className="text-base font-semibold text-slate-900 dark:text-white">Published Tests</h3>
              <div className="mt-3 divide-y divide-slate-100 dark:divide-slate-800">
                {tests.map((tst) => (
                  <div key={tst.id} className="flex items-center justify-between py-2.5 text-sm">
                    <div>
                      <div className="font-medium text-slate-900 dark:text-white">{tst.title}</div>
                      <div className="text-xs text-slate-500">
                        {tst.category} · {tst.questionCount ?? 0} Qs · {tst.durationMinutes} min
                      </div>
                    </div>
                    {(isSuperAdmin || user.role === 'admin') && (
                      <button
                        onClick={() => handleDeleteTest(tst.id)}
                        className="inline-flex items-center gap-1 rounded-lg border border-red-300 px-2.5 py-1 text-xs font-medium text-red-600"
                      >
                        <Trash2 className="h-3 w-3" /> Delete
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {section === 'content' && (
          <div className="space-y-6">
            <div className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-[#141B29]">
              <h3 className="text-lg font-semibold text-slate-900 dark:text-white">Student Doubt Resolution</h3>
              <div className="mt-3 space-y-3">
                {doubts.map((d) => (
                  <div
                    key={d.id}
                    className="rounded-lg border border-slate-200 bg-[#F6F7F4] p-4 text-sm dark:border-slate-800 dark:bg-[#0B111C]"
                  >
                    <div className="text-xs text-slate-500">
                      {d.studentName} · {d.courseTitle}
                    </div>
                    <p className="mt-1 font-medium text-slate-900 dark:text-white">{d.question}</p>
                    {d.teacherReply ? (
                      <p className="mt-2 text-xs text-emerald-700 dark:text-emerald-300">
                        Replied by {d.repliedByName}: {d.teacherReply}
                      </p>
                    ) : (
                      <div className="mt-3 flex gap-2">
                        <input
                          value={replyDrafts[d.id] || ''}
                          onChange={(e) => setReplyDrafts((prev) => ({ ...prev, [d.id]: e.target.value }))}
                          placeholder="Write faculty answer..."
                          className="flex-1 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                        />
                        <button
                          onClick={() => handleReplyDoubt(d.id)}
                          className="rounded-lg bg-[#4B5320] px-3 py-1.5 text-xs font-semibold text-white dark:bg-[#FF9933] dark:text-[#0A1D37]"
                        >
                          Reply
                        </button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
              <form
                onSubmit={handlePublishCA}
                className="space-y-3 rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-[#141B29]"
              >
                <div className="flex items-center gap-2 font-semibold text-slate-900 dark:text-white">
                  <FilePlus2 className="h-4 w-4" />
                  <span>Publish Current Affairs</span>
                </div>
                <input
                  required
                  value={caTitle}
                  onChange={(e) => setCaTitle(e.target.value)}
                  placeholder="Headline"
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                />
                <div className="grid grid-cols-2 gap-2">
                  <input
                    value={caCategory}
                    onChange={(e) => setCaCategory(e.target.value)}
                    placeholder="Category"
                    className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                  />
                  <select
                    value={caFrequency}
                    onChange={(e) => setCaFrequency(e.target.value as 'Daily' | 'Weekly' | 'Monthly')}
                    className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                  >
                    <option value="Daily">Daily</option>
                    <option value="Weekly">Weekly</option>
                    <option value="Monthly">Monthly</option>
                  </select>
                </div>
                <textarea
                  required
                  rows={3}
                  value={caContent}
                  onChange={(e) => setCaContent(e.target.value)}
                  placeholder="Exam-oriented summary..."
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                />
                <button
                  type="submit"
                  className="rounded-lg bg-[#0A1D37] px-4 py-2 text-xs font-semibold text-white dark:bg-[#FF9933] dark:text-[#0A1D37]"
                >
                  Publish Update
                </button>
              </form>

              {(isSuperAdmin || user.role === 'admin') && (
                <form
                  onSubmit={handleBroadcast}
                  className="space-y-3 rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-[#141B29]"
                >
                  <div className="flex items-center gap-2 font-semibold text-slate-900 dark:text-white">
                    <Megaphone className="h-4 w-4" />
                    <span>Broadcast Notification</span>
                  </div>
                  <input
                    required
                    value={notifTitle}
                    onChange={(e) => setNotifTitle(e.target.value)}
                    placeholder="Announcement Title"
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                  />
                  <textarea
                    required
                    rows={4}
                    value={notifBody}
                    onChange={(e) => setNotifBody(e.target.value)}
                    placeholder="Message for all cadets..."
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                  />
                  <button
                    type="submit"
                    className="rounded-lg bg-[#4B5320] px-4 py-2 text-xs font-semibold text-white dark:bg-[#FF9933] dark:text-[#0A1D37]"
                  >
                    Send Broadcast
                  </button>
                </form>
              )}
            </div>
          </div>
        )}

        {section === 'staff' && (
          <div className="space-y-6">
            {isSuperAdmin && (
              <form
                onSubmit={handleCreateStaff}
                className="space-y-4 rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-[#141B29]"
              >
                <h3 className="text-lg font-semibold text-slate-900 dark:text-white">
                  Authorize Admin or Faculty (Super Admin Only)
                </h3>
                <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                  <input
                    required
                    value={staffName}
                    onChange={(e) => setStaffName(e.target.value)}
                    placeholder="Full Name"
                    className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                  />
                  <input
                    type="email"
                    required
                    value={staffEmail}
                    onChange={(e) => setStaffEmail(e.target.value)}
                    placeholder="Email Address"
                    className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                  />
                  <input
                    value={staffMobile}
                    onChange={(e) => setStaffMobile(e.target.value)}
                    placeholder="Mobile Number"
                    className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                  />
                  <div className="grid grid-cols-2 gap-2">
                    <select
                      value={staffRole}
                      onChange={(e) => setStaffRole(e.target.value as 'admin' | 'teacher')}
                      className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                    >
                      <option value="teacher">Teacher / Faculty</option>
                      <option value="admin">Admin</option>
                    </select>
                    <input
                      type="password"
                      value={staffPassword}
                      onChange={(e) => setStaffPassword(e.target.value)}
                      placeholder="Initial Password"
                      className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                    />
                  </div>
                </div>
                <button
                  type="submit"
                  className="rounded-lg bg-[#4B5320] px-4 py-2 text-sm font-semibold text-white dark:bg-[#FF9933] dark:text-[#0A1D37]"
                >
                  Create Staff Account
                </button>
              </form>
            )}

            <div className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-[#141B29]">
              <h3 className="text-base font-semibold text-slate-900 dark:text-white">All Users & Cadets</h3>
              <div className="mt-3 overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-slate-200 text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
                      <th className="py-2 pr-4">Code</th>
                      <th className="py-2 pr-4">Name</th>
                      <th className="py-2 pr-4">Role</th>
                      <th className="py-2 pr-4">Email</th>
                      <th className="py-2 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {usersList.map((u) => (
                      <tr key={u.id}>
                        <td className="py-2.5 pr-4 font-mono text-xs">{u.studentCode}</td>
                        <td className="py-2.5 pr-4 font-medium text-slate-900 dark:text-white">{u.fullName}</td>
                        <td className="py-2.5 pr-4 text-xs uppercase text-slate-500">{u.role}</td>
                        <td className="py-2.5 pr-4 text-xs text-slate-600 dark:text-slate-300">{u.email}</td>
                        <td className="py-2.5 text-right">
                          {u.role !== 'super_admin' && (
                            <button
                              onClick={() => handleToggleBlock(u.id)}
                              className={`rounded-lg border px-2.5 py-1 text-xs font-medium ${
                                u.isBlocked
                                  ? 'border-red-300 text-red-600 dark:border-red-800 dark:text-red-400'
                                  : 'border-slate-300 text-slate-700 dark:border-slate-700 dark:text-slate-300'
                              }`}
                            >
                              {u.isBlocked ? 'Unblock' : 'Block'}
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}
        {section === 'drive' && (
          <GoogleDriveWorkspace
            isAdminMode
            courses={courses}
            onAppContentImported={() => {
              onRefreshAll();
              loadAdminData();
            }}
          />
        )}
      </div>
    </div>
  );
};
