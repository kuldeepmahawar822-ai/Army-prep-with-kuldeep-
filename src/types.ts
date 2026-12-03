export type UserRole = 'super_admin' | 'admin' | 'teacher' | 'student';
export type Language = 'en' | 'hi';

export interface UserProfile {
  id: string;
  studentCode: string;
  fullName: string;
  email: string;
  mobile: string;
  state: string;
  district: string;
  role: UserRole;
  isBlocked: boolean;
  preferredLanguage: Language;
  createdAt: string;
}

export interface UIControlConfig {
  id: string;
  group: 'nav' | 'button';
  labelEn: string;
  labelHi: string;
  visible: boolean;
}

export interface PaymentGatewaySettings {
  mode: 'upi_qr' | 'razorpay' | 'both';
  upiId: string;
  upiPayeeName: string;
  upiQrUrl: string;
  razorpayKeyId: string;
  razorpayEnabled: boolean;
}

export interface AppSettings {
  appName: string;
  tagline: string;
  logoUrl: string;
  bannerUrl: string;
  examTitle: string;
  examTitleHi: string;
  examDate: string;
  contactPhone: string;
  contactEmail: string;
  youtubeUrl: string;
  telegramUrl: string;
  instagramUrl: string;
  aboutUs: string;
  privacyPolicy: string;
  termsConditions: string;
  paymentConfig: PaymentGatewaySettings;
  uiControls: UIControlConfig[];
  updatedAt: string;
}

export interface Lesson {
  id: string;
  courseId: string;
  chapterName: string;
  title: string;
  titleHi: string;
  description: string;
  durationMinutes: number;
  videoProvider: 'youtube' | 'mp4' | 'recorded';
  videoUrl: string;
  notesSummary: string;
  sortOrder: number;
  isFreePreview: boolean;
}

export interface Course {
  id: string;
  title: string;
  titleHi: string;
  category: string;
  description: string;
  descriptionHi: string;
  thumbnailUrl: string;
  teacherName: string;
  durationText: string;
  price: number;
  isFree: boolean;
  isPublished: boolean;
  liveActive?: boolean;
  liveTitle?: string;
  liveStreamUrl?: string;
  liveStartedAt?: string | null;
  createdAt: string;
}

export interface StudyMaterial {
  id: string;
  subject: string;
  chapter: string;
  title: string;
  titleHi: string;
  summary: string;
  content: string;
  isFree: boolean;
  allowDownload: boolean;
  createdAt: string;
}

export interface Test {
  id: string;
  courseId: string | null;
  title: string;
  titleHi: string;
  category: string;
  subject: string;
  durationMinutes: number;
  totalMarks: number;
  marksPerQuestion: number;
  negativeMarks: number;
  isPublished: boolean;
  isFree: boolean;
  questionCount?: number;
  createdAt: string;
}

export interface QuestionPublic {
  id: string;
  testId: string;
  questionText: string;
  questionTextHi: string;
  optionA: string;
  optionB: string;
  optionC: string;
  optionD: string;
  sortOrder: number;
}

export interface QuestionFull extends QuestionPublic {
  correctOption: 'A' | 'B' | 'C' | 'D';
  explanation: string;
}

export interface QuestionReview extends QuestionFull {
  selectedOption: string | null;
  isCorrect: boolean;
}

export interface TestAttempt {
  id: string;
  testId: string;
  testTitle: string;
  userId: string;
  answers: Record<string, string>;
  score: number;
  totalMarks: number;
  correctCount: number;
  incorrectCount: number;
  unattemptedCount: number;
  submittedAt: string;
}

export interface CurrentAffair {
  id: string;
  title: string;
  titleHi: string;
  category: string;
  frequency: 'Daily' | 'Weekly' | 'Monthly';
  content: string;
  contentHi: string;
  publishedDate: string;
}

export interface LeaderboardEntry {
  userId: string;
  fullName: string;
  state: string;
  totalScore: number;
  testsTaken: number;
  rank: number;
}

export interface Certificate {
  id: string;
  certificateCode: string;
  userId: string;
  studentName: string;
  courseId: string;
  courseTitle: string;
  issuedAt: string;
}

export interface Doubt {
  id: string;
  userId: string;
  studentName: string;
  courseId: string;
  courseTitle: string;
  question: string;
  teacherReply: string | null;
  repliedByName: string | null;
  createdAt: string;
}

export interface AppNotification {
  id: string;
  title: string;
  body: string;
  category: string;
  createdAt: string;
}

export interface PaymentRecord {
  id: string;
  userId: string;
  studentName?: string;
  courseId: string;
  courseTitle: string;
  amount: number;
  couponCode: string | null;
  paymentMethod: 'upi_qr' | 'razorpay' | 'free';
  transactionRef?: string | null;
  receiptNumber: string;
  status: 'paid' | 'pending_verification' | 'rejected';
  createdAt: string;
}

export interface ActivityLog {
  id: string;
  actorName: string;
  action: string;
  details: string;
  createdAt: string;
}
