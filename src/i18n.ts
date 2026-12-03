import { Language } from './types';

export const strings = {
  nav: {
    home: { en: 'Home', hi: 'होम' },
    courses: { en: 'Courses', hi: 'कोर्स' },
    tests: { en: 'Test Series', hi: 'टेस्ट सीरीज' },
    study: { en: 'Study Notes', hi: 'स्टडी नोट्स' },
    profile: { en: 'Profile', hi: 'प्रोफ़ाइल' },
    admin: { en: 'Admin Panel', hi: 'एडमिन पैनल' },
  },
  auth: {
    signIn: { en: 'Sign In', hi: 'लॉगिन करें' },
    register: { en: 'Create Cadet Account', hi: 'नया खाता बनाएं' },
    signOut: { en: 'Sign Out', hi: 'लॉगआउट' },
    email: { en: 'Email Address', hi: 'ईमेल पता' },
    password: { en: 'Password', hi: 'पासवर्ड' },
    fullName: { en: 'Full Name', hi: 'पूरा नाम' },
    mobile: { en: 'Mobile Number', hi: 'मोबाइल नंबर' },
    state: { en: 'State', hi: 'राज्य' },
    district: { en: 'District', hi: 'जिला' },
    quickAccess: { en: 'Instant Role Preview Access', hi: 'रोल प्रीव्यू त्वरित लॉगिन' },
  },
  home: {
    greeting: { en: 'Jai Hind, Cadet', hi: 'जय हिंद, कैडेट' },
    countdownLabel: { en: 'Target Exam Countdown', hi: 'लक्ष्य परीक्षा उलटी गिनती' },
    daysLeft: { en: 'Days Remaining', hi: 'दिन शेष' },
    exploreCourses: { en: 'Explore Batches', hi: 'बैच देखें' },
    startMockTest: { en: 'Start Free Quiz', hi: 'निःशुल्क क्विज़ शुरू करें' },
    featuredBatches: { en: 'Structured Exam Batches', hi: 'प्रमुख परीक्षा बैच' },
    topRankers: { en: 'All-India Cadet Leaderboard', hi: 'ऑल-इंडिया रैंक लीडरबोर्ड' },
    latestDefence: { en: 'Latest Defence & Exam Updates', hi: 'रक्षा एवं परीक्षा अपडेट' },
  },
  courses: {
    allCategories: { en: 'All Tracks', hi: 'सभी वर्ग' },
    enrollFree: { en: 'Enroll Free', hi: 'निःशुल्क जुड़ें' },
    buyBatch: { en: 'Enroll Now', hi: 'अभी जुड़ें' },
    enrolled: { en: 'Enrolled', hi: 'नामांकित' },
    openClassroom: { en: 'Open Classroom', hi: 'क्लासरूम खोलें' },
    applyCoupon: { en: 'Apply Coupon', hi: 'कूपन लागू करें' },
    lessonsCompleted: { en: 'Lessons Completed', hi: 'पूर्ण पाठ' },
    claimCertificate: { en: 'Generate Completion Certificate', hi: 'प्रमाणपत्र प्राप्त करें' },
  },
  tests: {
    startTest: { en: 'Start Exam', hi: 'परीक्षा शुरू करें' },
    timeLeft: { en: 'Time Left', hi: 'शेष समय' },
    markReview: { en: 'Mark for Review', hi: 'समीक्षा के लिए चिह्नित' },
    clearChoice: { en: 'Clear Choice', hi: 'उत्तर हटाएं' },
    previous: { en: 'Previous', hi: 'पिछला' },
    next: { en: 'Next', hi: 'अगला' },
    submitExam: { en: 'Submit Exam', hi: 'परीक्षा सबमिट करें' },
    negativeWarning: { en: 'Negative Marking', hi: 'ऋणात्मक अंकन' },
    recentAttempts: { en: 'Your Recent Attempts', hi: 'आपके हालिया परिणाम' },
  },
  study: {
    materialsTab: { en: 'PDF & Study Notes', hi: 'पीडीएफ व नोट्स' },
    affairsTab: { en: 'Current Affairs', hi: 'करंट अफेयर्स' },
    bookmarksOnly: { en: 'Bookmarked Only', hi: 'केवल बुकमार्क' },
    downloadSheet: { en: 'Download Study Sheet', hi: 'स्टडी शीट डाउनलोड करें' },
  },
  profile: {
    certificates: { en: 'Earned Certificates', hi: 'प्राप्त प्रमाणपत्र' },
    receipts: { en: 'Enrollment Receipts', hi: 'नामांकन रसीदें' },
    doubts: { en: 'Ask a Teacher / Doubts', hi: 'शिक्षक से संदेह पूछें' },
    aboutDisclaimer: { en: 'About Platform & Disclaimer', hi: 'प्लेटफ़ॉर्म परिचय एवं अस्वीकरण' },
  },
};

export function t(entry: { en: string; hi: string }, lang: Language): string {
  return entry[lang];
}
