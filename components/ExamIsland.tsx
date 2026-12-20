import React, { useState, useEffect, useMemo, useRef } from 'react';
import { JournalEntry } from '../types';
import { safeSetItem } from '../services/storageService';
import {
  EXAM_TOPICS,
  EXAM_QUESTION_BANK,
  ExamQuestion,
  ExamTopicId,
  ExamVisual,
  buildExamQuestions,
  getGradeInfo,
} from './ExamData';

interface ExamIslandProps {
  onBack: () => void;
  addPoints: (amount: number, reason: string) => void;
  onSave?: (entry: Omit<JournalEntry, 'id' | 'date'>) => void;
  onUnlockBadge?: (badgeId: string) => void;
  onMasteryUpdate?: (percent: number) => void;
  studentName?: string;
}

type ExamPhase = 'setup' | 'running' | 'result';
type ExamPreset = 'full' | 'quick' | 'custom';
type FeedbackMode = 'exam' | 'practice';

interface ExamHistoryItem {
  id: string;
  date: string;
  studentName: string;
  presetLabel: string;
  score: number;
  correct: number;
  total: number;
  durationSec: number;
  weakTopics: string[];
}

const HISTORY_KEY = 'ei_exam_history_v1';
const BEST_SCORE_KEY = 'ei_exam_best_score_v1';

const loadHistory = (): ExamHistoryItem[] => {
  try {
    const raw = localStorage.getItem(HISTORY_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
};

const formatClock = (sec: number): string => {
  const safe = Math.max(0, sec);
  const m = Math.floor(safe / 60);
  const s = safe % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
};

const ExamAnalogClock: React.FC<{ hour: number; minute: number }> = ({ hour, minute }) => {
  const minuteAngle = minute * 6;
  const hourAngle = ((hour % 12) + minute / 60) * 30;
  const numbers = [12, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11];

  return (
    <svg
      viewBox="0 0 220 220"
      className="w-44 h-44 sm:w-52 sm:h-52 mx-auto"
      role="img"
      aria-label="Jam analog untuk soal ujian"
    >
      <circle cx="110" cy="110" r="98" fill="#ffffff" stroke="#1e293b" strokeWidth="6" />
      <circle cx="110" cy="110" r="88" fill="#f8fafc" stroke="#e2e8f0" strokeWidth="2" />
      {Array.from({ length: 12 }).map((_, i) => {
        const a = (i * 30 * Math.PI) / 180;
        const x1 = 110 + 80 * Math.sin(a);
        const y1 = 110 - 80 * Math.cos(a);
        const x2 = 110 + 88 * Math.sin(a);
        const y2 = 110 - 88 * Math.cos(a);
        return (
          <line
            key={i}
            x1={x1}
            y1={y1}
            x2={x2}
            y2={y2}
            stroke={i % 3 === 0 ? '#0f172a' : '#94a3b8'}
            strokeWidth={i % 3 === 0 ? 3.5 : 2}
            strokeLinecap="round"
          />
        );
      })}
      {numbers.map((num, idx) => {
        const a = (idx * 30 * Math.PI) / 180;
        const x = 110 + 66 * Math.sin(a);
        const y = 110 - 66 * Math.cos(a);
        return (
          <text
            key={num}
            x={x}
            y={y + 5}
            textAnchor="middle"
            fontSize="15"
            fontWeight="700"
            fill="#0f172a"
          >
            {num}
          </text>
        );
      })}
      {/* Hour hand */}
      <g transform={`rotate(${hourAngle} 110 110)`}>
        <line
          x1="110"
          y1="116"
          x2="110"
          y2="62"
          stroke="#1e293b"
          strokeWidth="6.5"
          strokeLinecap="round"
        />
      </g>
      {/* Minute hand */}
      <g transform={`rotate(${minuteAngle} 110 110)`}>
        <line
          x1="110"
          y1="120"
          x2="110"
          y2="42"
          stroke="#0284c7"
          strokeWidth="4"
          strokeLinecap="round"
        />
      </g>
      <circle cx="110" cy="110" r="6" fill="#0f172a" />
      <circle cx="110" cy="110" r="2.5" fill="#ffffff" />
    </svg>
  );
};

const ExamPrepScene: React.FC<{
  prep: 'in' | 'on' | 'under' | 'next_to' | 'behind' | 'between';
}> = ({ prep }) => {
  if (prep === 'under') {
    return (
      <svg
        viewBox="0 0 280 180"
        className="w-full max-w-xs mx-auto rounded-2xl bg-sky-50 border border-slate-200"
        role="img"
        aria-label="Kucing berada di bawah meja"
      >
        <rect x="0" y="142" width="280" height="38" fill="#e2e8f0" />
        {/* Table */}
        <rect x="60" y="72" width="160" height="14" rx="5" fill="#b45309" />
        <rect x="74" y="86" width="12" height="62" rx="3" fill="#92400e" />
        <rect x="194" y="86" width="12" height="62" rx="3" fill="#92400e" />
        {/* Cat under the table */}
        <text x="140" y="138" textAnchor="middle" fontSize="54">
          🐱
        </text>
      </svg>
    );
  }

  if (prep === 'in') {
    return (
      <svg
        viewBox="0 0 280 180"
        className="w-full max-w-xs mx-auto rounded-2xl bg-sky-50 border border-slate-200"
        role="img"
        aria-label="Kucing berada di dalam kotak"
      >
        <rect x="0" y="142" width="280" height="38" fill="#e2e8f0" />
        {/* Box back */}
        <rect x="85" y="76" width="110" height="72" rx="6" fill="#d97706" />
        <polygon points="85,76 70,58 175,58 195,76" fill="#f59e0b" opacity="0.7" />
        {/* Cat inside box */}
        <text x="140" y="108" textAnchor="middle" fontSize="52">
          🐱
        </text>
        {/* Box front */}
        <rect x="85" y="96" width="110" height="56" rx="4" fill="#b45309" stroke="#78350f" strokeWidth="2" />
      </svg>
    );
  }

  if (prep === 'between') {
    return (
      <svg
        viewBox="0 0 280 180"
        className="w-full max-w-xs mx-auto rounded-2xl bg-sky-50 border border-slate-200"
        role="img"
        aria-label="Kucing berada di antara dua kotak"
      >
        <rect x="0" y="142" width="280" height="38" fill="#e2e8f0" />
        {/* Left box */}
        <rect x="28" y="82" width="68" height="66" rx="6" fill="#b45309" stroke="#78350f" strokeWidth="2" />
        <rect x="28" y="82" width="68" height="14" rx="4" fill="#d97706" />
        {/* Cat between boxes */}
        <text x="140" y="138" textAnchor="middle" fontSize="54">
          🐱
        </text>
        {/* Right box */}
        <rect x="184" y="82" width="68" height="66" rx="6" fill="#b45309" stroke="#78350f" strokeWidth="2" />
        <rect x="184" y="82" width="68" height="14" rx="4" fill="#d97706" />
      </svg>
    );
  }

  // Fallback generic room position
  return (
    <svg
      viewBox="0 0 280 180"
      className="w-full max-w-xs mx-auto rounded-2xl bg-sky-50 border border-slate-200"
      role="img"
      aria-label="Ilustrasi posisi benda"
    >
      <rect x="0" y="142" width="280" height="38" fill="#e2e8f0" />
      {prep === 'behind' && (
        <text x="140" y="102" textAnchor="middle" fontSize="50">
          🐱
        </text>
      )}
      <rect x="85" y="86" width="110" height="62" rx="6" fill="#b45309" stroke="#78350f" strokeWidth="2" />
      {prep === 'on' && (
        <text x="140" y="86" textAnchor="middle" fontSize="50">
          🐱
        </text>
      )}
      {prep === 'next_to' && (
        <text x="225" y="138" textAnchor="middle" fontSize="48">
          🐱
        </text>
      )}
    </svg>
  );
};

const ExamVisualBlock: React.FC<{ visual: ExamVisual }> = ({ visual }) => {
  if (visual.type === 'clock') {
    return (
      <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 flex flex-col items-center">
        <ExamAnalogClock hour={visual.hour} minute={visual.minute} />
      </div>
    );
  }
  return (
    <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 flex flex-col items-center">
      <ExamPrepScene prep={visual.prep} />
    </div>
  );
};

const ExamIsland: React.FC<ExamIslandProps> = ({
  onBack,
  addPoints,
  onSave,
  onUnlockBadge,
  onMasteryUpdate,
  studentName: defaultStudentName,
}) => {
  const [phase, setPhase] = useState<ExamPhase>('setup');
  const [preset, setPreset] = useState<ExamPreset>('full');
  const [feedbackMode, setFeedbackMode] = useState<FeedbackMode>('exam');
  const [timerMinutes, setTimerMinutes] = useState<number>(0); // 0 = no timer
  const [customTopics, setCustomTopics] = useState<ExamTopicId[]>(
    EXAM_TOPICS.map((t) => t.id)
  );
  const [customPerTopic, setCustomPerTopic] = useState<1 | 2>(1);
  const [studentName, setStudentName] = useState<string>(defaultStudentName || '');
  const [setupError, setSetupError] = useState('');

  // Running exam state
  const [questions, setQuestions] = useState<ExamQuestion[]>([]);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [remainingSec, setRemainingSec] = useState<number | null>(null);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [speechSlow, setSpeechSlow] = useState(false);
  const [showSubmitWarning, setShowSubmitWarning] = useState(false);
  const [showExitConfirm, setShowExitConfirm] = useState(false);

  // Result state
  const [reviewFilter, setReviewFilter] = useState<'all' | 'wrong'>('all');
  const [savedToScrapbook, setSavedToScrapbook] = useState(false);
  const [history, setHistory] = useState<ExamHistoryItem[]>(() => loadHistory());
  const [bestScore, setBestScore] = useState<number>(() => {
    try {
      const v = localStorage.getItem(BEST_SCORE_KEY);
      return v ? parseInt(v, 10) || 0 : 0;
    } catch {
      return 0;
    }
  });

  const submittedRef = useRef(false);

  const topicMap = useMemo(() => {
    const map = new Map<ExamTopicId, (typeof EXAM_TOPICS)[number]>();
    EXAM_TOPICS.forEach((t) => map.set(t.id, t));
    return map;
  }, []);

  const speakText = (text: string) => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = 'en-US';
    u.rate = speechSlow ? 0.72 : 0.95;
    window.speechSynthesis.speak(u);
  };

  // Elapsed timer + optional countdown during running phase
  useEffect(() => {
    if (phase !== 'running') return;
    const timer = window.setInterval(() => {
      setElapsedSec((prev) => prev + 1);
      setRemainingSec((prev) => {
        if (prev === null) return null;
        if (prev <= 1) {
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [phase]);

  // Auto-submit when countdown hits 0
  useEffect(() => {
    if (phase === 'running' && remainingSec === 0 && !submittedRef.current) {
      finalizeExam();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, remainingSec]);

  const startExam = () => {
    setSetupError('');
    let selectedTopics: ExamTopicId[] = EXAM_TOPICS.map((t) => t.id);
    let perTopic = 2;

    if (preset === 'quick') {
      selectedTopics = EXAM_TOPICS.map((t) => t.id);
      perTopic = 1;
    } else if (preset === 'custom') {
      if (customTopics.length === 0) {
        setSetupError('Pilih minimal 1 materi terlebih dahulu.');
        return;
      }
      selectedTopics = customTopics;
      perTopic = customPerTopic;
    }

    const generated = buildExamQuestions(selectedTopics, perTopic);
    if (generated.length === 0) {
      setSetupError('Belum ada soal untuk kombinasi materi ini.');
      return;
    }

    submittedRef.current = false;
    setQuestions(generated);
    setAnswers({});
    setCurrentIdx(0);
    setElapsedSec(0);
    setRemainingSec(timerMinutes > 0 ? timerMinutes * 60 : null);
    setShowSubmitWarning(false);
    setShowExitConfirm(false);
    setReviewFilter('all');
    setSavedToScrapbook(false);
    setPhase('running');
  };

  const toggleCustomTopic = (id: ExamTopicId) => {
    setCustomTopics((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const answeredCount = useMemo(
    () => questions.filter((q) => Boolean(answers[q.id])).length,
    [questions, answers]
  );

  const finalizeExam = () => {
    if (submittedRef.current) return;
    submittedRef.current = true;

    const total = questions.length;
    const correct = questions.filter((q) => answers[q.id] === q.answer).length;
    const score = total > 0 ? Math.round((correct / total) * 100) : 0;

    // Identify weak topics (< 60% accuracy)
    const perTopic = new Map<ExamTopicId, { right: number; total: number }>();
    questions.forEach((q) => {
      const curr = perTopic.get(q.topicId) || { right: 0, total: 0 };
      curr.total += 1;
      if (answers[q.id] === q.answer) curr.right += 1;
      perTopic.set(q.topicId, curr);
    });
    const weakTopics: string[] = [];
    perTopic.forEach((stat, tId) => {
      if (stat.right / stat.total < 0.6) {
        const meta = topicMap.get(tId);
        if (meta) weakTopics.push(meta.title);
      }
    });

    const presetLabel =
      preset === 'full'
        ? `Lengkap (${total} soal)`
        : preset === 'quick'
        ? `Cepat (${total} soal)`
        : `Pilihan (${total} soal)`;

    const entry: ExamHistoryItem = {
      id: Date.now().toString(),
      date: new Date().toLocaleDateString('id-ID'),
      studentName: studentName.trim() || 'Explorer',
      presetLabel,
      score,
      correct,
      total,
      durationSec: elapsedSec,
      weakTopics,
    };

    const updatedHistory = [entry, ...history].slice(0, 12);
    setHistory(updatedHistory);
    safeSetItem(HISTORY_KEY, JSON.stringify(updatedHistory));

    if (score > bestScore) {
      setBestScore(score);
      safeSetItem(BEST_SCORE_KEY, String(score));
    }

    if (onMasteryUpdate) {
      onMasteryUpdate(score);
    }
    if (score >= 70 && onUnlockBadge) {
      onUnlockBadge('exam_champion');
    }

    const rewardPts = Math.max(15, Math.round(score * 0.8));
    addPoints(rewardPts, `Ujian Selesai! Nilai ${score}`);

    setShowSubmitWarning(false);
    setPhase('result');
  };

  const handleRequestSubmit = () => {
    const unanswered = questions.length - answeredCount;
    if (unanswered > 0 && !showSubmitWarning) {
      setShowSubmitWarning(true);
      return;
    }
    finalizeExam();
  };

  const handleClearHistory = () => {
    setHistory([]);
    safeSetItem(HISTORY_KEY, '[]');
  };

  const currentQ = questions[currentIdx];

  // Computed result breakdown
  const resultStats = useMemo(() => {
    const total = questions.length;
    const correct = questions.filter((q) => answers[q.id] === q.answer).length;
    const wrong = total - correct;
    const score = total > 0 ? Math.round((correct / total) * 100) : 0;
    const grade = getGradeInfo(score);

    const byTopic: {
      id: ExamTopicId;
      title: string;
      icon: string;
      reviewLabel: string;
      right: number;
      total: number;
      pct: number;
    }[] = [];

    EXAM_TOPICS.forEach((t) => {
      const qs = questions.filter((q) => q.topicId === t.id);
      if (qs.length === 0) return;
      const right = qs.filter((q) => answers[q.id] === q.answer).length;
      byTopic.push({
        id: t.id,
        title: t.title,
        icon: t.icon,
        reviewLabel: t.reviewLabel,
        right,
        total: qs.length,
        pct: Math.round((right / qs.length) * 100),
      });
    });

    return { total, correct, wrong, score, grade, byTopic };
  }, [questions, answers]);

  const handleSaveReport = () => {
    if (!onSave || savedToScrapbook) return;
    const nameLabel = studentName.trim() || 'Explorer';
    const weakList = resultStats.byTopic.filter((t) => t.pct < 100).map((t) => t.title);
    const summaryEn = `Grand Exam Report — ${nameLabel}: Score ${resultStats.score}/100 (Grade ${resultStats.grade.letter}), ${resultStats.correct}/${resultStats.total} correct.`;
    const summaryIdn =
      weakList.length > 0
        ? `Perlu diulang: ${weakList.join(', ')}`
        : 'Semua materi terjawab sempurna!';

    onSave({
      type: 'badge',
      english: summaryEn,
      indonesian: summaryIdn,
      data: `data:image/svg+xml;utf8,${encodeURIComponent(
        `<svg xmlns="http://www.w3.org/2000/svg" width="400" height="400" viewBox="0 0 400 400"><rect width="400" height="400" rx="32" fill="#f8fafc"/><rect x="20" y="20" width="360" height="360" rx="24" fill="#ffffff" stroke="#e2e8f0" stroke-width="4"/><text x="200" y="110" text-anchor="middle" font-size="64">🏆</text><text x="200" y="175" text-anchor="middle" font-family="sans-serif" font-weight="bold" font-size="24" fill="#0f172a">GRAND EXAM REPORT</text><text x="200" y="210" text-anchor="middle" font-family="sans-serif" font-size="18" fill="#475569">${nameLabel}</text><text x="200" y="285" text-anchor="middle" font-family="sans-serif" font-weight="bold" font-size="62" fill="#0284c7">${resultStats.score}</text><text x="200" y="325" text-anchor="middle" font-family="sans-serif" font-weight="bold" font-size="18" fill="#334155">Grade ${resultStats.grade.letter} · ${resultStats.correct}/${resultStats.total} Benar</text></svg>`
      )}`,
    });
    setSavedToScrapbook(true);
    addPoints(15, 'Rapor Ujian Disimpan ke Scrapbook');
  };

  // ---------- SETUP PHASE ----------
  if (phase === 'setup') {
    const previewCount =
      preset === 'full'
        ? EXAM_TOPICS.length * 2
        : preset === 'quick'
        ? EXAM_TOPICS.length
        : customTopics.length * customPerTopic;

    return (
      <div className="min-h-screen bg-slate-50 pb-20">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 pt-6 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <button
              onClick={onBack}
              className="px-4 py-2.5 rounded-xl bg-white border border-slate-200 text-slate-700 font-bold text-sm hover:bg-slate-100 cursor-pointer whitespace-nowrap shrink-0"
            >
              ⬅️ Kembali ke Peta
            </button>
            <div className="text-xs font-medium text-slate-500 tabular-nums">
              {EXAM_QUESTION_BANK.length} bank soal · {EXAM_TOPICS.length} materi · Nilai terbaik: {bestScore}
            </div>
          </div>

          {/* Hero / Intro */}
          <section className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 space-y-6">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
              <div className="space-y-2 max-w-2xl">
                <div className="text-xs font-semibold text-sky-700">
                  Evaluasi Gabungan · English Island Adventure
                </div>
                <h1 className="text-3xl sm:text-4xl font-bold text-slate-900">
                  📝 Grand Exam (Ujian Materi)
                </h1>
                <p className="text-slate-600 text-sm sm:text-base leading-relaxed">
                  Kumpulan soal pilihan dari seluruh menu belajar—mulai dari Simple Present,
                  Present Continuous, V1/V2, Past Story, Preposition, Jam Analog, Comparison,
                  Can/Can&apos;t, Lagu, Perkenalan Diri, hingga Wisdom Island.
                </p>
              </div>
              <div className="bg-slate-50 border border-slate-200 rounded-2xl px-5 py-4 shrink-0 text-left md:text-right">
                <div className="text-xs text-slate-500 font-medium">Total soal ujian ini</div>
                <div className="text-3xl font-bold text-slate-900 tabular-nums mt-0.5">
                  {previewCount} <span className="text-base font-medium text-slate-500">soal</span>
                </div>
              </div>
            </div>

            <div className="h-px bg-slate-100" />

            {/* Two-column configuration */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
              <div className="lg:col-span-7 space-y-5">
                <div>
                  <label className="block text-sm font-bold text-slate-800 mb-2">
                    1. Nama Peserta (opsional, untuk Rapor)
                  </label>
                  <input
                    type="text"
                    value={studentName}
                    onChange={(e) => setStudentName(e.target.value)}
                    placeholder="Contoh: Budi / Siti / Kelas 5A"
                    className="w-full px-4 py-3 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 text-sm font-medium focus:outline-none focus:border-sky-500 focus:bg-white"
                  />
                </div>

                <div>
                  <div className="text-sm font-bold text-slate-800 mb-2">
                    2. Pilih Paket Ujian
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    {[
                      { id: 'full' as const, title: 'Ujian Lengkap', desc: '24 soal · 2/materi' },
                      { id: 'quick' as const, title: 'Latihan Cepat', desc: '12 soal · 1/materi' },
                      { id: 'custom' as const, title: 'Pilih Materi', desc: 'Atur sendiri' },
                    ].map((opt) => (
                      <button
                        key={opt.id}
                        onClick={() => {
                          setPreset(opt.id);
                          setSetupError('');
                        }}
                        className={`p-3.5 rounded-xl border text-left transition-colors cursor-pointer ${
                          preset === opt.id
                            ? 'bg-sky-600 text-white border-sky-600'
                            : 'bg-slate-50 text-slate-800 border-slate-200 hover:bg-slate-100'
                        }`}
                      >
                        <div className="text-sm font-bold">{opt.title}</div>
                        <div
                          className={`text-xs mt-0.5 tabular-nums ${
                            preset === opt.id ? 'text-sky-100' : 'text-slate-500'
                          }`}
                        >
                          {opt.desc}
                        </div>
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <div className="text-sm font-bold text-slate-800 mb-2">
                      3. Mode Koreksi
                    </div>
                    <div className="flex gap-1.5 p-1 bg-slate-100 rounded-xl">
                      <button
                        onClick={() => setFeedbackMode('exam')}
                        className={`flex-1 py-2 px-3 rounded-lg text-xs font-bold cursor-pointer transition-colors whitespace-nowrap ${
                          feedbackMode === 'exam'
                            ? 'bg-white text-slate-900 shadow-sm'
                            : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        Nilai di Akhir
                      </button>
                      <button
                        onClick={() => setFeedbackMode('practice')}
                        className={`flex-1 py-2 px-3 rounded-lg text-xs font-bold cursor-pointer transition-colors whitespace-nowrap ${
                          feedbackMode === 'practice'
                            ? 'bg-white text-slate-900 shadow-sm'
                            : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        Koreksi Langsung
                      </button>
                    </div>
                  </div>

                  <div>
                    <div className="text-sm font-bold text-slate-800 mb-2">
                      4. Batas Waktu
                    </div>
                    <div className="flex gap-1.5 p-1 bg-slate-100 rounded-xl">
                      {[
                        { val: 0, label: 'Bebas' },
                        { val: 10, label: '10 mnt' },
                        { val: 20, label: '20 mnt' },
                      ].map((t) => (
                        <button
                          key={t.val}
                          onClick={() => setTimerMinutes(t.val)}
                          className={`flex-1 py-2 px-2 rounded-lg text-xs font-bold cursor-pointer transition-colors whitespace-nowrap tabular-nums ${
                            timerMinutes === t.val
                              ? 'bg-white text-slate-900 shadow-sm'
                              : 'text-slate-600 hover:text-slate-900'
                          }`}
                        >
                          {t.label}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              {/* Start Panel */}
              <div className="lg:col-span-5 bg-slate-900 text-white rounded-2xl p-6 flex flex-col justify-between gap-6">
                <div className="space-y-3">
                  <div className="text-xs font-medium text-sky-300">Ringkasan sebelum mulai</div>
                  <div className="space-y-2 text-sm text-slate-200">
                    <div className="flex justify-between gap-2 border-b border-white/10 pb-2">
                      <span className="text-slate-400">Peserta</span>
                      <span className="font-bold truncate">{studentName.trim() || 'Explorer'}</span>
                    </div>
                    <div className="flex justify-between gap-2 border-b border-white/10 pb-2">
                      <span className="text-slate-400">Jumlah Soal</span>
                      <span className="font-bold tabular-nums">{previewCount} soal</span>
                    </div>
                    <div className="flex justify-between gap-2 border-b border-white/10 pb-2">
                      <span className="text-slate-400">Koreksi</span>
                      <span className="font-bold">
                        {feedbackMode === 'exam' ? 'Di akhir ujian' : 'Langsung tiap soal'}
                      </span>
                    </div>
                    <div className="flex justify-between gap-2">
                      <span className="text-slate-400">Timer</span>
                      <span className="font-bold tabular-nums">
                        {timerMinutes === 0 ? 'Tanpa batas' : `${timerMinutes} menit`}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="space-y-2">
                  {setupError && (
                    <div className="text-xs font-bold text-rose-200 bg-rose-500/20 border border-rose-400/40 rounded-xl px-3 py-2">
                      {setupError}
                    </div>
                  )}
                  <button
                    onClick={startExam}
                    className="w-full py-3.5 px-5 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-bold text-base transition-colors cursor-pointer"
                  >
                    Mulai Ujian Sekarang
                  </button>
                </div>
              </div>
            </div>

            {/* Custom topic picker */}
            {preset === 'custom' && (
              <div className="pt-5 border-t border-slate-100 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="text-base font-bold text-slate-900">
                      Pilih Materi yang Diujikan ({customTopics.length}/{EXAM_TOPICS.length})
                    </h2>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Centang materi yang sudah diajarkan di kelas.
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <div className="flex gap-1 p-1 bg-slate-100 rounded-lg">
                      {[1, 2].map((n) => (
                        <button
                          key={n}
                          onClick={() => setCustomPerTopic(n as 1 | 2)}
                          className={`px-3 py-1.5 rounded-md text-xs font-bold cursor-pointer tabular-nums ${
                            customPerTopic === n
                              ? 'bg-white text-slate-900 shadow-sm'
                              : 'text-slate-600'
                          }`}
                        >
                          {n} soal/materi
                        </button>
                      ))}
                    </div>
                    <button
                      onClick={() => setCustomTopics(EXAM_TOPICS.map((t) => t.id))}
                      className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-xs font-bold text-slate-700 hover:bg-slate-50 cursor-pointer"
                    >
                      Pilih Semua
                    </button>
                    <button
                      onClick={() => setCustomTopics([])}
                      className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-xs font-bold text-slate-600 hover:bg-slate-50 cursor-pointer"
                    >
                      Kosongkan
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                  {EXAM_TOPICS.map((topic) => {
                    const checked = customTopics.includes(topic.id);
                    return (
                      <button
                        key={topic.id}
                        onClick={() => toggleCustomTopic(topic.id)}
                        className={`p-3.5 rounded-xl border text-left transition-colors cursor-pointer flex items-start gap-3 ${
                          checked
                            ? 'bg-sky-50 border-sky-400 text-slate-900'
                            : 'bg-white border-slate-200 text-slate-500 hover:bg-slate-50'
                        }`}
                      >
                        <span className="text-xl leading-none mt-0.5">{topic.icon}</span>
                        <div className="min-w-0 flex-1">
                          <div className="text-sm font-bold truncate">{topic.title}</div>
                          <div className="text-xs text-slate-500 truncate">{topic.subtitle}</div>
                        </div>
                        <span className="text-xs font-bold shrink-0">
                          {checked ? '✓' : '+'}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </section>

          {/* Topics overview strip */}
          <section className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 space-y-4">
            <div>
              <h2 className="text-lg font-bold text-slate-900">
                Cakupan 12 Materi Ujian
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Setiap soal diambil langsung dari materi dan latihan tiap pulau di English Island.
              </p>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
              {EXAM_TOPICS.map((t) => (
                <div
                  key={t.id}
                  className="p-3 rounded-xl bg-slate-50 border border-slate-100 flex items-center gap-2.5"
                >
                  <span className="text-lg shrink-0">{t.icon}</span>
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-slate-800 truncate">{t.title}</div>
                    <div className="text-[11px] text-slate-500 truncate">{t.subtitle}</div>
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* Exam History */}
          {history.length > 0 && (
            <section className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-lg font-bold text-slate-900">Riwayat Nilai Ujian</h2>
                <button
                  onClick={handleClearHistory}
                  className="text-xs font-bold text-slate-500 hover:text-rose-600 cursor-pointer"
                >
                  Hapus Riwayat
                </button>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-sm text-left">
                  <thead>
                    <tr className="border-b border-slate-200 text-xs text-slate-500">
                      <th className="py-2 pr-4 font-semibold">Tanggal</th>
                      <th className="py-2 pr-4 font-semibold">Peserta</th>
                      <th className="py-2 pr-4 font-semibold">Paket</th>
                      <th className="py-2 pr-4 font-semibold">Benar</th>
                      <th className="py-2 pr-4 font-semibold">Durasi</th>
                      <th className="py-2 text-right font-semibold">Nilai</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {history.map((item) => {
                      const g = getGradeInfo(item.score);
                      return (
                        <tr key={item.id}>
                          <td className="py-3 pr-4 text-xs text-slate-500 tabular-nums whitespace-nowrap">
                            {item.date}
                          </td>
                          <td className="py-3 pr-4 font-bold text-slate-900 whitespace-nowrap">
                            {item.studentName}
                          </td>
                          <td className="py-3 pr-4 text-xs text-slate-600 whitespace-nowrap">
                            {item.presetLabel}
                          </td>
                          <td className="py-3 pr-4 text-xs text-slate-700 tabular-nums whitespace-nowrap">
                            {item.correct}/{item.total}
                          </td>
                          <td className="py-3 pr-4 text-xs text-slate-500 tabular-nums whitespace-nowrap">
                            {formatClock(item.durationSec)}
                          </td>
                          <td className="py-3 text-right font-bold tabular-nums whitespace-nowrap">
                            <span className="text-slate-900">{item.score}</span>
                            <span className="text-xs text-slate-400 ml-1.5">({g.letter})</span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </section>
          )}
        </div>
      </div>
    );
  }

  // ---------- RUNNING PHASE ----------
  if (phase === 'running' && currentQ) {
    const topicMeta = topicMap.get(currentQ.topicId);
    const chosen = answers[currentQ.id];
    const showImmediate = feedbackMode === 'practice' && Boolean(chosen);
    const progressPct = Math.round(((currentIdx + 1) / questions.length) * 100);
    const isLowTime = remainingSec !== null && remainingSec <= 60;

    return (
      <div className="min-h-screen bg-slate-50 pb-20">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 pt-6 space-y-5">
          {/* Top toolbar */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <button
              onClick={() => setShowExitConfirm(true)}
              className="px-4 py-2 rounded-xl bg-white border border-slate-200 text-slate-700 font-bold text-xs sm:text-sm hover:bg-slate-100 cursor-pointer whitespace-nowrap shrink-0"
            >
              ⬅️ Keluar Ujian
            </button>

            <div className="flex items-center gap-4 text-xs sm:text-sm font-bold text-slate-700 tabular-nums">
              <span>
                Terjawab {answeredCount}/{questions.length}
              </span>
              {remainingSec !== null ? (
                <span className={isLowTime ? 'text-rose-600' : 'text-slate-900'}>
                  Sisa waktu {formatClock(remainingSec)}
                </span>
              ) : (
                <span className="text-slate-500">Waktu {formatClock(elapsedSec)}</span>
              )}
              <button
                onClick={() => setSpeechSlow((s) => !s)}
                className="px-3 py-1.5 rounded-lg bg-white border border-slate-200 text-xs font-bold text-slate-700 hover:bg-slate-100 cursor-pointer whitespace-nowrap"
              >
                {speechSlow ? '🐢 Pelan' : '🔊 Normal'}
              </button>
            </div>
          </div>

          {/* Inline exit confirmation */}
          {showExitConfirm && (
            <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
              <div className="text-sm font-semibold text-amber-900">
                Yakin ingin keluar? Jawaban ujian saat ini belum tersimpan.
              </div>
              <div className="flex gap-2">
                <button
                  onClick={() => setShowExitConfirm(false)}
                  className="px-4 py-2 rounded-xl bg-white border border-slate-200 text-xs font-bold text-slate-700 cursor-pointer"
                >
                  Lanjut Ujian
                </button>
                <button
                  onClick={() => setPhase('setup')}
                  className="px-4 py-2 rounded-xl bg-rose-600 text-white text-xs font-bold cursor-pointer"
                >
                  Ya, Keluar
                </button>
              </div>
            </div>
          )}

          {/* Question Progress & Navigator */}
          <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3">
            <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
              <div
                className="h-full bg-sky-600 transition-transform duration-200 origin-left"
                style={{ transform: `scaleX(${progressPct / 100})` }}
              />
            </div>
            <div className="flex flex-wrap gap-1.5">
              {questions.map((q, idx) => {
                const isCurrent = idx === currentIdx;
                const isAnswered = Boolean(answers[q.id]);
                let cls = 'bg-slate-100 text-slate-600 border-slate-200 hover:bg-slate-200';
                if (isCurrent) {
                  cls = 'bg-sky-600 text-white border-sky-600';
                } else if (isAnswered) {
                  if (feedbackMode === 'practice') {
                    cls =
                      answers[q.id] === q.answer
                        ? 'bg-emerald-100 text-emerald-800 border-emerald-300'
                        : 'bg-rose-100 text-rose-800 border-rose-300';
                  } else {
                    cls = 'bg-slate-900 text-white border-slate-900';
                  }
                }
                return (
                  <button
                    key={q.id}
                    onClick={() => {
                      setCurrentIdx(idx);
                      setShowSubmitWarning(false);
                    }}
                    className={`w-9 h-9 rounded-lg border text-xs font-bold tabular-nums cursor-pointer transition-colors ${cls}`}
                    aria-label={`Soal nomor ${idx + 1}`}
                  >
                    {idx + 1}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Main Question Card */}
          <section className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="text-xs font-medium text-slate-500">
                <span>Soal {currentIdx + 1} dari {questions.length}</span>
                <span className="mx-2">·</span>
                <span className="text-slate-700 font-semibold">
                  {topicMeta?.icon} {topicMeta?.title}
                </span>
                <span className="mx-2">·</span>
                <span>{topicMeta?.subtitle}</span>
              </div>
              <button
                onClick={() => speakText(currentQ.speechText || currentQ.prompt.replace('___', 'blank'))}
                className="px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold cursor-pointer whitespace-nowrap"
              >
                🔊 Dengarkan
              </button>
            </div>

            {currentQ.context && (
              <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 text-sm text-slate-700 leading-relaxed">
                {currentQ.context}
              </div>
            )}

            {currentQ.visual && <ExamVisualBlock visual={currentQ.visual} />}

            <h2 className="text-xl sm:text-2xl font-bold text-slate-900 leading-snug">
              {currentQ.prompt}
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {currentQ.options.map((opt, i) => {
                const letter = ['A', 'B', 'C', 'D'][i] || String(i + 1);
                const isSelected = chosen === opt;
                const isRight = opt === currentQ.answer;

                let cls = 'bg-slate-50 border-slate-200 text-slate-800 hover:bg-sky-50 hover:border-sky-300';
                if (showImmediate) {
                  if (isSelected && isRight) {
                    cls = 'bg-emerald-600 border-emerald-600 text-white';
                  } else if (isSelected && !isRight) {
                    cls = 'bg-rose-600 border-rose-600 text-white';
                  } else if (isRight) {
                    cls = 'bg-emerald-50 border-emerald-400 text-emerald-900';
                  }
                } else if (isSelected) {
                  cls = 'bg-sky-600 border-sky-600 text-white';
                }

                return (
                  <button
                    key={opt}
                    onClick={() => {
                      setAnswers((prev) => ({ ...prev, [currentQ.id]: opt }));
                      setShowSubmitWarning(false);
                    }}
                    className={`p-4 rounded-2xl border text-left transition-colors cursor-pointer flex items-center gap-3 min-h-[56px] ${cls}`}
                  >
                    <span
                      className={`w-8 h-8 rounded-lg flex items-center justify-center text-xs font-bold shrink-0 ${
                        (showImmediate && isSelected) || (!showImmediate && isSelected)
                          ? 'bg-white/20 text-white'
                          : 'bg-white border border-slate-200 text-slate-700'
                      }`}
                    >
                      {letter}
                    </span>
                    <span className="text-sm sm:text-base font-semibold leading-snug">{opt}</span>
                  </button>
                );
              })}
            </div>

            {showImmediate && (
              <div
                className={`rounded-2xl p-4 border text-sm font-medium ${
                  chosen === currentQ.answer
                    ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                    : 'bg-rose-50 border-rose-200 text-rose-900'
                }`}
              >
                <strong>{chosen === currentQ.answer ? '✓ Benar! ' : `✗ Belum tepat. Jawaban: "${currentQ.answer}". `}</strong>
                {currentQ.explanationIdn}
              </div>
            )}

            {showSubmitWarning && (
              <div className="rounded-2xl p-4 border border-amber-300 bg-amber-50 flex flex-wrap items-center justify-between gap-3">
                <div className="text-sm font-semibold text-amber-900 tabular-nums">
                  Masih ada {questions.length - answeredCount} soal yang belum dijawab. Tetap kumpulkan sekarang?
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={() => setShowSubmitWarning(false)}
                    className="px-3.5 py-2 rounded-xl bg-white border border-slate-200 text-xs font-bold text-slate-700 cursor-pointer"
                  >
                    Cek Lagi
                  </button>
                  <button
                    onClick={finalizeExam}
                    className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer"
                  >
                    Ya, Kumpulkan
                  </button>
                </div>
              </div>
            )}

            {/* Navigation Footer */}
            <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-slate-100">
              <button
                onClick={() => {
                  setCurrentIdx((i) => Math.max(0, i - 1));
                  setShowSubmitWarning(false);
                }}
                disabled={currentIdx === 0}
                className="px-5 py-2.5 rounded-xl border border-slate-200 bg-white text-slate-700 font-bold text-sm hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
              >
                ← Sebelumnya
              </button>

              {currentIdx < questions.length - 1 ? (
                <div className="flex items-center gap-2">
                  {answeredCount === questions.length && (
                    <button
                      onClick={handleRequestSubmit}
                      className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm cursor-pointer"
                    >
                      Kumpulkan Ujian
                    </button>
                  )}
                  <button
                    onClick={() => {
                      setCurrentIdx((i) => Math.min(questions.length - 1, i + 1));
                      setShowSubmitWarning(false);
                    }}
                    className="px-5 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-700 text-white font-bold text-sm cursor-pointer"
                  >
                    Berikutnya →
                  </button>
                </div>
              ) : (
                <button
                  onClick={handleRequestSubmit}
                  className="px-6 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm cursor-pointer"
                >
                  Kumpulkan Ujian ✓
                </button>
              )}
            </div>
          </section>
        </div>
      </div>
    );
  }

  // ---------- RESULT / REPORT CARD PHASE ----------
  const reviewItems =
    reviewFilter === 'wrong'
      ? questions.filter((q) => answers[q.id] !== q.answer)
      : questions;

  return (
    <div className="min-h-screen bg-slate-50 pb-20">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 pt-6 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            onClick={onBack}
            className="px-4 py-2.5 rounded-xl bg-white border border-slate-200 text-slate-700 font-bold text-sm hover:bg-slate-100 cursor-pointer"
          >
            ⬅️ Kembali ke Peta
          </button>
          <button
            onClick={() => setPhase('setup')}
            className="px-4 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-700 text-white font-bold text-sm cursor-pointer"
          >
            Ulangi / Atur Ujian Baru
          </button>
        </div>

        {/* Summary Report Card */}
        <section className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 space-y-6">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="space-y-2">
              <div className="text-xs font-medium text-slate-500">
                Rapor Ujian · {studentName.trim() || 'Explorer'} · Durasi {formatClock(elapsedSec)}
              </div>
              <h1 className="text-3xl sm:text-4xl font-bold text-slate-900">
                {resultStats.grade.label}
              </h1>
              <p className="text-sm text-slate-600 max-w-xl">
                Kamu menjawab benar <strong className="tabular-nums">{resultStats.correct}</strong> dari{' '}
                <strong className="tabular-nums">{resultStats.total}</strong> soal lintas materi.
              </p>
            </div>

            <div className={`rounded-2xl border px-7 py-5 text-center shrink-0 ${resultStats.grade.toneClass}`}>
              <div className="text-xs font-semibold">Nilai Akhir</div>
              <div className="text-5xl font-bold tabular-nums leading-none mt-1">
                {resultStats.score}
              </div>
              <div className="text-sm font-bold mt-2">Predikat {resultStats.grade.letter}</div>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3 pt-4 border-t border-slate-100">
            <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-4">
              <div className="text-xs font-medium text-emerald-700">Benar</div>
              <div className="text-2xl font-bold text-emerald-900 tabular-nums mt-0.5">
                {resultStats.correct}
              </div>
            </div>
            <div className="bg-rose-50 border border-rose-200 rounded-2xl p-4">
              <div className="text-xs font-medium text-rose-700">Salah / Kosong</div>
              <div className="text-2xl font-bold text-rose-900 tabular-nums mt-0.5">
                {resultStats.wrong}
              </div>
            </div>
            <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4">
              <div className="text-xs font-medium text-slate-600">Rekor Terbaik</div>
              <div className="text-2xl font-bold text-slate-900 tabular-nums mt-0.5">
                {bestScore}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap gap-3">
            {onSave && (
              <button
                onClick={handleSaveReport}
                disabled={savedToScrapbook}
                className="px-5 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 disabled:bg-emerald-600 text-white text-sm font-bold cursor-pointer transition-colors"
              >
                {savedToScrapbook ? '✓ Rapor Tersimpan di Scrapbook' : 'Simpan Rapor ke Scrapbook'}
              </button>
            )}
            <button
              onClick={startExam}
              className="px-5 py-2.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-800 text-sm font-bold cursor-pointer"
            >
              Acak & Kerjakan Lagi
            </button>
          </div>
        </section>

        {/* Per-Topic Mastery Breakdown */}
        <section className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 space-y-5">
          <div>
            <h2 className="text-xl font-bold text-slate-900">Rincian Skor per Materi</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Materi dengan skor di bawah 100% bisa diulang lagi lewat pulau belajarnya masing-masing.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {resultStats.byTopic.map((topic) => (
              <div
                key={topic.id}
                className="p-4 rounded-2xl border border-slate-200 bg-slate-50 space-y-2"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="text-sm font-bold text-slate-900 truncate">
                    {topic.icon} {topic.title}
                  </div>
                  <div className="text-xs font-bold tabular-nums text-slate-700 shrink-0">
                    {topic.right}/{topic.total} ({topic.pct}%)
                  </div>
                </div>
                <div className="w-full h-2.5 bg-white border border-slate-200 rounded-full overflow-hidden">
                  <div
                    className={`h-full ${
                      topic.pct >= 100
                        ? 'bg-emerald-500'
                        : topic.pct >= 50
                        ? 'bg-amber-500'
                        : 'bg-rose-500'
                    }`}
                    style={{ width: `${topic.pct}%` }}
                  />
                </div>
                <div className="text-[11px] text-slate-500">
                  {topic.pct < 100 ? `Ulasan: ${topic.reviewLabel}` : '✓ Sudah dikuasai'}
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Full Answer Review */}
        <section className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-xl font-bold text-slate-900">Pembahasan Jawaban</h2>
            <div className="flex gap-1 p-1 bg-slate-100 rounded-xl">
              <button
                onClick={() => setReviewFilter('all')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer tabular-nums ${
                  reviewFilter === 'all' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
                }`}
              >
                Semua ({questions.length})
              </button>
              <button
                onClick={() => setReviewFilter('wrong')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer tabular-nums ${
                  reviewFilter === 'wrong' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
                }`}
              >
                Salah Saja ({resultStats.wrong})
              </button>
            </div>
          </div>

          {reviewItems.length === 0 ? (
            <div className="p-6 rounded-2xl bg-emerald-50 border border-emerald-200 text-center text-sm font-bold text-emerald-900">
              Hebat! Tidak ada jawaban yang salah di ujian ini.
            </div>
          ) : (
            <div className="space-y-3">
              {reviewItems.map((q) => {
                const origIdx = questions.findIndex((item) => item.id === q.id);
                const userAns = answers[q.id];
                const isOk = userAns === q.answer;
                const tMeta = topicMap.get(q.topicId);
                return (
                  <div
                    key={q.id}
                    className={`p-4 sm:p-5 rounded-2xl border space-y-2 ${
                      isOk
                        ? 'bg-emerald-50/60 border-emerald-200'
                        : 'bg-rose-50/60 border-rose-200'
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                      <span className="font-semibold text-slate-600 tabular-nums">
                        #{origIdx + 1} · {tMeta?.icon} {tMeta?.title}
                      </span>
                      <span
                        className={`font-bold ${isOk ? 'text-emerald-700' : 'text-rose-700'}`}
                      >
                        {isOk ? '✓ Benar' : '✗ Salah'}
                      </span>
                    </div>
                    <div className="text-sm sm:text-base font-bold text-slate-900">{q.prompt}</div>
                    <div className="flex flex-wrap gap-x-5 gap-y-1 text-xs">
                      <span className="text-slate-600">
                        Jawabanmu: <strong className={isOk ? 'text-emerald-800' : 'text-rose-800'}>{userAns || 'Tidak dijawab'}</strong>
                      </span>
                      {!isOk && (
                        <span className="text-slate-600">
                          Kunci: <strong className="text-emerald-800">{q.answer}</strong>
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-slate-700 leading-relaxed">{q.explanationIdn}</p>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </div>
  );
};

export default ExamIsland;
