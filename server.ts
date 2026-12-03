import express from 'express';
import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import dotenv from 'dotenv';

dotenv.config();

const PORT = Number(process.env.PORT) || 3000;
const DATA_DIR = path.resolve(process.cwd(), 'data');
const DB_FILE = path.join(DATA_DIR, 'app-db.json');
const TOKEN_SECRET = process.env.AUTH_SECRET || 'army-prep-kuldeep-session-secret-2026';

type UserRole = 'super_admin' | 'admin' | 'teacher' | 'student';

interface StoredUser {
  id: string;
  studentCode: string;
  fullName: string;
  email: string;
  mobile: string;
  state: string;
  district: string;
  role: UserRole;
  passwordHash: string;
  isBlocked: boolean;
  preferredLanguage: 'en' | 'hi';
  createdAt: string;
}

interface UIControlConfig {
  id: string;
  group: 'nav' | 'button';
  labelEn: string;
  labelHi: string;
  visible: boolean;
}

interface DBSchema {
  appSettings: {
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
    paymentConfig: {
      mode: 'upi_qr' | 'razorpay' | 'both';
      upiId: string;
      upiPayeeName: string;
      upiQrUrl: string;
      razorpayKeyId: string;
      razorpayKeySecret?: string;
      razorpayEnabled: boolean;
    };
    uiControls: UIControlConfig[];
    updatedAt: string;
  };
  users: StoredUser[];
  courses: any[];
  lessons: any[];
  lessonProgress: { userId: string; lessonId: string; completed: boolean; updatedAt: string }[];
  enrollments: { id: string; userId: string; courseId: string; paymentId: string | null; enrolledAt: string }[];
  coupons: { code: string; discountPercent: number; isActive: boolean }[];
  payments: any[];
  studyMaterials: any[];
  bookmarks: { userId: string; materialId: string }[];
  tests: any[];
  questions: any[];
  testAttempts: any[];
  currentAffairs: any[];
  certificates: any[];
  doubts: any[];
  notifications: any[];
  activityLogs: any[];
}

const DEFAULT_UI_CONTROLS: UIControlConfig[] = [
  { id: 'nav_home', group: 'nav', labelEn: 'Home', labelHi: 'होम', visible: true },
  { id: 'nav_courses', group: 'nav', labelEn: 'Courses', labelHi: 'कोर्स', visible: true },
  { id: 'nav_tests', group: 'nav', labelEn: 'Test Series', labelHi: 'टेस्ट सीरीज', visible: true },
  { id: 'nav_study', group: 'nav', labelEn: 'Study Notes', labelHi: 'स्टडी नोट्स', visible: true },
  { id: 'nav_profile', group: 'nav', labelEn: 'Profile', labelHi: 'प्रोफ़ाइल', visible: true },
  { id: 'btn_explore_courses', group: 'button', labelEn: 'Explore Batches', labelHi: 'बैच देखें', visible: true },
  { id: 'btn_start_mock', group: 'button', labelEn: 'Start Free Quiz', labelHi: 'निःशुल्क क्विज़ शुरू करें', visible: true },
  { id: 'btn_enroll', group: 'button', labelEn: 'Enroll Now', labelHi: 'अभी जुड़ें', visible: true },
  { id: 'btn_certificate', group: 'button', labelEn: 'Generate Completion Certificate', labelHi: 'प्रमाणपत्र प्राप्त करें', visible: true },
  { id: 'btn_ask_doubt', group: 'button', labelEn: 'Submit Doubt', labelHi: 'संदेह पूछें', visible: true },
];

function hashPassword(password: string): string {
  const salt = 'army-prep-salt-2026';
  return crypto.scryptSync(password, salt, 32).toString('hex');
}

function createToken(userId: string, role: UserRole): string {
  const payload = Buffer.from(JSON.stringify({ userId, role, exp: Date.now() + 7 * 86400_000 })).toString('base64url');
  const sig = crypto.createHmac('sha256', TOKEN_SECRET).update(payload).digest('base64url');
  return `${payload}.${sig}`;
}

function verifyToken(token: string): { userId: string; role: UserRole } | null {
  try {
    const [payload, sig] = token.split('.');
    if (!payload || !sig) return null;
    const expected = crypto.createHmac('sha256', TOKEN_SECRET).update(payload).digest('base64url');
    if (!crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected))) return null;
    const parsed = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
    if (parsed.exp < Date.now()) return null;
    return { userId: parsed.userId, role: parsed.role };
  } catch {
    return null;
  }
}

function createInitialDB(): DBSchema {
  const defaultPass = hashPassword('ArmyPrep@2026');
  const staffPass = hashPassword('Armyprep@02');
  const futureDate = new Date(Date.now() + 42 * 86400_000).toISOString().slice(0, 10);

  return {
    appSettings: {
      appName: 'ARMY PREP WITH KULDEEP',
      tagline: 'Your Army Dream, Our Mission',
      logoUrl: '/src/assets/images/army_prep_emblem_1796288233572.jpg',
      bannerUrl: '/src/assets/images/hero_agniveer_banner_1796288235676.jpg',
      examTitle: 'Agniveer Common Entrance Exam (CEE)',
      examTitleHi: 'अग्निवीर सामान्य प्रवेश परीक्षा (CEE)',
      examDate: futureDate,
      contactPhone: '+91 98765 43210',
      contactEmail: 'support@armyprepwithkuldeep.in',
      youtubeUrl: 'https://youtube.com',
      telegramUrl: 'https://t.me',
      instagramUrl: 'https://instagram.com',
      aboutUs:
        'ARMY PREP WITH KULDEEP is an independent educational coaching platform dedicated to helping aspirants prepare for Indian Army Agniveer recruitment examinations through structured video lessons, bilingual notes, and negative-marking mock test series. Disclaimer: We are NOT officially affiliated with the Indian Army or the Government of India, and we do not guarantee recruitment or selection.',
      privacyPolicy:
        'Student profile details, test analytics, and enrollment records are used strictly for educational progress tracking and certificate verification. We never sell or share student data with third parties.',
      termsConditions:
        'All study notes, test papers, and lecture recordings are licensed for individual student preparation only. Sharing paid account credentials or redistributing test banks is prohibited.',
      paymentConfig: {
        mode: 'both',
        upiId: 'kuldeep@upi',
        upiPayeeName: 'Kuldeep Singh · Army Prep',
        upiQrUrl: '',
        razorpayKeyId: '',
        razorpayKeySecret: '',
        razorpayEnabled: false,
      },
      uiControls: DEFAULT_UI_CONTROLS,
      updatedAt: new Date().toISOString(),
    },
    users: [
      {
        id: 'u-super-kuldeep',
        studentCode: 'APK-FOUNDER1',
        fullName: 'Kuldeep Singh',
        email: 'kuldeep@army02.com',
        mobile: '9876543210',
        state: 'Rajasthan',
        district: 'Jaipur',
        role: 'super_admin',
        passwordHash: staffPass,
        isBlocked: false,
        preferredLanguage: 'en',
        createdAt: '2026-01-10T08:00:00.000Z',
      },
      {
        id: 'u-admin-1',
        studentCode: 'APK-ADMIN002',
        fullName: 'Maj. Rajeev Verma (Retd.)',
        email: 'kuldeep@army02.com',
        mobile: '9876543211',
        state: 'Uttarakhand',
        district: 'Dehradun',
        role: 'admin',
        passwordHash: staffPass,
        isBlocked: false,
        preferredLanguage: 'en',
        createdAt: '2026-01-15T08:00:00.000Z',
      },
      {
        id: 'u-teacher-1',
        studentCode: 'APK-FACULTY3',
        fullName: 'Ankit Sharma',
        email: 'kuldeep@army02.com',
        mobile: '9876543212',
        state: 'Haryana',
        district: 'Rohtak',
        role: 'teacher',
        passwordHash: staffPass,
        isBlocked: false,
        preferredLanguage: 'en',
        createdAt: '2026-01-20T08:00:00.000Z',
      },
      {
        id: 'u-student-1',
        studentCode: 'APK-CADET101',
        fullName: 'Surya Pratap Singh',
        email: 'cadetsurya@armyprep.in',
        mobile: '9811223344',
        state: 'Uttar Pradesh',
        district: 'Agra',
        role: 'student',
        passwordHash: defaultPass,
        isBlocked: false,
        preferredLanguage: 'en',
        createdAt: '2026-02-01T08:00:00.000Z',
      },
      {
        id: 'u-student-2',
        studentCode: 'APK-CADET102',
        fullName: 'Vikramjit Gill',
        email: 'vikram@armyprep.in',
        mobile: '9811223345',
        state: 'Punjab',
        district: 'Patiala',
        role: 'student',
        passwordHash: defaultPass,
        isBlocked: false,
        preferredLanguage: 'en',
        createdAt: '2026-02-04T08:00:00.000Z',
      },
      {
        id: 'u-student-3',
        studentCode: 'APK-CADET103',
        fullName: 'Deepak Negi',
        email: 'deepak@armyprep.in',
        mobile: '9811223346',
        state: 'Himachal Pradesh',
        district: 'Mandi',
        role: 'student',
        passwordHash: defaultPass,
        isBlocked: false,
        preferredLanguage: 'hi',
        createdAt: '2026-02-07T08:00:00.000Z',
      },
    ],
    courses: [
      {
        id: 'c-agniveer-gd',
        title: 'Agniveer GD Complete Batch 2026',
        titleHi: 'अग्निवीर जीडी संपूर्ण बैच 2026',
        category: 'Indian Army Agniveer GD',
        description:
          'Full CEE syllabus coverage across General Knowledge, General Science, Mathematics, and Logical Reasoning with chapter tests and bilingual notes.',
        descriptionHi:
          'सामान्य ज्ञान, सामान्य विज्ञान, गणित और तर्कशक्ति का संपूर्ण CEE पाठ्यक्रम, अध्यायवार टेस्ट व द्विभाषी नोट्स सहित।',
        thumbnailUrl: '/src/assets/images/course_agniveer_gd_1796288235167.jpg',
        teacherName: 'Kuldeep Singh',
        durationText: '6 Months',
        price: 999,
        isFree: false,
        isPublished: true,
        createdAt: '2026-01-12T08:00:00.000Z',
      },
      {
        id: 'c-foundation',
        title: 'Army Foundation Free Starter',
        titleHi: 'आर्मी फाउंडेशन निःशुल्क स्टार्टर',
        category: 'Army Foundation Course',
        description:
          'Complete exam orientation, CEE pattern breakdown, physical fitness readiness schedule, and foundational GK & Arithmetic classes.',
        descriptionHi:
          'संपूर्ण परीक्षा मार्गदर्शन, CEE पैटर्न विश्लेषण, शारीरिक फिटनेस योजना तथा आधारभूत सामान्य ज्ञान व गणित कक्षाएं।',
        thumbnailUrl: '/src/assets/images/course_foundation_1796288235585.jpg',
        teacherName: 'Kuldeep Singh',
        durationText: '1 Month',
        price: 0,
        isFree: true,
        isPublished: true,
        createdAt: '2026-01-15T08:00:00.000Z',
      },
      {
        id: 'c-agniveer-tech',
        title: 'Agniveer Technical Physics & Maths',
        titleHi: 'अग्निवीर टेक्निकल भौतिकी एवं गणित',
        category: 'Agniveer Technical',
        description:
          'Targeted 10+2 level Physics, Chemistry, and Technical Mathematics module engineered for Technical & Aviation/Ammunition Examiner trades.',
        descriptionHi:
          'टेक्निकल व एविएशन ट्रेड के लिए 10+2 स्तर की भौतिकी, रसायन और तकनीकी गणित की विशेष तैयारी।',
        thumbnailUrl: '/src/assets/images/course_agniveer_tech_1796288235994.jpg',
        teacherName: 'Ankit Sharma',
        durationText: '5 Months',
        price: 1199,
        isFree: false,
        isPublished: true,
        createdAt: '2026-01-18T08:00:00.000Z',
      },
      {
        id: 'c-clerk-skt',
        title: 'Agniveer Clerk / SKT English & Computer',
        titleHi: 'अग्निवीर क्लर्क / SKT अंग्रेज़ी व कंप्यूटर',
        category: 'Agniveer Clerk / SKT',
        description:
          'High-scoring comprehension, grammar rules, MS Office, and computer fundamentals structured for the 200-mark Clerk / Store Keeper CEE.',
        descriptionHi:
          '200 अंकों के क्लर्क / स्टोर कीपर CEE हेतु अंग्रेजी व्याकरण, कॉम्प्रिहेंशन और कंप्यूटर फंडामेंटल्स का विशेष बैच।',
        thumbnailUrl: '/src/assets/images/course_agniveer_tech_1796288235994.jpg',
        teacherName: 'Maj. Rajeev Verma',
        durationText: '4 Months',
        price: 799,
        isFree: false,
        isPublished: true,
        createdAt: '2026-01-22T08:00:00.000Z',
      },
    ],
    lessons: [
      {
        id: 'l-found-1',
        courseId: 'c-foundation',
        chapterName: 'Module 01 · Exam Blueprint',
        title: 'Agniveer CEE Selection Pattern & Cut-Off Strategy',
        titleHi: 'अग्निवीर CEE चयन पैटर्न व कट-ऑफ रणनीति',
        description: 'Breakdown of Phase 1 Computer Based Test and Phase 2 Physical Rally scoring.',
        durationMinutes: 24,
        videoProvider: 'recorded',
        videoUrl: '',
        notesSummary:
          'Phase 1 CEE carries 50 questions (100 Marks) for GD: 15 GK, 15 General Science, 15 Maths, 5 Reasoning. Each correct answer awards +2 marks and each wrong attempt deducts 0.5 marks. Aim for 38+ net correct attempts for top merit safety.',
        sortOrder: 1,
        isFreePreview: true,
      },
      {
        id: 'l-found-2',
        courseId: 'c-foundation',
        chapterName: 'Module 02 · Indian Defence Structure',
        title: 'Commands of Indian Army & Equivalent Ranks',
        titleHi: 'भारतीय थल सेना के कमान व समकक्ष रैंक',
        description: 'Complete map of all 7 Indian Army commands and tri-service rank comparisons.',
        durationMinutes: 32,
        videoProvider: 'recorded',
        videoUrl: '',
        notesSummary:
          'Indian Army has 7 Commands: Northern (Udhampur), Western (Chandimandir), South Western (Jaipur), Southern (Pune), Eastern (Kolkata), Central (Lucknow), and ARTRAC (Shimla). Chief of Army Staff holds the 4-star General rank.',
        sortOrder: 2,
        isFreePreview: true,
      },
      {
        id: 'l-gd-1',
        courseId: 'c-agniveer-gd',
        chapterName: 'Unit 01 · Static General Knowledge',
        title: 'National Symbols, Neighbouring Borders & Capitals',
        titleHi: 'राष्ट्रीय प्रतीक, सीमावर्ती देश एवं राजधानियाँ',
        description: 'High-frequency border lines (Radcliffe, McMahon, Durand) and Indian state capitals.',
        durationMinutes: 38,
        videoProvider: 'recorded',
        videoUrl: '',
        notesSummary:
          'India shares its longest international land border with Bangladesh (4,096 km) followed by China (3,488 km) and Pakistan (3,323 km). Radcliffe Line demarcates India-Pakistan; McMahon Line marks India-China Eastern sector.',
        sortOrder: 1,
        isFreePreview: true,
      },
      {
        id: 'l-gd-2',
        courseId: 'c-agniveer-gd',
        chapterName: 'Unit 02 · General Science',
        title: 'SI Units, Motion Laws & Everyday Chemistry',
        titleHi: 'SI मात्रक, गति के नियम एवं दैनिक रसायन विज्ञान',
        description: 'Guaranteed 4-5 questions from Newtonian mechanics, vitamins, and acids.',
        durationMinutes: 42,
        videoProvider: 'recorded',
        videoUrl: '',
        notesSummary:
          'Force = Mass x Acceleration (SI unit: Newton). Work & Energy unit: Joule. Power unit: Watt. Vitamin C (Ascorbic Acid) deficiency causes Scurvy; Vitamin D prevents Rickets.',
        sortOrder: 2,
        isFreePreview: false,
      },
      {
        id: 'l-gd-3',
        courseId: 'c-agniveer-gd',
        chapterName: 'Unit 03 · Elementary Mathematics',
        title: 'Percentage, Profit-Loss & Time-Speed-Distance Tricks',
        titleHi: 'प्रतिशत, लाभ-हानि और समय-दूरी शॉर्ट ट्रिक्स',
        description: 'Solve Agniveer arithmetic questions in under 35 seconds with ratio shortcuts.',
        durationMinutes: 45,
        videoProvider: 'recorded',
        videoUrl: '',
        notesSummary:
          'Convert km/h to m/s by multiplying with 5/18. Convert m/s to km/h by multiplying with 18/5. Successive percentage change formula: a + b + (ab)/100.',
        sortOrder: 3,
        isFreePreview: false,
      },
      {
        id: 'l-tech-1',
        courseId: 'c-agniveer-tech',
        chapterName: 'Unit 01 · Mechanics & Optics',
        title: 'Projectile Motion, Gravitation & Spherical Mirrors',
        titleHi: 'प्रक्षेप्य गति, गुरुत्वाकर्षण और गोलीय दर्पण',
        description: 'Formula derivations and numerical drill for Agniveer Technical Physics.',
        durationMinutes: 48,
        videoProvider: 'recorded',
        videoUrl: '',
        notesSummary:
          'Maximum horizontal range of a projectile occurs at 45 degrees. Mirror formula: 1/f = 1/v + 1/u. Escape velocity on Earth is 11.2 km/s.',
        sortOrder: 1,
        isFreePreview: true,
      },
      {
        id: 'l-clerk-1',
        courseId: 'c-clerk-skt',
        chapterName: 'Unit 01 · Grammar & Computer',
        title: 'Subject-Verb Agreement & OSI / Memory Units',
        titleHi: 'सब्जेक्ट-वर्ब एग्रीमेंट व कंप्यूटर मेमोरी इकाइयाँ',
        description: 'Core 25-question English scoring framework plus MS Shortcut keys.',
        durationMinutes: 36,
        videoProvider: 'recorded',
        videoUrl: '',
        notesSummary:
          '1 Byte = 8 Bits; 1 KB = 1024 Bytes. RAM is volatile primary memory; ROM is non-volatile. With "Neither/Nor" and "Either/Or", the verb agrees with the nearest subject.',
        sortOrder: 1,
        isFreePreview: true,
      },
    ],
    lessonProgress: [
      { userId: 'u-student-1', lessonId: 'l-found-1', completed: true, updatedAt: '2026-02-05T10:00:00.000Z' },
      { userId: 'u-student-1', lessonId: 'l-found-2', completed: true, updatedAt: '2026-02-06T10:00:00.000Z' },
      { userId: 'u-student-1', lessonId: 'l-gd-1', completed: true, updatedAt: '2026-02-08T10:00:00.000Z' },
    ],
    enrollments: [
      {
        id: 'enr-1',
        userId: 'u-student-1',
        courseId: 'c-foundation',
        paymentId: null,
        enrolledAt: '2026-02-02T09:00:00.000Z',
      },
      {
        id: 'enr-2',
        userId: 'u-student-1',
        courseId: 'c-agniveer-gd',
        paymentId: 'pay-seed-1',
        enrolledAt: '2026-02-03T11:30:00.000Z',
      },
    ],
    coupons: [
      { code: 'JAIHIND20', discountPercent: 20, isActive: true },
      { code: 'AGNIVEER50', discountPercent: 50, isActive: true },
    ],
    payments: [
      {
        id: 'pay-seed-1',
        userId: 'u-student-1',
        courseId: 'c-agniveer-gd',
        courseTitle: 'Agniveer GD Complete Batch 2026',
        amount: 799,
        couponCode: 'JAIHIND20',
        receiptNumber: 'RCPT-20260203-01',
        status: 'paid',
        createdAt: '2026-02-03T11:30:00.000Z',
      },
    ],
    studyMaterials: [
      {
        id: 'mat-1',
        subject: 'Army Special',
        chapter: 'Defence Organisation',
        title: 'Indian Army Commands, Regiments & Gallantry Awards',
        titleHi: 'भारतीय थल सेना कमान, रेजिमेंट व वीरता पुरस्कार',
        summary: 'Complete revision sheet covering Param Vir Chakra recipients, 7 Army Commands, and joint military exercises.',
        content:
          '1. PARAM VIR CHAKRA (PVC): Highest wartime gallantry award in India. First recipient: Major Somnath Sharma (1947). Youngest recipient: Grenadier Yogendra Singh Yadav (Kargil, 1999).\n\n2. ARMY COMMANDS & HEADQUARTERS:\n- Northern Command: Udhampur\n- Western Command: Chandimandir\n- Eastern Command: Kolkata\n- Southern Command: Pune\n- Central Command: Lucknow\n- South Western Command: Jaipur\n- Army Training Command (ARTRAC): Shimla\n\n3. IMPORTANT JOINT EXERCISES:\n- Yudh Abhyas & Vajra Prahar: India - USA\n- Shakti / Varuna / Garuda: India - France\n- Surya Kiran: India - Nepal\n- Dharma Guardian: India - Japan',
        isFree: true,
        allowDownload: true,
        createdAt: '2026-01-25T08:00:00.000Z',
      },
      {
        id: 'mat-2',
        subject: 'General Science',
        chapter: 'Biology & Human Body',
        title: 'Vitamins, Deficiency Diseases & Blood Groups Chart',
        titleHi: 'विटामिन, कमी से होने वाले रोग व रक्त समूह चार्ट',
        summary: 'High-yield tabular notes for Agniveer GD & Nursing Assistant science section.',
        content:
          'VITAMINS & SCIENTIFIC NAMES:\n- Vitamin A (Retinol): Deficiency -> Night Blindness\n- Vitamin B1 (Thiamine): Deficiency -> Beriberi\n- Vitamin C (Ascorbic Acid): Deficiency -> Scurvy\n- Vitamin D (Calciferol): Deficiency -> Rickets\n- Vitamin K (Phylloquinone): Helps in blood clotting\n\nBLOOD GROUPS:\n- Universal Donor: O Negative\n- Universal Recipient: AB Positive\n- Normal Human Blood pH: 7.35 to 7.45',
        isFree: true,
        allowDownload: true,
        createdAt: '2026-01-28T08:00:00.000Z',
      },
      {
        id: 'mat-3',
        subject: 'Mathematics',
        chapter: 'Mensuration & Algebra',
        title: '2D & 3D Geometry Formulas Formula Sheet',
        titleHi: 'क्षेत्रमिति 2D व 3D सूत्र संग्रह',
        summary: 'All area, perimeter, surface area, and volume formulas needed for Army CEE.',
        content:
          'MENSURATION QUICK FORMULAS:\n- Circle Area: pi * r^2 | Circumference: 2 * pi * r\n- Cylinder Volume: pi * r^2 * h | Curved Surface Area: 2 * pi * r * h\n- Cone Volume: (1/3) * pi * r^2 * h\n- Sphere Volume: (4/3) * pi * r^3 | Surface Area: 4 * pi * r^2\n- Pythagoras Theorem: Hypotenuse^2 = Base^2 + Perpendicular^2',
        isFree: true,
        allowDownload: true,
        createdAt: '2026-02-01T08:00:00.000Z',
      },
      {
        id: 'mat-4',
        subject: 'General Knowledge',
        chapter: 'Indian Constitution',
        title: 'Fundamental Rights, Articles & Schedules Summary',
        titleHi: 'मौलिक अधिकार, प्रमुख अनुच्छेद एवं अनुसूचियाँ',
        summary: 'Concise Polity revision sheet covering Articles 12-51A and Constitutional Amendments.',
        content:
          'KEY CONSTITUTIONAL FACTS:\n- Article 14: Equality before Law\n- Article 17: Abolition of Untouchability\n- Article 21A: Right to Free & Compulsory Education (6-14 years)\n- Article 32: Right to Constitutional Remedies (Heart & Soul of Constitution - Dr. B.R. Ambedkar)\n- Minimum age for Lok Sabha: 25 years | Rajya Sabha: 30 years | President: 35 years',
        isFree: true,
        allowDownload: true,
        createdAt: '2026-02-04T08:00:00.000Z',
      },
    ],
    bookmarks: [{ userId: 'u-student-1', materialId: 'mat-1' }],
    tests: [
      {
        id: 't-daily-gk-1',
        courseId: null,
        title: 'Daily Army GK & Defence Quiz #1',
        titleHi: 'दैनिक आर्मी सामान्य ज्ञान क्विज़ #1',
        category: 'Daily Quiz',
        subject: 'General Knowledge',
        durationMinutes: 10,
        totalMarks: 10,
        marksPerQuestion: 2,
        negativeMarks: 0.5,
        isPublished: true,
        isFree: true,
        createdAt: '2026-02-01T08:00:00.000Z',
      },
      {
        id: 't-agniveer-gd-mock-1',
        courseId: 'c-agniveer-gd',
        title: 'Agniveer GD Full Pattern Mock Test #1',
        titleHi: 'अग्निवीर जीडी पूर्ण पैटर्न मॉक टेस्ट #1',
        category: 'Full Mock Test',
        subject: 'All Subjects',
        durationMinutes: 25,
        totalMarks: 20,
        marksPerQuestion: 2,
        negativeMarks: 0.5,
        isPublished: true,
        isFree: true,
        createdAt: '2026-02-03T08:00:00.000Z',
      },
      {
        id: 't-science-drill',
        courseId: 'c-agniveer-tech',
        title: 'General Science & Physics Rapid Drill',
        titleHi: 'सामान्य विज्ञान व भौतिकी त्वरित अभ्यास',
        category: 'Subject-wise Test',
        subject: 'General Science',
        durationMinutes: 12,
        totalMarks: 12,
        marksPerQuestion: 2,
        negativeMarks: 0.5,
        isPublished: true,
        isFree: true,
        createdAt: '2026-02-05T08:00:00.000Z',
      },
    ],
    questions: [
      // Test 1: Daily Quiz (5 Qs)
      {
        id: 'q-101',
        testId: 't-daily-gk-1',
        questionText: 'Where is the Integrated Headquarters of the Ministry of Defence (Army) located?',
        questionTextHi: 'रक्षा मंत्रालय (थल सेना) का एकीकृत मुख्यालय कहाँ स्थित है?',
        optionA: 'Dehradun',
        optionB: 'New Delhi',
        optionC: 'Pune',
        optionD: 'Shimla',
        correctOption: 'B',
        explanation: 'Integrated Headquarters of Ministry of Defence (Army) is located in New Delhi.',
        sortOrder: 1,
      },
      {
        id: 'q-102',
        testId: 't-daily-gk-1',
        questionText: 'Which Indian Army Command is headquartered at Udhampur?',
        questionTextHi: 'भारतीय थल सेना के किस कमान का मुख्यालय उधमपुर में है?',
        optionA: 'Western Command',
        optionB: 'Eastern Command',
        optionC: 'Northern Command',
        optionD: 'Central Command',
        correctOption: 'C',
        explanation: 'Northern Command of the Indian Army is headquartered in Udhampur, Jammu & Kashmir.',
        sortOrder: 2,
      },
      {
        id: 'q-103',
        testId: 't-daily-gk-1',
        questionText: 'Who was the first recipient of India’s highest wartime gallantry award, the Param Vir Chakra?',
        questionTextHi: 'भारत के सर्वोच्च युद्धकालीन वीरता पुरस्कार परमवीर चक्र के प्रथम प्राप्तकर्ता कौन थे?',
        optionA: 'Maj. Somnath Sharma',
        optionB: 'Capt. Vikram Batra',
        optionC: 'Subedar Joginder Singh',
        optionD: 'Maj. Shaitan Singh',
        correctOption: 'A',
        explanation: 'Major Somnath Sharma (4th Battalion, Kumaon Regiment) was posthumously awarded the first Param Vir Chakra in 1947.',
        sortOrder: 3,
      },
      {
        id: 'q-104',
        testId: 't-daily-gk-1',
        questionText: 'Indian Army Day is observed every year on which date?',
        questionTextHi: 'प्रतिवर्ष भारतीय थल सेना दिवस किस तिथि को मनाया जाता है?',
        optionA: '8 October',
        optionB: '4 December',
        optionC: '15 January',
        optionD: '26 July',
        correctOption: 'C',
        explanation: 'Army Day is celebrated on 15 January to commemorate Field Marshal K.M. Cariappa taking over as the first Indian Commander-in-Chief in 1949.',
        sortOrder: 4,
      },
      {
        id: 'q-105',
        testId: 't-daily-gk-1',
        questionText: 'Where is the Indian Military Academy (IMA) situated?',
        questionTextHi: 'भारतीय सैन्य अकादमी (IMA) कहाँ स्थित है?',
        optionA: 'Khadakwasla',
        optionB: 'Dehradun',
        optionC: 'Gaya',
        optionD: 'Wellington',
        correctOption: 'B',
        explanation: 'The Indian Military Academy (IMA) is located in Dehradun, Uttarakhand.',
        sortOrder: 5,
      },
      // Test 2: Full Mock Test #1 (10 Qs)
      {
        id: 'q-201',
        testId: 't-agniveer-gd-mock-1',
        questionText: 'Which line demarcates the boundary between India and China in the Eastern sector?',
        questionTextHi: 'पूर्वी क्षेत्र में भारत और चीन के बीच की सीमा को कौन-सी रेखा निर्धारित करती है?',
        optionA: 'Radcliffe Line',
        optionB: 'Durand Line',
        optionC: 'McMahon Line',
        optionD: 'Maginot Line',
        correctOption: 'C',
        explanation: 'The McMahon Line serves as the boundary between Northeast India and Tibet/China.',
        sortOrder: 1,
      },
      {
        id: 'q-202',
        testId: 't-agniveer-gd-mock-1',
        questionText: 'What is the SI unit of Electric Current?',
        questionTextHi: 'विद्युत धारा की SI इकाई क्या है?',
        optionA: 'Volt',
        optionB: 'Ohm',
        optionC: 'Ampere',
        optionD: 'Watt',
        correctOption: 'C',
        explanation: 'Ampere (A) is the SI base unit of electric current.',
        sortOrder: 2,
      },
      {
        id: 'q-203',
        testId: 't-agniveer-gd-mock-1',
        questionText: 'Deficiency of Vitamin C leads to which disease?',
        questionTextHi: 'विटामिन C की कमी से कौन-सा रोग होता है?',
        optionA: 'Rickets',
        optionB: 'Scurvy',
        optionC: 'Beriberi',
        optionD: 'Goitre',
        correctOption: 'B',
        explanation: 'Vitamin C (Ascorbic Acid) deficiency causes Scurvy (bleeding gums).',
        sortOrder: 3,
      },
      {
        id: 'q-204',
        testId: 't-agniveer-gd-mock-1',
        questionText: 'If a cadet runs 36 km/h, what is his speed in metres per second (m/s)?',
        questionTextHi: 'यदि कोई कैडेट 36 किमी/घंटा की गति से दौड़ता है, तो मीटर/सेकंड में उसकी गति क्या होगी?',
        optionA: '10 m/s',
        optionB: '12 m/s',
        optionC: '15 m/s',
        optionD: '18 m/s',
        correctOption: 'A',
        explanation: '36 x (5/18) = 10 m/s.',
        sortOrder: 4,
      },
      {
        id: 'q-205',
        testId: 't-agniveer-gd-mock-1',
        questionText: 'Find the Simple Interest on Rs. 5,000 at 8% per annum for 3 years.',
        questionTextHi: '5,000 रुपये पर 8% वार्षिक ब्याज की दर से 3 वर्षों का साधारण ब्याज ज्ञात करें।',
        optionA: 'Rs. 1,000',
        optionB: 'Rs. 1,200',
        optionC: 'Rs. 1,400',
        optionD: 'Rs. 1,500',
        correctOption: 'B',
        explanation: 'SI = (P x R x T) / 100 = (5000 x 8 x 3) / 100 = Rs. 1,200.',
        sortOrder: 5,
      },
      {
        id: 'q-206',
        testId: 't-agniveer-gd-mock-1',
        questionText: 'Which Article of the Indian Constitution abolishes Untouchability?',
        questionTextHi: 'भारतीय संविधान का कौन-सा अनुच्छेद अस्पृश्यता को समाप्त करता है?',
        optionA: 'Article 14',
        optionB: 'Article 15',
        optionC: 'Article 17',
        optionD: 'Article 21',
        correctOption: 'C',
        explanation: 'Article 17 of the Indian Constitution abolishes untouchability and forbids its practice in any form.',
        sortOrder: 6,
      },
      {
        id: 'q-207',
        testId: 't-agniveer-gd-mock-1',
        questionText: 'Which gas is most abundant in Earth’s atmosphere?',
        questionTextHi: 'पृथ्वी के वायुमंडल में कौन-सी गैस सर्वाधिक मात्रा में पाई जाती है?',
        optionA: 'Oxygen',
        optionB: 'Nitrogen',
        optionC: 'Carbon Dioxide',
        optionD: 'Argon',
        correctOption: 'B',
        explanation: 'Nitrogen makes up approximately 78% of Earth’s atmosphere.',
        sortOrder: 7,
      },
      {
        id: 'q-208',
        testId: 't-agniveer-gd-mock-1',
        questionText: 'Complete the series: 3, 9, 27, 81, ?',
        questionTextHi: 'श्रृंखला पूर्ण करें: 3, 9, 27, 81, ?',
        optionA: '162',
        optionB: '243',
        optionC: '216',
        optionD: '324',
        correctOption: 'B',
        explanation: 'Each term is multiplied by 3: 81 x 3 = 243.',
        sortOrder: 8,
      },
      {
        id: 'q-209',
        testId: 't-agniveer-gd-mock-1',
        questionText: 'Which river is known as the "Dakshina Ganga"?',
        questionTextHi: 'किस नदी को "दक्षिण गंगा" के नाम से जाना जाता है?',
        optionA: 'Krishna',
        optionB: 'Kaveri',
        optionC: 'Godavari',
        optionD: 'Narmada',
        correctOption: 'C',
        explanation: 'Godavari is the largest peninsular river and is known as Dakshina Ganga.',
        sortOrder: 9,
      },
      {
        id: 'q-210',
        testId: 't-agniveer-gd-mock-1',
        questionText: 'What is the average of the first five prime numbers?',
        questionTextHi: 'प्रथम पाँच अभाज्य संख्याओं का औसत क्या है?',
        optionA: '5.0',
        optionB: '5.6',
        optionC: '6.2',
        optionD: '4.8',
        correctOption: 'B',
        explanation: 'First five primes: 2 + 3 + 5 + 7 + 11 = 28. Average = 28 / 5 = 5.6.',
        sortOrder: 10,
      },
      // Test 3: Science Drill (6 Qs)
      {
        id: 'q-301',
        testId: 't-science-drill',
        questionText: 'What is the chemical formula of Common Salt?',
        questionTextHi: 'साधारण नमक का रासायनिक सूत्र क्या है?',
        optionA: 'KCl',
        optionB: 'NaCl',
        optionC: 'NaOH',
        optionD: 'CaCl2',
        correctOption: 'B',
        explanation: 'Sodium Chloride (NaCl) is common table salt.',
        sortOrder: 1,
      },
      {
        id: 'q-302',
        testId: 't-science-drill',
        questionText: 'Which blood group is known as the Universal Donor?',
        questionTextHi: 'किस रक्त समूह को सर्वदाता (Universal Donor) कहा जाता है?',
        optionA: 'AB+',
        optionB: 'O-',
        optionC: 'A+',
        optionD: 'B-',
        correctOption: 'B',
        explanation: 'O Negative (O-) red blood cells lack A, B, and Rh antigens.',
        sortOrder: 2,
      },
      {
        id: 'q-303',
        testId: 't-science-drill',
        questionText: 'At what angle of projection does a projectile achieve maximum horizontal range?',
        questionTextHi: 'किस प्रक्षेपण कोण पर किसी प्रक्षेप्य की क्षैतिज परास अधिकतम होती है?',
        optionA: '30 degrees',
        optionB: '45 degrees',
        optionC: '60 degrees',
        optionD: '90 degrees',
        correctOption: 'B',
        explanation: 'Range R = (u^2 sin 2θ)/g is maximum when sin 2θ = 1, i.e., θ = 45 degrees.',
        sortOrder: 3,
      },
      {
        id: 'q-304',
        testId: 't-science-drill',
        questionText: 'Which mirror is used in vehicle headlights to produce a parallel beam of light?',
        questionTextHi: 'वाहनों की हेडलाइट में समानांतर प्रकाश किरण पुंज के लिए किस दर्पण का उपयोग होता है?',
        optionA: 'Convex mirror',
        optionB: 'Concave mirror',
        optionC: 'Plane mirror',
        optionD: 'Cylindrical mirror',
        correctOption: 'B',
        explanation: 'A concave mirror reflects light from its focus as a strong parallel beam.',
        sortOrder: 4,
      },
      {
        id: 'q-305',
        testId: 't-science-drill',
        questionText: 'Sound waves travel fastest in which medium?',
        questionTextHi: 'ध्वनि तरंगें किस माध्यम में सबसे तेज चलती हैं?',
        optionA: 'Vacuum',
        optionB: 'Air',
        optionC: 'Water',
        optionD: 'Steel (Solid)',
        correctOption: 'D',
        explanation: 'Sound travels fastest in solids due to high elasticity and closely packed molecules.',
        sortOrder: 5,
      },
      {
        id: 'q-306',
        testId: 't-science-drill',
        questionText: 'Which organelle is called the Powerhouse of the Cell?',
        questionTextHi: 'किस कोशिकांग को कोशिका का पावरहाउस कहा जाता है?',
        optionA: 'Ribosome',
        optionB: 'Mitochondria',
        optionC: 'Nucleus',
        optionD: 'Golgi body',
        correctOption: 'B',
        explanation: 'Mitochondria generate ATP energy through cellular respiration.',
        sortOrder: 6,
      },
    ],
    testAttempts: [
      {
        id: 'att-1',
        testId: 't-agniveer-gd-mock-1',
        testTitle: 'Agniveer GD Full Pattern Mock Test #1',
        userId: 'u-student-2',
        answers: {},
        score: 17.5,
        totalMarks: 20,
        correctCount: 9,
        incorrectCount: 1,
        unattemptedCount: 0,
        submittedAt: '2026-02-08T14:20:00.000Z',
      },
      {
        id: 'att-2',
        testId: 't-daily-gk-1',
        testTitle: 'Daily Army GK & Defence Quiz #1',
        userId: 'u-student-2',
        answers: {},
        score: 10,
        totalMarks: 10,
        correctCount: 5,
        incorrectCount: 0,
        unattemptedCount: 0,
        submittedAt: '2026-02-09T10:15:00.000Z',
      },
      {
        id: 'att-3',
        testId: 't-agniveer-gd-mock-1',
        testTitle: 'Agniveer GD Full Pattern Mock Test #1',
        userId: 'u-student-3',
        answers: {},
        score: 15,
        totalMarks: 20,
        correctCount: 8,
        incorrectCount: 2,
        unattemptedCount: 0,
        submittedAt: '2026-02-09T16:40:00.000Z',
      },
      {
        id: 'att-4',
        testId: 't-daily-gk-1',
        testTitle: 'Daily Army GK & Defence Quiz #1',
        userId: 'u-student-1',
        answers: {},
        score: 7.5,
        totalMarks: 10,
        correctCount: 4,
        incorrectCount: 1,
        unattemptedCount: 0,
        submittedAt: '2026-02-10T09:10:00.000Z',
      },
    ],
    currentAffairs: [
      {
        id: 'ca-1',
        title: 'Indigenous Air Defence & Radar Integration Milestone',
        titleHi: 'स्वदेशी वायु रक्षा एवं रडार एकीकरण की महत्वपूर्ण उपलब्धि',
        category: 'Defence',
        frequency: 'Daily',
        content:
          'Recent trials of indigenous medium-range surface-to-air systems strengthened multi-layered tactical air defence readiness. Important GK takeaway: DRDO develops Akash and QRSAM surface-to-air missile systems.',
        contentHi:
          'स्वदेशी मध्यम दूरी की सतह से हवा में मार करने वाली प्रणालियों के परीक्षण ने सामरिक वायु रक्षा को मजबूत किया। मुख्य परीक्षा तथ्य: आकाश और QRSAM मिसाइल प्रणालियाँ DRDO द्वारा विकसित हैं।',
        publishedDate: '2026-12-02',
      },
      {
        id: 'ca-2',
        title: 'Agniveer CEE Online Practice Window & Document Checklist',
        titleHi: 'अग्निवीर CEE ऑनलाइन अभ्यास एवं दस्तावेज़ जांच सूची',
        category: 'Govt Updates',
        frequency: 'Weekly',
        content:
          'Candidates preparing for upcoming Army rallies should keep their 10th/12th mark sheets, Aadhaar-linked mobile number, domicile certificate, and NCC A/B/C certificates (for bonus marks) verified in advance.',
        contentHi:
          'आगामी आर्मी भर्ती रैली की तैयारी करने वाले अभ्यर्थी 10वीं/12वीं की अंकतालिका, आधार-लिंक्ड मोबाइल नंबर, निवास प्रमाणपत्र व एनसीसी A/B/C प्रमाणपत्र पहले से तैयार रखें।',
        publishedDate: '2026-11-30',
      },
      {
        id: 'ca-3',
        title: 'Bilateral Exercise Surya Kiran Highlights Mountain Warfare',
        titleHi: 'संयुक्त सैन्य अभ्यास सूर्य किरण में पर्वतीय युद्ध कौशल का प्रदर्शन',
        category: 'Defence',
        frequency: 'Monthly',
        content:
          'Exercise Surya Kiran is conducted annually between the Indian Army and the Nepali Army to enhance interoperability in jungle warfare and counter-terrorism operations.',
        contentHi:
          'सूर्य किरण अभ्यास प्रतिवर्ष भारतीय सेना और नेपाली सेना के बीच जंगल युद्ध और आतंकवाद-रोधी अभियानों में समन्वय बढ़ाने हेतु आयोजित किया जाता है।',
        publishedDate: '2026-11-26',
      },
    ],
    certificates: [
      {
        id: 'cert-1',
        certificateCode: 'APK-CERT-2026-101',
        userId: 'u-student-1',
        studentName: 'Surya Pratap Singh',
        courseId: 'c-foundation',
        courseTitle: 'Army Foundation Free Starter',
        issuedAt: '2026-02-06T12:00:00.000Z',
      },
    ],
    doubts: [
      {
        id: 'dbt-1',
        userId: 'u-student-1',
        studentName: 'Surya Pratap Singh',
        courseId: 'c-agniveer-gd',
        courseTitle: 'Agniveer GD Complete Batch 2026',
        question: 'How many bonus marks are awarded in Agniveer GD CEE for an NCC "C" Certificate holder?',
        teacherReply:
          'For Agniveer GD & Tradesmen categories, an NCC "C" Certificate awards 20 bonus marks in the final merit calculation. Keep practicing mock tests to stay well above cut-off!',
        repliedByName: 'Kuldeep Singh',
        createdAt: '2026-02-08T11:00:00.000Z',
      },
    ],
    notifications: [
      {
        id: 'notif-1',
        title: 'Agniveer GD Full Mock Test #1 Live',
        body: 'Attempt the new negative-marking CBT practice test and compare your score on the All-India Leaderboard.',
        category: 'Test',
        createdAt: '2026-12-01T09:00:00.000Z',
      },
      {
        id: 'notif-2',
        title: 'Festival Batch Offer: Use Code JAIHIND20',
        body: 'Apply coupon code JAIHIND20 at checkout to receive 20% off any Agniveer paid batch.',
        category: 'Offer',
        createdAt: '2026-11-29T10:30:00.000Z',
      },
    ],
    activityLogs: [
      {
        id: 'log-1',
        actorName: 'Kuldeep Singh',
        action: 'INITIALIZE_PLATFORM',
        details: 'Seeded Army Prep With Kuldeep batches, mock test series, and Super Admin controls.',
        createdAt: '2026-01-10T08:00:00.000Z',
      },
    ],
  };
}

function loadDB(): DBSchema {
  if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
  if (!fs.existsSync(DB_FILE)) {
    const initial = createInitialDB();
    fs.writeFileSync(DB_FILE, JSON.stringify(initial, null, 2), 'utf8');
    return initial;
  }
  const parsed: DBSchema = JSON.parse(fs.readFileSync(DB_FILE, 'utf8'));
  if (!parsed.appSettings.paymentConfig) {
    parsed.appSettings.paymentConfig = {
      mode: 'both',
      upiId: 'kuldeep@upi',
      upiPayeeName: 'Kuldeep Singh · Army Prep',
      upiQrUrl: '',
      razorpayKeyId: '',
      razorpayKeySecret: '',
      razorpayEnabled: false,
    };
  }
  if (!parsed.appSettings.uiControls) {
    parsed.appSettings.uiControls = DEFAULT_UI_CONTROLS;
  }
  const targetStaffEmail = 'kuldeep@army02.com';
  const targetStaffPass = hashPassword('Armyprep@02');
  let staffMigrated = false;
  for (const staffId of ['u-super-kuldeep', 'u-admin-1', 'u-teacher-1']) {
    const u = parsed.users.find((usr) => usr.id === staffId);
    if (u && (u.email !== targetStaffEmail || u.passwordHash !== targetStaffPass)) {
      u.email = targetStaffEmail;
      u.passwordHash = targetStaffPass;
      staffMigrated = true;
    }
  }
  if (staffMigrated) {
    fs.writeFileSync(DB_FILE, JSON.stringify(parsed, null, 2), 'utf8');
  }
  return parsed;
}

function saveDB(db: DBSchema) {
  if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
  fs.writeFileSync(DB_FILE, JSON.stringify(db, null, 2), 'utf8');
}

function sanitizeUser(u: StoredUser) {
  const { passwordHash: _omit, ...rest } = u;
  return rest;
}

function publicSettings(settings: DBSchema['appSettings']) {
  const { razorpayKeySecret: _sec, ...safePayment } = settings.paymentConfig;
  return {
    ...settings,
    paymentConfig: safePayment,
  };
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '8mb' }));

  const db = loadDB();

  const getAuthUser = (req: express.Request): StoredUser | null => {
    const auth = req.headers.authorization;
    if (!auth?.startsWith('Bearer ')) return null;
    const verified = verifyToken(auth.slice(7));
    if (!verified) return null;
    const user = db.users.find((u) => u.id === verified.userId);
    if (!user || user.isBlocked) return null;
    return user;
  };

  const requireAuth = (req: express.Request, res: express.Response): StoredUser | null => {
    const u = getAuthUser(req);
    if (!u) {
      res.status(401).json({ error: 'Authentication required' });
      return null;
    }
    return u;
  };

  const requireRole = (req: express.Request, res: express.Response, roles: UserRole[]): StoredUser | null => {
    const u = requireAuth(req, res);
    if (!u) return null;
    if (!roles.includes(u.role)) {
      res.status(403).json({ error: 'Insufficient permissions for this action' });
      return null;
    }
    return u;
  };

  // --- AUTH ---
  app.post('/api/auth/login', (req, res) => {
    const { email, password, portal, role } = req.body || {};
    if (!email || !password) return res.status(400).json({ error: 'Email and password are required' });
    const normalizedEmail = String(email).trim().toLowerCase();
    const passHash = hashPassword(String(password));
    const matches = db.users.filter(
      (u) => u.email.toLowerCase() === normalizedEmail && u.passwordHash === passHash
    );
    if (matches.length === 0) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }
    const activeMatches = matches.filter((u) => !u.isBlocked);
    if (activeMatches.length === 0) {
      return res.status(403).json({ error: 'This account has been suspended by administration' });
    }
    const candidates =
      portal === 'staff' ? activeMatches.filter((u) => u.role !== 'student') : activeMatches;
    if (portal === 'staff' && candidates.length === 0) {
      return res.status(403).json({ error: 'Student accounts cannot access Staff/Admin Portal' });
    }
    const priority: Record<UserRole, number> = {
      super_admin: 4,
      admin: 3,
      teacher: 2,
      student: 1,
    };
    const requestedRole = typeof role === 'string' ? (role as UserRole) : undefined;
    const chosen =
      (requestedRole ? candidates.find((u) => u.role === requestedRole) : undefined) ||
      [...candidates].sort((a, b) => priority[b.role] - priority[a.role])[0];

    const token = createToken(chosen.id, chosen.role);
    res.json({ token, user: sanitizeUser(chosen) });
  });

  app.post('/api/auth/register', (req, res) => {
    const { fullName, email, mobile, state, district, password } = req.body || {};
    if (!fullName || !email || !password) {
      return res.status(400).json({ error: 'Full name, email, and password are required' });
    }
    if (db.users.some((u) => u.email.toLowerCase() === String(email).trim().toLowerCase())) {
      return res.status(409).json({ error: 'An account with this email already exists' });
    }
    const newUser: StoredUser = {
      id: `u-${crypto.randomUUID().slice(0, 8)}`,
      studentCode: `APK-${crypto.randomBytes(3).toString('hex').toUpperCase()}`,
      fullName: String(fullName).trim(),
      email: String(email).trim().toLowerCase(),
      mobile: String(mobile || '').trim(),
      state: String(state || 'Rajasthan').trim(),
      district: String(district || 'Jaipur').trim(),
      role: 'student',
      passwordHash: hashPassword(String(password)),
      isBlocked: false,
      preferredLanguage: 'en',
      createdAt: new Date().toISOString(),
    };
    db.users.push(newUser);
    // Auto-enroll in free starter course
    db.enrollments.push({
      id: `enr-${crypto.randomUUID().slice(0, 8)}`,
      userId: newUser.id,
      courseId: 'c-foundation',
      paymentId: null,
      enrolledAt: new Date().toISOString(),
    });
    saveDB(db);
    const token = createToken(newUser.id, newUser.role);
    res.status(201).json({ token, user: sanitizeUser(newUser) });
  });

  app.get('/api/auth/me', (req, res) => {
    const user = getAuthUser(req);
    if (!user) return res.status(401).json({ error: 'Not signed in' });
    res.json({ user: sanitizeUser(user) });
  });

  app.patch('/api/auth/profile', (req, res) => {
    const user = requireAuth(req, res);
    if (!user) return;
    const { fullName, mobile, state, district, preferredLanguage } = req.body || {};
    if (fullName) user.fullName = String(fullName).trim();
    if (mobile !== undefined) user.mobile = String(mobile).trim();
    if (state) user.state = String(state).trim();
    if (district) user.district = String(district).trim();
    if (preferredLanguage === 'en' || preferredLanguage === 'hi') user.preferredLanguage = preferredLanguage;
    saveDB(db);
    res.json({ user: sanitizeUser(user) });
  });

  // --- SETTINGS (BRANDING, PAYMENT QR / RAZORPAY & UI CONTROLS) ---
  app.get('/api/settings', (_req, res) => {
    res.json(publicSettings(db.appSettings));
  });

  app.put('/api/settings', (req, res) => {
    const actor = requireRole(req, res, ['super_admin']);
    if (!actor) return;
    const allowed = [
      'appName',
      'tagline',
      'logoUrl',
      'bannerUrl',
      'examTitle',
      'examTitleHi',
      'examDate',
      'contactPhone',
      'contactEmail',
      'youtubeUrl',
      'telegramUrl',
      'instagramUrl',
      'aboutUs',
      'privacyPolicy',
      'termsConditions',
    ] as const;

    for (const key of allowed) {
      if (req.body[key] !== undefined) {
        (db.appSettings as any)[key] = String(req.body[key]);
      }
    }
    db.appSettings.updatedAt = new Date().toISOString();
    db.activityLogs.unshift({
      id: `log-${crypto.randomUUID().slice(0, 8)}`,
      actorName: actor.fullName,
      action: 'UPDATE_BRANDING_SETTINGS',
      details: `Updated app branding / logo / configuration (${db.appSettings.appName})`,
      createdAt: new Date().toISOString(),
    });
    saveDB(db);
    res.json(publicSettings(db.appSettings));
  });

  app.put('/api/settings/payment', (req, res) => {
    const actor = requireRole(req, res, ['super_admin']);
    if (!actor) return;
    const { mode, upiId, upiPayeeName, upiQrUrl, razorpayKeyId, razorpayKeySecret, razorpayEnabled } = req.body || {};
    if (['upi_qr', 'razorpay', 'both'].includes(mode)) db.appSettings.paymentConfig.mode = mode;
    if (upiId !== undefined) db.appSettings.paymentConfig.upiId = String(upiId).trim();
    if (upiPayeeName !== undefined) db.appSettings.paymentConfig.upiPayeeName = String(upiPayeeName).trim();
    if (upiQrUrl !== undefined) db.appSettings.paymentConfig.upiQrUrl = String(upiQrUrl);
    if (razorpayKeyId !== undefined) db.appSettings.paymentConfig.razorpayKeyId = String(razorpayKeyId).trim();
    if (razorpayKeySecret && String(razorpayKeySecret).trim().length > 0) {
      db.appSettings.paymentConfig.razorpayKeySecret = String(razorpayKeySecret).trim();
    }
    if (razorpayEnabled !== undefined) db.appSettings.paymentConfig.razorpayEnabled = Boolean(razorpayEnabled);
    db.appSettings.updatedAt = new Date().toISOString();

    db.activityLogs.unshift({
      id: `log-${crypto.randomUUID().slice(0, 8)}`,
      actorName: actor.fullName,
      action: 'UPDATE_PAYMENT_GATEWAY',
      details: `Updated direct payment setup (Mode: ${db.appSettings.paymentConfig.mode}, UPI: ${db.appSettings.paymentConfig.upiId})`,
      createdAt: new Date().toISOString(),
    });
    saveDB(db);
    res.json(publicSettings(db.appSettings));
  });

  app.put('/api/settings/ui-controls', (req, res) => {
    const actor = requireRole(req, res, ['super_admin', 'admin']);
    if (!actor) return;
    const { uiControls, reset } = req.body || {};
    if (reset) {
      db.appSettings.uiControls = DEFAULT_UI_CONTROLS.map((c) => ({ ...c }));
    } else if (Array.isArray(uiControls)) {
      db.appSettings.uiControls = uiControls.map((c: any) => ({
        id: String(c.id),
        group: c.group === 'nav' ? 'nav' : 'button',
        labelEn: String(c.labelEn || '').trim() || String(c.id),
        labelHi: String(c.labelHi || c.labelEn || '').trim(),
        visible: Boolean(c.visible),
      }));
    }
    db.appSettings.updatedAt = new Date().toISOString();
    db.activityLogs.unshift({
      id: `log-${crypto.randomUUID().slice(0, 8)}`,
      actorName: actor.fullName,
      action: 'UPDATE_UI_CONTROLS',
      details: reset ? 'Reset UI buttons & navigation to default' : 'Edited / toggled app buttons & navigation',
      createdAt: new Date().toISOString(),
    });
    saveDB(db);
    res.json(publicSettings(db.appSettings));
  });

  // --- COURSES & LESSONS ---
  app.get('/api/courses', (req, res) => {
    const user = getAuthUser(req);
    const isStaff = user && ['super_admin', 'admin', 'teacher'].includes(user.role);
    const visible = db.courses.filter((c) => c.isPublished || isStaff);
    const enriched = visible.map((c) => {
      const lessonCount = db.lessons.filter((l) => l.courseId === c.id).length;
      const isEnrolled = user
        ? c.isFree || db.enrollments.some((e) => e.userId === user.id && e.courseId === c.id)
        : false;
      const completedCount = user
        ? db.lessons.filter(
            (l) =>
              l.courseId === c.id &&
              db.lessonProgress.some((p) => p.userId === user.id && p.lessonId === l.id && p.completed)
          ).length
        : 0;
      return { ...c, lessonCount, isEnrolled, completedCount };
    });
    res.json(enriched);
  });

  app.get('/api/courses/:id/lessons', (req, res) => {
    const user = getAuthUser(req);
    const course = db.courses.find((c) => c.id === req.params.id);
    if (!course) return res.status(404).json({ error: 'Course not found' });

    const isStaff = user && ['super_admin', 'admin', 'teacher'].includes(user.role);
    const isEnrolled = user
      ? course.isFree || db.enrollments.some((e) => e.userId === user.id && e.courseId === course.id)
      : false;

    const lessons = db.lessons
      .filter((l) => l.courseId === course.id)
      .sort((a, b) => a.sortOrder - b.sortOrder)
      .map((l) => {
        const unlocked = isStaff || isEnrolled || l.isFreePreview;
        const completed = user
          ? db.lessonProgress.some((p) => p.userId === user.id && p.lessonId === l.id && p.completed)
          : false;
        return {
          ...l,
          unlocked,
          completed,
          notesSummary: unlocked ? l.notesSummary : 'Enroll in this batch to unlock full lesson notes & video lecture.',
          videoUrl: unlocked ? l.videoUrl : '',
        };
      });
    res.json({
      course: {
        ...course,
        liveStreamUrl: isStaff || isEnrolled ? course.liveStreamUrl : '',
      },
      isEnrolled,
      lessons,
    });
  });

  app.post('/api/courses', (req, res) => {
    const actor = requireRole(req, res, ['super_admin', 'admin', 'teacher']);
    if (!actor) return;
    const { title, titleHi, category, description, descriptionHi, teacherName, durationText, price, isFree, isPublished, thumbnailUrl } =
      req.body || {};
    if (!title || !category) return res.status(400).json({ error: 'Title and category are required' });
    const course = {
      id: `c-${crypto.randomUUID().slice(0, 8)}`,
      title: String(title).trim(),
      titleHi: String(titleHi || title).trim(),
      category: String(category).trim(),
      description: String(description || '').trim(),
      descriptionHi: String(descriptionHi || description || '').trim(),
      thumbnailUrl: String(thumbnailUrl || '/src/assets/images/course_agniveer_gd_1796288235167.jpg'),
      teacherName: String(teacherName || actor.fullName).trim(),
      durationText: String(durationText || '3 Months').trim(),
      price: isFree ? 0 : Number(price || 0),
      isFree: Boolean(isFree || Number(price || 0) === 0),
      isPublished: isPublished !== false,
      liveActive: false,
      liveTitle: '',
      liveStreamUrl: '',
      liveStartedAt: null,
      createdAt: new Date().toISOString(),
    };
    db.courses.unshift(course);
    db.activityLogs.unshift({
      id: `log-${crypto.randomUUID().slice(0, 8)}`,
      actorName: actor.fullName,
      action: 'CREATE_COURSE',
      details: course.title,
      createdAt: new Date().toISOString(),
    });
    saveDB(db);
    res.status(201).json(course);
  });

  app.patch('/api/courses/:id', (req, res) => {
    const actor = requireRole(req, res, ['super_admin', 'admin', 'teacher']);
    if (!actor) return;
    const course = db.courses.find((c) => c.id === req.params.id);
    if (!course) return res.status(404).json({ error: 'Course not found' });
    if (req.body.isPublished !== undefined) course.isPublished = Boolean(req.body.isPublished);
    if (req.body.price !== undefined) {
      course.price = Number(req.body.price);
      course.isFree = course.price <= 0;
    }
    if (req.body.title) course.title = String(req.body.title).trim();
    if (req.body.titleHi) course.titleHi = String(req.body.titleHi).trim();
    if (req.body.category) course.category = String(req.body.category).trim();
    if (req.body.durationText) course.durationText = String(req.body.durationText).trim();
    if (req.body.description !== undefined) course.description = String(req.body.description).trim();
    if (req.body.liveActive !== undefined) {
      course.liveActive = Boolean(req.body.liveActive);
      course.liveStartedAt = course.liveActive ? new Date().toISOString() : null;
    }
    if (req.body.liveTitle !== undefined) course.liveTitle = String(req.body.liveTitle).trim();
    if (req.body.liveStreamUrl !== undefined) course.liveStreamUrl = String(req.body.liveStreamUrl).trim();
    saveDB(db);
    res.json(course);
  });

  app.delete('/api/courses/:id', (req, res) => {
    const actor = requireRole(req, res, ['super_admin', 'admin']);
    if (!actor) return;
    const idx = db.courses.findIndex((c) => c.id === req.params.id);
    if (idx === -1) return res.status(404).json({ error: 'Course not found' });
    const [removed] = db.courses.splice(idx, 1);
    db.lessons = db.lessons.filter((l) => l.courseId !== removed.id);
    db.enrollments = db.enrollments.filter((e) => e.courseId !== removed.id);
    db.activityLogs.unshift({
      id: `log-${crypto.randomUUID().slice(0, 8)}`,
      actorName: actor.fullName,
      action: 'DELETE_COURSE',
      details: `Deleted course "${removed.title}" and its lessons`,
      createdAt: new Date().toISOString(),
    });
    saveDB(db);
    res.json({ deleted: true, id: removed.id });
  });

  app.post('/api/courses/:id/lessons', (req, res) => {
    const actor = requireRole(req, res, ['super_admin', 'admin', 'teacher']);
    if (!actor) return;
    const course = db.courses.find((c) => c.id === req.params.id);
    if (!course) return res.status(404).json({ error: 'Course not found' });
    const {
      chapterName,
      title,
      titleHi,
      description,
      durationMinutes,
      videoProvider,
      videoUrl,
      notesSummary,
      isFreePreview,
    } = req.body || {};
    if (!title) return res.status(400).json({ error: 'Lesson title is required' });
    const existingCount = db.lessons.filter((l) => l.courseId === course.id).length;
    const lesson = {
      id: `l-${crypto.randomUUID().slice(0, 8)}`,
      courseId: course.id,
      chapterName: String(chapterName || `Unit ${existingCount + 1}`).trim(),
      title: String(title).trim(),
      titleHi: String(titleHi || title).trim(),
      description: String(description || '').trim(),
      durationMinutes: Number(durationMinutes || 30),
      videoProvider: ['youtube', 'mp4', 'recorded'].includes(videoProvider) ? videoProvider : 'youtube',
      videoUrl: String(videoUrl || '').trim(),
      notesSummary: String(notesSummary || '').trim(),
      sortOrder: existingCount + 1,
      isFreePreview: Boolean(isFreePreview),
    };
    db.lessons.push(lesson);
    saveDB(db);
    res.status(201).json(lesson);
  });

  app.delete('/api/lessons/:id', (req, res) => {
    const actor = requireRole(req, res, ['super_admin', 'admin', 'teacher']);
    if (!actor) return;
    const idx = db.lessons.findIndex((l) => l.id === req.params.id);
    if (idx === -1) return res.status(404).json({ error: 'Lesson not found' });
    const [removed] = db.lessons.splice(idx, 1);
    db.lessonProgress = db.lessonProgress.filter((p) => p.lessonId !== removed.id);
    saveDB(db);
    res.json({ deleted: true, id: removed.id });
  });

  app.post('/api/lessons/:id/toggle-complete', (req, res) => {
    const user = requireAuth(req, res);
    if (!user) return;
    const lesson = db.lessons.find((l) => l.id === req.params.id);
    if (!lesson) return res.status(404).json({ error: 'Lesson not found' });
    const existing = db.lessonProgress.find((p) => p.userId === user.id && p.lessonId === lesson.id);
    if (existing) {
      existing.completed = !existing.completed;
      existing.updatedAt = new Date().toISOString();
    } else {
      db.lessonProgress.push({
        userId: user.id,
        lessonId: lesson.id,
        completed: true,
        updatedAt: new Date().toISOString(),
      });
    }
    saveDB(db);
    const completedNow = db.lessonProgress.find((p) => p.userId === user.id && p.lessonId === lesson.id)?.completed;
    res.json({ lessonId: lesson.id, completed: Boolean(completedNow) });
  });

  // --- ENROLLMENTS, COUPONS, DIRECT UPI QR & RAZORPAY CHECKOUT ---
  app.post('/api/enrollments/checkout', (req, res) => {
    const user = requireAuth(req, res);
    if (!user) return;
    const { courseId, couponCode, paymentMethod, transactionRef } = req.body || {};
    const course = db.courses.find((c) => c.id === courseId);
    if (!course) return res.status(404).json({ error: 'Course not found' });

    if (db.enrollments.some((e) => e.userId === user.id && e.courseId === course.id)) {
      return res.json({ alreadyEnrolled: true, courseId: course.id });
    }

    let finalAmount = course.isFree ? 0 : Number(course.price);
    let appliedCoupon: string | null = null;

    if (!course.isFree && couponCode) {
      const coupon = db.coupons.find(
        (cp) => cp.code.toUpperCase() === String(couponCode).trim().toUpperCase() && cp.isActive
      );
      if (!coupon) return res.status(400).json({ error: 'Invalid or expired coupon code' });
      finalAmount = Math.max(0, Math.round(finalAmount * (1 - coupon.discountPercent / 100)));
      appliedCoupon = coupon.code;
    }

    if (finalAmount > 0 && paymentMethod === 'upi_qr' && !String(transactionRef || '').trim()) {
      return res.status(400).json({ error: 'Please enter your UPI Transaction / UTR Reference Number after scanning QR' });
    }

    if (finalAmount > 0 && paymentMethod === 'razorpay' && !db.appSettings.paymentConfig.razorpayKeyId) {
      return res.status(400).json({ error: 'Razorpay Key ID is not configured yet by Super Admin' });
    }

    let payment: any = null;
    if (finalAmount > 0 || !course.isFree) {
      const method = finalAmount === 0 ? 'free' : paymentMethod === 'razorpay' ? 'razorpay' : 'upi_qr';
      const status = method === 'upi_qr' && finalAmount > 0 ? 'pending_verification' : 'paid';
      payment = {
        id: `pay-${crypto.randomUUID().slice(0, 8)}`,
        userId: user.id,
        studentName: user.fullName,
        courseId: course.id,
        courseTitle: course.title,
        amount: finalAmount,
        couponCode: appliedCoupon,
        paymentMethod: method,
        transactionRef: transactionRef ? String(transactionRef).trim() : null,
        receiptNumber: `RCPT-${Date.now().toString().slice(-8)}`,
        status,
        createdAt: new Date().toISOString(),
      };
      db.payments.unshift(payment);
    }

    if (!payment || payment.status === 'paid') {
      const enrollment = {
        id: `enr-${crypto.randomUUID().slice(0, 8)}`,
        userId: user.id,
        courseId: course.id,
        paymentId: payment ? payment.id : null,
        enrolledAt: new Date().toISOString(),
      };
      db.enrollments.push(enrollment);
      saveDB(db);
      return res.status(201).json({ enrolled: true, status: 'paid', enrollment, payment });
    }

    saveDB(db);
    return res.status(201).json({
      enrolled: false,
      status: 'pending_verification',
      payment,
      message: 'UPI UTR submitted! Admin will verify your direct payment and unlock your batch.',
    });
  });

  app.post('/api/admin/payments/:id/verify', (req, res) => {
    const actor = requireRole(req, res, ['super_admin', 'admin']);
    if (!actor) return;
    const payment = db.payments.find((p) => p.id === req.params.id);
    if (!payment) return res.status(404).json({ error: 'Payment record not found' });
    const { decision } = req.body || {};
    if (decision === 'reject') {
      payment.status = 'rejected';
      saveDB(db);
      return res.json(payment);
    }
    payment.status = 'paid';
    if (!db.enrollments.some((e) => e.userId === payment.userId && e.courseId === payment.courseId)) {
      db.enrollments.push({
        id: `enr-${crypto.randomUUID().slice(0, 8)}`,
        userId: payment.userId,
        courseId: payment.courseId,
        paymentId: payment.id,
        enrolledAt: new Date().toISOString(),
      });
    }
    db.activityLogs.unshift({
      id: `log-${crypto.randomUUID().slice(0, 8)}`,
      actorName: actor.fullName,
      action: 'VERIFY_UPI_PAYMENT',
      details: `Verified ${payment.receiptNumber} (UTR: ${payment.transactionRef || 'N/A'}) for ${payment.courseTitle}`,
      createdAt: new Date().toISOString(),
    });
    saveDB(db);
    res.json(payment);
  });

  app.get('/api/payments/my', (req, res) => {
    const user = requireAuth(req, res);
    if (!user) return;
    res.json(db.payments.filter((p) => p.userId === user.id));
  });

  // --- TESTS & NEGATIVE MARKING EXAM ENGINE ---
  app.get('/api/tests', (req, res) => {
    const user = getAuthUser(req);
    const isStaff = user && ['super_admin', 'admin', 'teacher'].includes(user.role);
    const visible = db.tests
      .filter((t) => t.isPublished || isStaff)
      .map((t) => ({
        ...t,
        questionCount: db.questions.filter((q) => q.testId === t.id).length,
      }));
    res.json(visible);
  });

  app.get('/api/tests/:id/start', (req, res) => {
    const user = requireAuth(req, res);
    if (!user) return;
    const test = db.tests.find((t) => t.id === req.params.id);
    if (!test) return res.status(404).json({ error: 'Test not found' });
    const questions = db.questions
      .filter((q) => q.testId === test.id)
      .sort((a, b) => a.sortOrder - b.sortOrder)
      .map(({ correctOption: _c, explanation: _e, ...pub }) => pub);
    res.json({ test, questions });
  });

  app.post('/api/tests/:id/submit', (req, res) => {
    const user = requireAuth(req, res);
    if (!user) return;
    const test = db.tests.find((t) => t.id === req.params.id);
    if (!test) return res.status(404).json({ error: 'Test not found' });
    const answers: Record<string, string> = req.body?.answers || {};
    const questions = db.questions.filter((q) => q.testId === test.id).sort((a, b) => a.sortOrder - b.sortOrder);

    let correctCount = 0;
    let incorrectCount = 0;
    let unattemptedCount = 0;

    const review = questions.map((q) => {
      const selected = answers[q.id] || null;
      const isCorrect = selected === q.correctOption;
      if (!selected) unattemptedCount++;
      else if (isCorrect) correctCount++;
      else incorrectCount++;
      return {
        ...q,
        selectedOption: selected,
        isCorrect,
      };
    });

    const rawScore = correctCount * test.marksPerQuestion - incorrectCount * test.negativeMarks;
    const score = Math.round(rawScore * 100) / 100;
    const totalMarks = Math.round(questions.length * test.marksPerQuestion * 100) / 100;

    const attempt = {
      id: `att-${crypto.randomUUID().slice(0, 8)}`,
      testId: test.id,
      testTitle: test.title,
      userId: user.id,
      answers,
      score,
      totalMarks,
      correctCount,
      incorrectCount,
      unattemptedCount,
      submittedAt: new Date().toISOString(),
    };
    db.testAttempts.unshift(attempt);
    saveDB(db);
    res.status(201).json({ attempt, review });
  });

  app.get('/api/attempts/my', (req, res) => {
    const user = requireAuth(req, res);
    if (!user) return;
    res.json(db.testAttempts.filter((a) => a.userId === user.id));
  });

  app.post('/api/tests', (req, res) => {
    const actor = requireRole(req, res, ['super_admin', 'admin', 'teacher']);
    if (!actor) return;
    const { title, titleHi, category, subject, durationMinutes, marksPerQuestion, negativeMarks, isFree, questions } =
      req.body || {};
    if (!title || !Array.isArray(questions) || questions.length === 0) {
      return res.status(400).json({ error: 'Test title and at least 1 question are required' });
    }
    const mpq = Number(marksPerQuestion || 2);
    const testId = `t-${crypto.randomUUID().slice(0, 8)}`;
    const newTest = {
      id: testId,
      courseId: null,
      title: String(title).trim(),
      titleHi: String(titleHi || title).trim(),
      category: String(category || 'Daily Quiz'),
      subject: String(subject || 'General Knowledge'),
      durationMinutes: Number(durationMinutes || 15),
      totalMarks: questions.length * mpq,
      marksPerQuestion: mpq,
      negativeMarks: Number(negativeMarks ?? 0.5),
      isPublished: true,
      isFree: isFree !== false,
      createdAt: new Date().toISOString(),
    };
    db.tests.unshift(newTest);
    questions.forEach((q: any, idx: number) => {
      db.questions.push({
        id: `q-${crypto.randomUUID().slice(0, 8)}`,
        testId,
        questionText: String(q.questionText),
        questionTextHi: String(q.questionTextHi || q.questionText),
        optionA: String(q.optionA),
        optionB: String(q.optionB),
        optionC: String(q.optionC),
        optionD: String(q.optionD),
        correctOption: ['A', 'B', 'C', 'D'].includes(q.correctOption) ? q.correctOption : 'A',
        explanation: String(q.explanation || ''),
        sortOrder: idx + 1,
      });
    });
    db.activityLogs.unshift({
      id: `log-${crypto.randomUUID().slice(0, 8)}`,
      actorName: actor.fullName,
      action: 'CREATE_TEST',
      details: `${newTest.title} (${questions.length} Qs)`,
      createdAt: new Date().toISOString(),
    });
    saveDB(db);
    res.status(201).json({ ...newTest, questionCount: questions.length });
  });

  app.delete('/api/tests/:id', (req, res) => {
    const actor = requireRole(req, res, ['super_admin', 'admin']);
    if (!actor) return;
    const idx = db.tests.findIndex((t) => t.id === req.params.id);
    if (idx === -1) return res.status(404).json({ error: 'Test not found' });
    const [removed] = db.tests.splice(idx, 1);
    db.questions = db.questions.filter((q) => q.testId !== removed.id);
    saveDB(db);
    res.json({ deleted: true, id: removed.id });
  });

  // --- STUDY MATERIALS & BOOKMARKS ---
  app.get('/api/materials', (req, res) => {
    const user = getAuthUser(req);
    const items = db.studyMaterials.map((m) => ({
      ...m,
      isBookmarked: user ? db.bookmarks.some((b) => b.userId === user.id && b.materialId === m.id) : false,
    }));
    res.json(items);
  });

  app.post('/api/materials', (req, res) => {
    const actor = requireRole(req, res, ['super_admin', 'admin', 'teacher']);
    if (!actor) return;
    const { subject, chapter, title, titleHi, summary, content, isFree } = req.body || {};
    if (!title || !content) return res.status(400).json({ error: 'Title and study content are required' });
    const mat = {
      id: `mat-${crypto.randomUUID().slice(0, 8)}`,
      subject: String(subject || 'General Knowledge'),
      chapter: String(chapter || 'Core Notes'),
      title: String(title).trim(),
      titleHi: String(titleHi || title).trim(),
      summary: String(summary || '').trim(),
      content: String(content).trim(),
      isFree: isFree !== false,
      allowDownload: true,
      createdAt: new Date().toISOString(),
    };
    db.studyMaterials.unshift(mat);
    saveDB(db);
    res.status(201).json(mat);
  });

  app.post('/api/materials/:id/bookmark', (req, res) => {
    const user = requireAuth(req, res);
    if (!user) return;
    const idx = db.bookmarks.findIndex((b) => b.userId === user.id && b.materialId === req.params.id);
    let bookmarked = false;
    if (idx >= 0) {
      db.bookmarks.splice(idx, 1);
      bookmarked = false;
    } else {
      db.bookmarks.push({ userId: user.id, materialId: req.params.id });
      bookmarked = true;
    }
    saveDB(db);
    res.json({ materialId: req.params.id, bookmarked });
  });

  // --- CURRENT AFFAIRS ---
  app.get('/api/current-affairs', (_req, res) => {
    res.json(db.currentAffairs);
  });

  app.post('/api/current-affairs', (req, res) => {
    const actor = requireRole(req, res, ['super_admin', 'admin', 'teacher']);
    if (!actor) return;
    const { title, titleHi, category, frequency, content, contentHi } = req.body || {};
    if (!title || !content) return res.status(400).json({ error: 'Title and content are required' });
    const item = {
      id: `ca-${crypto.randomUUID().slice(0, 8)}`,
      title: String(title).trim(),
      titleHi: String(titleHi || title).trim(),
      category: String(category || 'Defence'),
      frequency: ['Daily', 'Weekly', 'Monthly'].includes(frequency) ? frequency : 'Daily',
      content: String(content).trim(),
      contentHi: String(contentHi || content).trim(),
      publishedDate: new Date().toISOString().slice(0, 10),
    };
    db.currentAffairs.unshift(item);
    saveDB(db);
    res.status(201).json(item);
  });

  // --- LEADERBOARD ---
  app.get('/api/leaderboard', (_req, res) => {
    const map = new Map<string, { userId: string; fullName: string; state: string; totalScore: number; testsTaken: number }>();
    for (const att of db.testAttempts) {
      const user = db.users.find((u) => u.id === att.userId && !u.isBlocked);
      if (!user) continue;
      const cur = map.get(user.id) || {
        userId: user.id,
        fullName: user.fullName,
        state: user.state,
        totalScore: 0,
        testsTaken: 0,
      };
      cur.totalScore = Math.round((cur.totalScore + Number(att.score)) * 100) / 100;
      cur.testsTaken += 1;
      map.set(user.id, cur);
    }
    const sorted = Array.from(map.values())
      .sort((a, b) => b.totalScore - a.totalScore)
      .map((entry, idx) => ({ ...entry, rank: idx + 1 }));
    res.json(sorted);
  });

  // --- CERTIFICATES ---
  app.get('/api/certificates/my', (req, res) => {
    const user = requireAuth(req, res);
    if (!user) return;
    res.json(db.certificates.filter((c) => c.userId === user.id));
  });

  app.post('/api/certificates/claim', (req, res) => {
    const user = requireAuth(req, res);
    if (!user) return;
    const { courseId } = req.body || {};
    const course = db.courses.find((c) => c.id === courseId);
    if (!course) return res.status(404).json({ error: 'Course not found' });

    const existing = db.certificates.find((c) => c.userId === user.id && c.courseId === course.id);
    if (existing) return res.json(existing);

    const courseLessons = db.lessons.filter((l) => l.courseId === course.id);
    const completed = courseLessons.filter((l) =>
      db.lessonProgress.some((p) => p.userId === user.id && p.lessonId === l.id && p.completed)
    );
    if (courseLessons.length > 0 && completed.length < courseLessons.length) {
      return res.status(400).json({
        error: `Complete all ${courseLessons.length} lessons in this course (${completed.length}/${courseLessons.length} done) to earn your certificate.`,
      });
    }

    const cert = {
      id: `cert-${crypto.randomUUID().slice(0, 8)}`,
      certificateCode: `APK-CERT-${new Date().getFullYear()}-${crypto.randomBytes(2).toString('hex').toUpperCase()}`,
      userId: user.id,
      studentName: user.fullName,
      courseId: course.id,
      courseTitle: course.title,
      issuedAt: new Date().toISOString(),
    };
    db.certificates.unshift(cert);
    saveDB(db);
    res.status(201).json(cert);
  });

  // --- DOUBTS & NOTIFICATIONS ---
  app.get('/api/doubts', (req, res) => {
    const user = requireAuth(req, res);
    if (!user) return;
    const isStaff = ['super_admin', 'admin', 'teacher'].includes(user.role);
    const list = isStaff ? db.doubts : db.doubts.filter((d) => d.userId === user.id);
    res.json(list);
  });

  app.post('/api/doubts', (req, res) => {
    const user = requireAuth(req, res);
    if (!user) return;
    const { courseId, question } = req.body || {};
    if (!question) return res.status(400).json({ error: 'Question text is required' });
    const course = db.courses.find((c) => c.id === courseId);
    const doubt = {
      id: `dbt-${crypto.randomUUID().slice(0, 8)}`,
      userId: user.id,
      studentName: user.fullName,
      courseId: course?.id || 'general',
      courseTitle: course?.title || 'General Preparation',
      question: String(question).trim(),
      teacherReply: null,
      repliedByName: null,
      createdAt: new Date().toISOString(),
    };
    db.doubts.unshift(doubt);
    saveDB(db);
    res.status(201).json(doubt);
  });

  app.post('/api/doubts/:id/reply', (req, res) => {
    const actor = requireRole(req, res, ['super_admin', 'admin', 'teacher']);
    if (!actor) return;
    const doubt = db.doubts.find((d) => d.id === req.params.id);
    if (!doubt) return res.status(404).json({ error: 'Doubt not found' });
    const { reply } = req.body || {};
    if (!reply) return res.status(400).json({ error: 'Reply text is required' });
    doubt.teacherReply = String(reply).trim();
    doubt.repliedByName = actor.fullName;
    saveDB(db);
    res.json(doubt);
  });

  app.get('/api/notifications', (_req, res) => {
    res.json(db.notifications);
  });

  app.post('/api/notifications', (req, res) => {
    const actor = requireRole(req, res, ['super_admin', 'admin']);
    if (!actor) return;
    const { title, body, category } = req.body || {};
    if (!title || !body) return res.status(400).json({ error: 'Title and message are required' });
    const notif = {
      id: `notif-${crypto.randomUUID().slice(0, 8)}`,
      title: String(title).trim(),
      body: String(body).trim(),
      category: String(category || 'Announcement'),
      createdAt: new Date().toISOString(),
    };
    db.notifications.unshift(notif);
    saveDB(db);
    res.status(201).json(notif);
  });

  // --- ADMIN ANALYTICS & STAFF MANAGEMENT ---
  app.get('/api/admin/overview', (req, res) => {
    const actor = requireRole(req, res, ['super_admin', 'admin', 'teacher']);
    if (!actor) return;
    const totalStudents = db.users.filter((u) => u.role === 'student').length;
    const totalRevenue = db.payments
      .filter((p) => p.status === 'paid')
      .reduce((acc, p) => acc + Number(p.amount || 0), 0);
    const totalCourses = db.courses.length;
    const totalTests = db.tests.length;
    const totalAttempts = db.testAttempts.length;
    const openDoubts = db.doubts.filter((d) => !d.teacherReply).length;
    res.json({
      totalStudents,
      totalRevenue,
      totalCourses,
      totalTests,
      totalAttempts,
      openDoubts,
      recentPayments: db.payments.slice(0, 15),
      activityLogs: actor.role === 'super_admin' ? db.activityLogs.slice(0, 20) : [],
    });
  });

  app.get('/api/admin/users', (req, res) => {
    const actor = requireRole(req, res, ['super_admin', 'admin']);
    if (!actor) return;
    res.json(db.users.map(sanitizeUser));
  });

  app.post('/api/admin/staff', (req, res) => {
    const actor = requireRole(req, res, ['super_admin']);
    if (!actor) return;
    const { fullName, email, mobile, role, password } = req.body || {};
    if (!fullName || !email || !['admin', 'teacher'].includes(role)) {
      return res.status(400).json({ error: 'Valid name, email, and role (admin or teacher) are required' });
    }
    if (db.users.some((u) => u.email.toLowerCase() === String(email).trim().toLowerCase())) {
      return res.status(409).json({ error: 'Email already registered' });
    }
    const created: StoredUser = {
      id: `u-${crypto.randomUUID().slice(0, 8)}`,
      studentCode: `APK-${role === 'admin' ? 'ADM' : 'TCH'}${crypto.randomBytes(2).toString('hex').toUpperCase()}`,
      fullName: String(fullName).trim(),
      email: String(email).trim().toLowerCase(),
      mobile: String(mobile || '').trim(),
      state: 'HQ',
      district: 'Central',
      role,
      passwordHash: hashPassword(String(password || 'Armyprep@02')),
      isBlocked: false,
      preferredLanguage: 'en',
      createdAt: new Date().toISOString(),
    };
    db.users.push(created);
    db.activityLogs.unshift({
      id: `log-${crypto.randomUUID().slice(0, 8)}`,
      actorName: actor.fullName,
      action: 'CREATE_STAFF',
      details: `Created ${role} account for ${created.email}`,
      createdAt: new Date().toISOString(),
    });
    saveDB(db);
    res.status(201).json(sanitizeUser(created));
  });

  app.patch('/api/admin/users/:id/block', (req, res) => {
    const actor = requireRole(req, res, ['super_admin', 'admin']);
    if (!actor) return;
    const target = db.users.find((u) => u.id === req.params.id);
    if (!target) return res.status(404).json({ error: 'User not found' });
    if (target.role === 'super_admin') return res.status(403).json({ error: 'Cannot block Super Admin' });
    target.isBlocked = !target.isBlocked;
    db.activityLogs.unshift({
      id: `log-${crypto.randomUUID().slice(0, 8)}`,
      actorName: actor.fullName,
      action: target.isBlocked ? 'BLOCK_USER' : 'UNBLOCK_USER',
      details: `${target.fullName} (${target.email})`,
      createdAt: new Date().toISOString(),
    });
    saveDB(db);
    res.json(sanitizeUser(target));
  });

  // Vite dev middleware or production static build
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`ARMY PREP WITH KULDEEP server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
