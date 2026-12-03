import React, { useEffect, useRef, useState } from 'react';
import { CheckCircle2, Clock, Flag, RotateCcw, XCircle } from 'lucide-react';
import { apiRequest } from '../api';
import { Language, QuestionPublic, QuestionReview, Test, TestAttempt, UserProfile } from '../types';
import { strings, t } from '../i18n';

interface TestEngineViewProps {
  lang: Language;
  user: UserProfile | null;
  tests: Test[];
  onRequireAuth: () => void;
  onRefreshLeaderboard: () => void;
}

export const TestEngineView: React.FC<TestEngineViewProps> = ({
  lang,
  user,
  tests,
  onRequireAuth,
  onRefreshLeaderboard,
}) => {
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [attempts, setAttempts] = useState<TestAttempt[]>([]);

  // Active exam state
  const [activeTest, setActiveTest] = useState<Test | null>(null);
  const [questions, setQuestions] = useState<QuestionPublic[]>([]);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [markedReview, setMarkedReview] = useState<Record<string, boolean>>({});
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [submitting, setSubmitting] = useState(false);

  // Result state
  const [result, setResult] = useState<{ attempt: TestAttempt; review: QuestionReview[] } | null>(null);

  const submittedRef = useRef(false);
  const answersRef = useRef<Record<string, string>>({});
  answersRef.current = answers;

  useEffect(() => {
    if (!user) {
      setAttempts([]);
      return;
    }
    apiRequest<TestAttempt[]>('/api/attempts/my')
      .then(setAttempts)
      .catch(() => setAttempts([]));
  }, [user]);

  useEffect(() => {
    if (!activeTest || result) return;
    const timer = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          if (!submittedRef.current) {
            handleSubmit(activeTest.id, answersRef.current);
          }
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [activeTest, result]);

  const startTest = async (testId: string) => {
    if (!user) {
      onRequireAuth();
      return;
    }
    const res = await apiRequest<{ test: Test; questions: QuestionPublic[] }>(`/api/tests/${testId}/start`);
    submittedRef.current = false;
    setActiveTest(res.test);
    setQuestions(res.questions);
    setCurrentIdx(0);
    setAnswers({});
    setMarkedReview({});
    setResult(null);
    setSecondsLeft(res.test.durationMinutes * 60);
  };

  const handleSubmit = async (testId: string, finalAnswers: Record<string, string>) => {
    if (submittedRef.current) return;
    submittedRef.current = true;
    setSubmitting(true);
    try {
      const res = await apiRequest<{ attempt: TestAttempt; review: QuestionReview[] }>(`/api/tests/${testId}/submit`, {
        method: 'POST',
        body: JSON.stringify({ answers: finalAnswers }),
      });
      setResult(res);
      setAttempts((prev) => [res.attempt, ...prev]);
      onRefreshLeaderboard();
    } finally {
      setSubmitting(false);
    }
  };

  // Result & Solution Review Screen
  if (result && activeTest) {
    const { attempt, review } = result;
    const accuracy =
      attempt.correctCount + attempt.incorrectCount > 0
        ? Math.round((attempt.correctCount / (attempt.correctCount + attempt.incorrectCount)) * 100)
        : 0;

    return (
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-[#141B29]">
          <div>
            <div className="text-xs text-slate-500 dark:text-slate-400">
              {activeTest.category} · {activeTest.subject}
            </div>
            <h2 className="mt-1 text-2xl font-bold text-slate-900 dark:text-white">
              {lang === 'hi' ? activeTest.titleHi : activeTest.title}
            </h2>
          </div>
          <button
            onClick={() => {
              setActiveTest(null);
              setResult(null);
            }}
            className="rounded-lg bg-[#0A1D37] px-4 py-2 text-sm font-semibold text-white dark:bg-[#FF9933] dark:text-[#0A1D37]"
          >
            {lang === 'hi' ? 'टेस्ट सूची पर वापस जाएं' : 'Back to Test Series'}
          </button>
        </div>

        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#141B29]">
            <div className="text-xs text-slate-500 dark:text-slate-400">Net Score</div>
            <div className="mt-1 font-mono text-2xl font-bold tabular-nums text-[#4B5320] dark:text-[#FF9933]">
              {attempt.score} / {attempt.totalMarks}
            </div>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#141B29]">
            <div className="text-xs text-slate-500 dark:text-slate-400">Correct</div>
            <div className="mt-1 font-mono text-2xl font-bold tabular-nums text-emerald-600 dark:text-emerald-400">
              {attempt.correctCount}
            </div>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#141B29]">
            <div className="text-xs text-slate-500 dark:text-slate-400">Incorrect (-{activeTest.negativeMarks})</div>
            <div className="mt-1 font-mono text-2xl font-bold tabular-nums text-red-600 dark:text-red-400">
              {attempt.incorrectCount}
            </div>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#141B29]">
            <div className="text-xs text-slate-500 dark:text-slate-400">Accuracy · Skipped</div>
            <div className="mt-1 font-mono text-2xl font-bold tabular-nums text-slate-900 dark:text-white">
              {accuracy}% · {attempt.unattemptedCount}
            </div>
          </div>
        </div>

        <div className="space-y-4">
          <h3 className="text-lg font-semibold text-slate-900 dark:text-white">
            {lang === 'hi' ? 'प्रश्न-वार समाधान समीक्षा' : 'Question-by-Question Solution Review'}
          </h3>
          {review.map((q, idx) => (
            <div
              key={q.id}
              className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#141B29]"
            >
              <div className="flex items-start justify-between gap-4">
                <div className="text-sm font-semibold text-slate-900 dark:text-white">
                  Q{idx + 1}. {lang === 'hi' ? q.questionTextHi : q.questionText}
                </div>
                <span
                  className={`inline-flex items-center gap-1 text-xs font-semibold shrink-0 ${
                    !q.selectedOption
                      ? 'text-slate-500'
                      : q.isCorrect
                      ? 'text-emerald-600 dark:text-emerald-400'
                      : 'text-red-600 dark:text-red-400'
                  }`}
                >
                  {!q.selectedOption ? (
                    'Skipped'
                  ) : q.isCorrect ? (
                    <>
                      <CheckCircle2 className="h-4 w-4" /> Correct
                    </>
                  ) : (
                    <>
                      <XCircle className="h-4 w-4" /> Wrong
                    </>
                  )}
                </span>
              </div>

              <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
                {(['A', 'B', 'C', 'D'] as const).map((opt) => {
                  const text = q[`option${opt}`];
                  const isCorrectOpt = q.correctOption === opt;
                  const isChosenWrong = q.selectedOption === opt && !q.isCorrect;
                  return (
                    <div
                      key={opt}
                      className={`rounded-lg border px-3 py-2 text-xs ${
                        isCorrectOpt
                          ? 'border-emerald-400 bg-emerald-50 text-emerald-900 dark:border-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-200'
                          : isChosenWrong
                          ? 'border-red-300 bg-red-50 text-red-900 dark:border-red-800 dark:bg-red-950/40 dark:text-red-200'
                          : 'border-slate-200 text-slate-700 dark:border-slate-800 dark:text-slate-300'
                      }`}
                    >
                      <span className="font-mono font-semibold">{opt}.</span> {text}
                    </div>
                  );
                })}
              </div>

              {q.explanation && (
                <div className="mt-3 rounded-lg bg-[#F6F7F4] px-3 py-2 text-xs text-slate-700 dark:bg-[#0B111C] dark:text-slate-300">
                  <span className="font-semibold">Explanation:</span> {q.explanation}
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    );
  }

  // Active CBT Test Runner
  if (activeTest && questions.length > 0) {
    const q = questions[currentIdx];
    const mins = String(Math.floor(secondsLeft / 60)).padStart(2, '0');
    const secs = String(secondsLeft % 60).padStart(2, '0');
    const answeredCount = Object.keys(answers).length;

    return (
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-200 bg-white px-6 py-4 dark:border-slate-800 dark:bg-[#141B29]">
          <div>
            <div className="text-xs text-slate-500 dark:text-slate-400">
              +{activeTest.marksPerQuestion} / -{activeTest.negativeMarks} {t(strings.tests.negativeWarning, lang)}
            </div>
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">
              {lang === 'hi' ? activeTest.titleHi : activeTest.title}
            </h2>
          </div>
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2 rounded-lg border border-slate-200 bg-[#F6F7F4] px-3 py-1.5 dark:border-slate-700 dark:bg-[#0B111C]">
              <Clock className="h-4 w-4 text-[#4B5320] dark:text-[#FF9933]" />
              <span className="font-mono text-base font-bold tabular-nums text-slate-900 dark:text-white">
                {mins}:{secs}
              </span>
            </div>
            <button
              disabled={submitting}
              onClick={() => handleSubmit(activeTest.id, answers)}
              className="rounded-lg bg-emerald-700 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-800 disabled:opacity-50 whitespace-nowrap shrink-0"
            >
              {submitting ? 'Submitting...' : t(strings.tests.submitExam, lang)}
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Question Stage */}
          <div className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-6 lg:col-span-8 dark:border-slate-800 dark:bg-[#141B29]">
            <div>
              <div className="flex items-center justify-between border-b border-slate-100 pb-3 text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
                <span className="font-mono font-semibold tabular-nums">
                  Question {currentIdx + 1} of {questions.length}
                </span>
                <span>
                  {answeredCount}/{questions.length} Answered
                </span>
              </div>

              <h3 className="mt-4 text-lg font-semibold leading-relaxed text-slate-900 dark:text-white">
                {lang === 'hi' ? q.questionTextHi : q.questionText}
              </h3>

              <div className="mt-5 space-y-2.5">
                {(['A', 'B', 'C', 'D'] as const).map((opt) => {
                  const chosen = answers[q.id] === opt;
                  return (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => setAnswers((prev) => ({ ...prev, [q.id]: opt }))}
                      className={`flex w-full items-center gap-3 rounded-lg border px-4 py-3 text-left text-sm transition-colors ${
                        chosen
                          ? 'border-[#4B5320] bg-[#4B5320]/10 font-semibold text-slate-900 dark:border-[#FF9933] dark:bg-[#FF9933]/15 dark:text-white'
                          : 'border-slate-200 text-slate-700 hover:bg-slate-50 dark:border-slate-800 dark:text-slate-300 dark:hover:bg-slate-800/50'
                      }`}
                    >
                      <span
                        className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-md font-mono text-xs font-bold ${
                          chosen
                            ? 'bg-[#4B5320] text-white dark:bg-[#FF9933] dark:text-[#0A1D37]'
                            : 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300'
                        }`}
                      >
                        {opt}
                      </span>
                      <span>{q[`option${opt}`]}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="mt-8 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4 dark:border-slate-800">
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() =>
                    setMarkedReview((prev) => ({ ...prev, [q.id]: !prev[q.id] }))
                  }
                  className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-medium transition-colors ${
                    markedReview[q.id]
                      ? 'border-amber-400 bg-amber-50 text-amber-800 dark:border-amber-700 dark:bg-amber-950/40 dark:text-amber-200'
                      : 'border-slate-300 text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300'
                  }`}
                >
                  <Flag className="h-3.5 w-3.5" />
                  <span>{t(strings.tests.markReview, lang)}</span>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setAnswers((prev) => {
                      const next = { ...prev };
                      delete next[q.id];
                      return next;
                    })
                  }
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>{t(strings.tests.clearChoice, lang)}</span>
                </button>
              </div>

              <div className="flex gap-2">
                <button
                  type="button"
                  disabled={currentIdx === 0}
                  onClick={() => setCurrentIdx((i) => Math.max(0, i - 1))}
                  className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 disabled:opacity-40 dark:border-slate-700 dark:text-slate-200"
                >
                  {t(strings.tests.previous, lang)}
                </button>
                {currentIdx < questions.length - 1 ? (
                  <button
                    type="button"
                    onClick={() => setCurrentIdx((i) => Math.min(questions.length - 1, i + 1))}
                    className="rounded-lg bg-[#4B5320] px-4 py-2 text-sm font-semibold text-white dark:bg-[#FF9933] dark:text-[#0A1D37]"
                  >
                    {t(strings.tests.next, lang)}
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={() => handleSubmit(activeTest.id, answers)}
                    className="rounded-lg bg-emerald-700 px-4 py-2 text-sm font-semibold text-white"
                  >
                    {t(strings.tests.submitExam, lang)}
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Question Palette */}
          <div className="rounded-xl border border-slate-200 bg-white p-5 lg:col-span-4 dark:border-slate-800 dark:bg-[#141B29]">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white">Question Navigator</h3>
            <div className="mt-3 grid grid-cols-5 gap-2">
              {questions.map((item, idx) => {
                const isCurrent = idx === currentIdx;
                const isAnswered = Boolean(answers[item.id]);
                const isMarked = Boolean(markedReview[item.id]);
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setCurrentIdx(idx)}
                    className={`h-10 rounded-lg font-mono text-xs font-bold tabular-nums transition-colors ${
                      isCurrent
                        ? 'ring-2 ring-[#0A1D37] dark:ring-white '
                        : ''
                    }${
                      isMarked
                        ? 'bg-amber-100 text-amber-900 dark:bg-amber-900/50 dark:text-amber-200'
                        : isAnswered
                        ? 'bg-[#4B5320] text-white dark:bg-[#FF9933] dark:text-[#0A1D37]'
                        : 'border border-slate-200 bg-slate-50 text-slate-700 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300'
                    }`}
                  >
                    {idx + 1}
                  </button>
                );
              })}
            </div>
            <div className="mt-5 space-y-1.5 border-t border-slate-100 pt-4 text-xs text-slate-600 dark:border-slate-800 dark:text-slate-400">
              <div>Olive / Saffron = Answered</div>
              <div>Amber = Marked for Review</div>
              <div>Outline = Not Answered</div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Test Series Catalog
  const categories = ['all', ...Array.from(new Set(tests.map((item) => item.category)))];
  const visibleTests = categoryFilter === 'all' ? tests : tests.filter((item) => item.category === categoryFilter);

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-900 dark:text-white">
            {t(strings.nav.tests, lang)}
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            {lang === 'hi'
              ? 'कंप्यूटर आधारित परीक्षा (CBT) पैटर्न, लाइव टाइमर व ऋणात्मक अंकन के साथ अभ्यास करें।'
              : 'Practice with real CBT countdown timers, negative marking scoring, and instant solution reviews.'}
          </p>
        </div>

        <div className="flex flex-wrap gap-1 rounded-lg bg-slate-200/70 p-1 dark:bg-slate-800">
          {categories.map((cat) => (
            <button
              key={cat}
              onClick={() => setCategoryFilter(cat)}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                categoryFilter === cat
                  ? 'bg-white text-slate-900 shadow-xs dark:bg-[#141B29] dark:text-white'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
              }`}
            >
              {cat === 'all' ? (lang === 'hi' ? 'सभी टेस्ट' : 'All Tests') : cat}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
        {visibleTests.map((test) => (
          <div
            key={test.id}
            className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#141B29]"
          >
            <div>
              <div className="text-xs text-slate-500 dark:text-slate-400">
                {test.category} · {test.subject}
              </div>
              <h3 className="mt-1.5 text-lg font-semibold text-slate-900 dark:text-white">
                {lang === 'hi' ? test.titleHi : test.title}
              </h3>
              <div className="mt-3 grid grid-cols-3 gap-2 border-y border-slate-100 py-3 text-xs dark:border-slate-800">
                <div>
                  <div className="text-slate-500 dark:text-slate-400">Questions</div>
                  <div className="font-mono font-semibold tabular-nums text-slate-900 dark:text-white">
                    {test.questionCount ?? 0}
                  </div>
                </div>
                <div>
                  <div className="text-slate-500 dark:text-slate-400">Duration</div>
                  <div className="font-mono font-semibold tabular-nums text-slate-900 dark:text-white">
                    {test.durationMinutes} min
                  </div>
                </div>
                <div>
                  <div className="text-slate-500 dark:text-slate-400">Marking</div>
                  <div className="font-mono font-semibold tabular-nums text-slate-900 dark:text-white">
                    +{test.marksPerQuestion} / -{test.negativeMarks}
                  </div>
                </div>
              </div>
            </div>

            <button
              onClick={() => startTest(test.id)}
              className="mt-4 w-full rounded-lg bg-[#4B5320] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#3A4118] dark:bg-[#FF9933] dark:text-[#0A1D37]"
            >
              {t(strings.tests.startTest, lang)}
            </button>
          </div>
        ))}
      </div>

      {user && attempts.length > 0 && (
        <div className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-[#141B29]">
          <h3 className="text-lg font-semibold text-slate-900 dark:text-white">
            {t(strings.tests.recentAttempts, lang)}
          </h3>
          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
                  <th className="py-2 pr-4 font-medium">Test Name</th>
                  <th className="py-2 pr-4 font-medium text-right">Score</th>
                  <th className="py-2 pr-4 font-medium text-right">Correct</th>
                  <th className="py-2 pr-4 font-medium text-right">Wrong</th>
                  <th className="py-2 font-medium text-right">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {attempts.map((a) => (
                  <tr key={a.id}>
                    <td className="py-2.5 pr-4 font-medium text-slate-900 dark:text-slate-100">{a.testTitle}</td>
                    <td className="py-2.5 pr-4 text-right font-mono font-semibold tabular-nums text-[#4B5320] dark:text-[#FF9933]">
                      {a.score} / {a.totalMarks}
                    </td>
                    <td className="py-2.5 pr-4 text-right font-mono tabular-nums text-emerald-600 dark:text-emerald-400">
                      {a.correctCount}
                    </td>
                    <td className="py-2.5 pr-4 text-right font-mono tabular-nums text-red-600 dark:text-red-400">
                      {a.incorrectCount}
                    </td>
                    <td className="py-2.5 text-right font-mono text-xs tabular-nums text-slate-500">
                      {a.submittedAt.slice(0, 10)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};
