import React, { useState, useEffect, useMemo } from 'react';
import { JournalEntry } from '../types';
import { safeSetItem } from '../services/storageService';

interface TellingTimeIslandProps {
  onBack: () => void;
  addPoints: (amount: number, reason: string) => void;
  onWordLearned: (word: string) => void;
  onSave?: (entry: Omit<JournalEntry, 'id' | 'date'>) => void;
  onUnlockBadge?: (badgeId: string) => void;
  onMasteryUpdate?: (percent: number) => void;
}

type ClockTab = 'lab' | 'quiz' | 'setclock';

const HOUR_WORDS = [
  'twelve',
  'one',
  'two',
  'three',
  'four',
  'five',
  'six',
  'seven',
  'eight',
  'nine',
  'ten',
  'eleven',
  'twelve',
];

function formatEnglishTime(hour: number, minute: number): { en: string; idn: string; rule: string } {
  const h12 = ((hour - 1 + 12) % 12) + 1;
  const nextH12 = (h12 % 12) + 1;
  const hWord = HOUR_WORDS[h12];
  const nextWord = HOUR_WORDS[nextH12];

  if (minute === 0) {
    return {
      en: `It is ${hWord} o'clock.`,
      idn: `Jam ${h12} tepat.`,
      rule: "Tepat jam (menit 00) → pakai o'clock",
    };
  }
  if (minute === 15) {
    return {
      en: `It is a quarter past ${hWord}.`,
      idn: `Jam ${h12} lewat 15 menit.`,
      rule: 'Lewat 15 menit → a quarter past',
    };
  }
  if (minute === 30) {
    return {
      en: `It is half past ${hWord}.`,
      idn: `Jam setengah ${nextH12} (${h12}:30).`,
      rule: 'Lewat 30 menit → half past',
    };
  }
  if (minute === 45) {
    return {
      en: `It is a quarter to ${nextWord}.`,
      idn: `Jam ${nextH12} kurang 15 menit.`,
      rule: 'Kurang 15 menit (menit 45) → a quarter to (jam berikutnya)',
    };
  }
  if (minute < 30) {
    return {
      en: `It is ${minute} past ${hWord}.`,
      idn: `Jam ${h12} lewat ${minute} menit.`,
      rule: 'Menit 1–29 → menit + past + jam',
    };
  }
  const rem = 60 - minute;
  return {
    en: `It is ${rem} to ${nextWord}.`,
    idn: `Jam ${nextH12} kurang ${rem} menit.`,
    rule: 'Menit 31–59 → sisa menit + to + jam berikutnya',
  };
}

function pad2(n: number): string {
  return n.toString().padStart(2, '0');
}

const AnalogClockSVG: React.FC<{
  hour: number;
  minute: number;
  onPickHour?: (h: number) => void;
}> = ({ hour, minute, onPickHour }) => {
  const hourAngle = ((hour % 12) + minute / 60) * 30;
  const minuteAngle = minute * 6;

  return (
    <svg viewBox="0 0 260 260" className="w-full max-w-[270px] mx-auto select-none">
      {/* Outer Frame */}
      <circle cx="130" cy="130" r="118" fill="#ffffff" stroke="#0f172a" strokeWidth="8" />
      <circle cx="130" cy="130" r="108" fill="#f8fafc" stroke="#e2e8f0" strokeWidth="2" />

      {/* Minute Tick Marks */}
      {Array.from({ length: 60 }).map((_, i) => {
        const angle = (i * 6 * Math.PI) / 180;
        const isHourMark = i % 5 === 0;
        const r1 = isHourMark ? 96 : 101;
        const r2 = 106;
        return (
          <line
            key={i}
            x1={130 + r1 * Math.sin(angle)}
            y1={130 - r1 * Math.cos(angle)}
            x2={130 + r2 * Math.sin(angle)}
            y2={130 - r2 * Math.cos(angle)}
            stroke={isHourMark ? '#0f172a' : '#cbd5e1'}
            strokeWidth={isHourMark ? 3 : 1.5}
            strokeLinecap="round"
          />
        );
      })}

      {/* Clock Numbers 1-12 */}
      {Array.from({ length: 12 }).map((_, idx) => {
        const num = idx + 1;
        const angle = (num * 30 * Math.PI) / 180;
        const r = 80;
        const x = 130 + r * Math.sin(angle);
        const y = 130 - r * Math.cos(angle);
        const isCurrent = ((hour - 1 + 12) % 12) + 1 === num;
        return (
          <g
            key={num}
            onClick={() => onPickHour && onPickHour(num)}
            className={onPickHour ? 'cursor-pointer' : undefined}
          >
            {isCurrent && (
              <circle cx={x} cy={y} r="14" fill="#dbeafe" />
            )}
            <text
              x={x}
              y={y + 5}
              textAnchor="middle"
              fontSize="16"
              fontWeight="bold"
              fill={isCurrent ? '#1d4ed8' : '#1e293b'}
            >
              {num}
            </text>
          </g>
        );
      })}

      {/* Hour Hand (Short & Thick) */}
      <line
        x1="130"
        y1="130"
        x2={130 + 54 * Math.sin((hourAngle * Math.PI) / 180)}
        y2={130 - 54 * Math.cos((hourAngle * Math.PI) / 180)}
        stroke="#0f172a"
        strokeWidth="7"
        strokeLinecap="round"
      />

      {/* Minute Hand (Long & Blue) */}
      <line
        x1="130"
        y1="130"
        x2={130 + 84 * Math.sin((minuteAngle * Math.PI) / 180)}
        y2={130 - 84 * Math.cos((minuteAngle * Math.PI) / 180)}
        stroke="#2563eb"
        strokeWidth="4.5"
        strokeLinecap="round"
      />

      {/* Center Cap */}
      <circle cx="130" cy="130" r="7" fill="#2563eb" stroke="#ffffff" strokeWidth="2" />
    </svg>
  );
};

interface TimeQuizItem {
  id: number;
  hour: number;
  minute: number;
  prompt: string;
  options: string[];
  answer: string;
  explanationIdn: string;
}

const TIME_QUIZZES: TimeQuizItem[] = [
  {
    id: 1,
    hour: 7,
    minute: 0,
    prompt: 'What time is it?',
    options: ["It is seven o'clock.", "It is half past seven.", "It is six o'clock.", "It is a quarter past seven."],
    answer: "It is seven o'clock.",
    explanationIdn: 'Jarum pendek di angka 7, jarum panjang di angka 12 (07:00) → seven o\'clock.',
  },
  {
    id: 2,
    hour: 8,
    minute: 30,
    prompt: 'What time is it?',
    options: ["It is eight o'clock.", 'It is half past eight.', 'It is half past nine.', 'It is a quarter to eight.'],
    answer: 'It is half past eight.',
    explanationIdn: 'Jarum panjang di angka 6 (lewat 30 menit dari jam 8) → half past eight.',
  },
  {
    id: 3,
    hour: 3,
    minute: 15,
    prompt: 'What time is it?',
    options: ['It is a quarter past three.', 'It is a quarter to three.', 'It is half past three.', "It is three o'clock."],
    answer: 'It is a quarter past three.',
    explanationIdn: 'Menit 15 (jarum panjang di angka 3) = lewat seperempat → a quarter past three.',
  },
  {
    id: 4,
    hour: 9,
    minute: 45,
    prompt: 'What time is it? (09:45)',
    options: ['It is a quarter past nine.', 'It is a quarter to nine.', 'It is a quarter to ten.', 'It is half past nine.'],
    answer: 'It is a quarter to ten.',
    explanationIdn: '09:45 artinya jam 10 kurang 15 menit → a quarter to ten.',
  },
  {
    id: 5,
    hour: 6,
    minute: 30,
    prompt: 'I eat breakfast at half past six. Which clock matches?',
    options: ['06:00', '06:15', '06:30', '06:45'],
    answer: '06:30',
    explanationIdn: 'Half past six = jam 6 lewat 30 menit (06:30).',
  },
  {
    id: 6,
    hour: 4,
    minute: 0,
    prompt: 'We play football at four o\'clock in the afternoon.',
    options: ['04:00', '04:15', '04:30', '03:45'],
    answer: '04:00',
    explanationIdn: "Four o'clock = jam 4 tepat (04:00).",
  },
  {
    id: 7,
    hour: 1,
    minute: 45,
    prompt: 'What time is 01:45?',
    options: ['It is a quarter to two.', 'It is a quarter past one.', 'It is half past one.', "It is two o'clock."],
    answer: 'It is a quarter to two.',
    explanationIdn: '01:45 = jam 2 kurang 15 menit → It is a quarter to two.',
  },
  {
    id: 8,
    hour: 12,
    minute: 0,
    prompt: 'I eat lunch at 12:00.',
    options: ["It is twelve o'clock.", 'It is half past twelve.', 'It is a quarter past twelve.', "It is two o'clock."],
    answer: "It is twelve o'clock.",
    explanationIdn: '12:00 tepat → It is twelve o\'clock.',
  },
];

interface ClockChallenge {
  id: number;
  label: string;
  idn: string;
  targetHour: number;
  targetMinute: number;
}

const CLOCK_CHALLENGES: ClockChallenge[] = [
  { id: 1, label: "Five o'clock", idn: 'Jam 5 tepat (05:00)', targetHour: 5, targetMinute: 0 },
  { id: 2, label: 'Half past nine', idn: 'Jam setengah sepuluh (09:30)', targetHour: 9, targetMinute: 30 },
  { id: 3, label: 'A quarter past two', idn: 'Jam 2 lewat 15 menit (02:15)', targetHour: 2, targetMinute: 15 },
  { id: 4, label: 'A quarter to six', idn: 'Jam 6 kurang 15 menit (05:45)', targetHour: 5, targetMinute: 45 },
  { id: 5, label: 'Half past twelve', idn: 'Jam 12 lewat 30 menit (12:30)', targetHour: 12, targetMinute: 30 },
  { id: 6, label: "Ten o'clock", idn: 'Jam 10 tepat (10:00)', targetHour: 10, targetMinute: 0 },
];

function loadStorage<T>(key: string, fallback: T): T {
  try {
    const saved = localStorage.getItem(key);
    return saved ? (JSON.parse(saved) as T) : fallback;
  } catch {
    return fallback;
  }
}

export const TellingTimeIsland: React.FC<TellingTimeIslandProps> = ({
  onBack,
  addPoints,
  onWordLearned,
  onUnlockBadge,
  onMasteryUpdate,
}) => {
  const [activeTab, setActiveTab] = useState<ClockTab>('lab');
  const [hour, setHour] = useState(7);
  const [minute, setMinute] = useState(30);

  // Quiz
  const [quizIdx, setQuizIdx] = useState(0);
  const [quizAnswers, setQuizAnswers] = useState<Record<number, string>>(() =>
    loadStorage('tt_quiz_answers', {})
  );
  const [quizChecked, setQuizChecked] = useState<Record<number, boolean>>(() =>
    loadStorage('tt_quiz_checked', {})
  );

  // Set-the-clock challenge
  const [challengeIdx, setChallengeIdx] = useState(0);
  const [chHour, setChHour] = useState(12);
  const [chMinute, setChMinute] = useState(0);
  const [chSolved, setChSolved] = useState<number[]>(() => loadStorage('tt_ch_solved', []));
  const [chFeedback, setChFeedback] = useState<string | null>(null);

  const [awarded, setAwarded] = useState<string[]>(() => loadStorage('tt_rewards', []));

  useEffect(() => {
    safeSetItem('tt_quiz_answers', JSON.stringify(quizAnswers));
    safeSetItem('tt_quiz_checked', JSON.stringify(quizChecked));
  }, [quizAnswers, quizChecked]);

  useEffect(() => {
    safeSetItem('tt_ch_solved', JSON.stringify(chSolved));
  }, [chSolved]);

  useEffect(() => {
    safeSetItem('tt_rewards', JSON.stringify(awarded));
  }, [awarded]);

  const grantOnce = (key: string, pts: number, reason: string) => {
    if (awarded.includes(key)) return;
    setAwarded((prev) => [...prev, key]);
    addPoints(pts, reason);
  };

  const speakText = (text: string) => {
    try {
      if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
      window.speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text);
      u.lang = 'en-US';
      u.rate = 0.92;
      window.speechSynthesis.speak(u);
    } catch {
      // Ignore
    }
  };

  const timeReading = useMemo(() => formatEnglishTime(hour, minute), [hour, minute]);

  const quizCorrect = useMemo(
    () => TIME_QUIZZES.filter((q) => quizChecked[q.id] && quizAnswers[q.id] === q.answer).length,
    [quizAnswers, quizChecked]
  );

  const totalUnits = TIME_QUIZZES.length + CLOCK_CHALLENGES.length;
  const masteryPct = Math.min(
    100,
    Math.round(((quizCorrect + chSolved.length) / totalUnits) * 100)
  );

  useEffect(() => {
    if (onMasteryUpdate) onMasteryUpdate(masteryPct);
    if (masteryPct >= 75 && onUnlockBadge) {
      onUnlockBadge('time_keeper');
    }
  }, [masteryPct, onMasteryUpdate, onUnlockBadge]);

  const currentQuiz = TIME_QUIZZES[quizIdx];
  const currentQuizChecked = !!quizChecked[currentQuiz.id];
  const currentQuizSelected = quizAnswers[currentQuiz.id] || '';

  const handleQuizSelect = (opt: string) => {
    setQuizAnswers((prev) => ({ ...prev, [currentQuiz.id]: opt }));
    setQuizChecked((prev) => ({ ...prev, [currentQuiz.id]: true }));
    if (opt === currentQuiz.answer) {
      grantOnce(`tt_q_${currentQuiz.id}`, 10, 'Tepat membaca jam! ⏰');
    }
  };

  const currentChallenge = CLOCK_CHALLENGES[challengeIdx];

  const handleCheckClockChallenge = () => {
    if (chHour === currentChallenge.targetHour && chMinute === currentChallenge.targetMinute) {
      setChFeedback(`✓ Benar! Jamnya sudah menunjukkan ${currentChallenge.label}!`);
      speakText(`Great job! It is ${currentChallenge.label}.`);
      onWordLearned(currentChallenge.label);
      if (!chSolved.includes(currentChallenge.id)) {
        setChSolved((prev) => [...prev, currentChallenge.id]);
        grantOnce(`tt_ch_${currentChallenge.id}`, 15, `Jam Tepat: ${currentChallenge.label}! 🕒`);
      }
    } else {
      setChFeedback(
        `Belum pas! Sekarang jam ${pad2(chHour)}:${pad2(chMinute)}. Coba atur ke ${pad2(
          currentChallenge.targetHour
        )}:${pad2(currentChallenge.targetMinute)}.`
      );
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 pb-20">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 pt-6 space-y-6">
        <div className="flex items-center justify-between gap-3">
          <button
            onClick={onBack}
            className="px-4 py-2.5 rounded-xl bg-white border border-slate-200 text-blue-700 font-bold text-sm hover:bg-blue-50 cursor-pointer"
          >
            ⬅️ Back to Map
          </button>
        </div>

        {/* Hero */}
        <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div>
              <div className="text-xs font-bold text-blue-700 mb-1">
                Telling Time · O&apos;clock, Half Past, Quarter Past &amp; Quarter To
              </div>
              <h1 className="text-3xl sm:text-4xl font-bold text-slate-900">
                ⏰ Time &amp; Clock Island
              </h1>
              <p className="text-slate-600 mt-2 text-sm sm:text-base max-w-2xl">
                Putar jarum jam analog secara langsung untuk belajar cara menyebutkan waktu dalam
                bahasa Inggris!
              </p>
            </div>

            <div className="bg-blue-50 border border-blue-200 rounded-2xl p-4 min-w-[200px]">
              <div className="flex items-center justify-between text-xs font-bold text-blue-900 mb-1.5">
                <span>Progres Jam</span>
                <span className="tabular-nums">{masteryPct}%</span>
              </div>
              <div className="w-full h-3 bg-white rounded-full overflow-hidden border border-blue-200">
                <div
                  className="h-full bg-blue-600 transition-all duration-500"
                  style={{ width: `${masteryPct}%` }}
                />
              </div>
            </div>
          </div>

          <div className="flex flex-wrap gap-2 mt-6 pt-5 border-t border-slate-100">
            {[
              { id: 'lab' as const, label: '01. Lab Jam Analog' },
              { id: 'quiz' as const, label: `02. Kuis Baca Jam (${quizCorrect}/8)` },
              { id: 'setclock' as const, label: `03. Putar Jarum Jam (${chSolved.length}/6)` },
            ].map((t) => (
              <button
                key={t.id}
                onClick={() => setActiveTab(t.id)}
                className={`px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold cursor-pointer whitespace-nowrap shrink-0 ${
                  activeTab === t.id
                    ? 'bg-blue-600 text-white'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>

        {/* TAB 1: ANALOG CLOCK LAB */}
        {activeTab === 'lab' && (
          <section className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
              {/* Interactive Stage */}
              <div className="lg:col-span-6 bg-slate-50 border border-slate-200 rounded-3xl p-6 flex flex-col items-center gap-4">
                <AnalogClockSVG
                  hour={hour}
                  minute={minute}
                  onPickHour={(h) => setHour(h)}
                />
                <p className="text-xs text-slate-500 font-medium">
                  Tips: Klik langsung angka 1–12 pada jam untuk mengubah jarum pendek!
                </p>
              </div>

              {/* Concept Deck */}
              <div className="lg:col-span-6 space-y-5">
                <div className="bg-slate-900 text-white rounded-3xl p-6 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-3xl sm:text-4xl font-bold tabular-nums text-blue-300">
                      {pad2(hour)}:{pad2(minute)}
                    </span>
                    <button
                      onClick={() => speakText(timeReading.en)}
                      className="px-4 py-2 rounded-xl bg-blue-500 hover:bg-blue-400 text-white font-bold text-xs cursor-pointer"
                    >
                      🔊 Dengarkan
                    </button>
                  </div>
                  <div className="text-2xl font-bold">{timeReading.en}</div>
                  <div className="text-sm text-slate-300">{timeReading.idn}</div>
                  <div className="text-xs font-bold text-amber-300 pt-2 border-t border-white/10">
                    Aturan: {timeReading.rule}
                  </div>
                </div>

                {/* Preset Minute Buttons */}
                <div className="space-y-2">
                  <div className="text-xs font-bold text-slate-500">Pilih Menit Cepat:</div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    {[
                      { m: 0, label: ":00 · o'clock" },
                      { m: 15, label: ':15 · quarter past' },
                      { m: 30, label: ':30 · half past' },
                      { m: 45, label: ':45 · quarter to' },
                    ].map((preset) => (
                      <button
                        key={preset.m}
                        onClick={() => setMinute(preset.m)}
                        className={`p-3 rounded-xl border text-xs font-bold cursor-pointer ${
                          minute === preset.m
                            ? 'bg-blue-600 text-white border-blue-600'
                            : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                        }`}
                      >
                        {preset.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Fine Stepper Controls */}
                <div className="grid grid-cols-2 gap-3">
                  <div className="bg-slate-50 border border-slate-200 rounded-2xl p-3 flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-600">Jam</span>
                    <div className="flex gap-1.5">
                      <button
                        onClick={() => setHour((h) => (h === 1 ? 12 : h - 1))}
                        className="w-9 h-9 rounded-lg bg-white border border-slate-200 font-bold cursor-pointer"
                      >
                        -
                      </button>
                      <button
                        onClick={() => setHour((h) => (h === 12 ? 1 : h + 1))}
                        className="w-9 h-9 rounded-lg bg-white border border-slate-200 font-bold cursor-pointer"
                      >
                        +
                      </button>
                    </div>
                  </div>
                  <div className="bg-slate-50 border border-slate-200 rounded-2xl p-3 flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-600">Menit (±5)</span>
                    <div className="flex gap-1.5">
                      <button
                        onClick={() => setMinute((m) => (m - 5 + 60) % 60)}
                        className="w-9 h-9 rounded-lg bg-white border border-slate-200 font-bold cursor-pointer"
                      >
                        -
                      </button>
                      <button
                        onClick={() => setMinute((m) => (m + 5) % 60)}
                        className="w-9 h-9 rounded-lg bg-white border border-slate-200 font-bold cursor-pointer"
                      >
                        +
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div className="flex justify-end">
              <button
                onClick={() => setActiveTab('quiz')}
                className="px-6 py-3 rounded-xl bg-blue-600 text-white font-bold text-sm cursor-pointer"
              >
                Lanjut ke Kuis Baca Jam (8 Soal) ➡️
              </button>
            </div>
          </section>
        )}

        {/* TAB 2: QUIZ */}
        {activeTab === 'quiz' && (
          <section className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h2 className="text-2xl font-bold text-slate-900">
                  What Time Is It? ({quizIdx + 1}/{TIME_QUIZZES.length})
                </h2>
                <p className="text-sm text-slate-600">Perhatikan jarum jam lalu pilih kalimat yang tepat.</p>
              </div>
              <span className="text-sm font-bold bg-slate-100 px-4 py-2 rounded-xl tabular-nums">
                Benar: {quizCorrect} / 8
              </span>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
              <div className="lg:col-span-5 bg-slate-50 border border-slate-200 rounded-3xl p-6">
                <AnalogClockSVG hour={currentQuiz.hour} minute={currentQuiz.minute} />
              </div>

              <div className="lg:col-span-7 space-y-4">
                <h3 className="text-xl font-bold text-slate-900">{currentQuiz.prompt}</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {currentQuiz.options.map((opt) => {
                    const selected = currentQuizSelected === opt;
                    const isCorrectOpt = opt === currentQuiz.answer;
                    let cls = 'bg-white border-slate-200 hover:border-blue-400';
                    if (currentQuizChecked) {
                      if (isCorrectOpt) cls = 'bg-emerald-50 border-emerald-500 text-emerald-900';
                      else if (selected) cls = 'bg-rose-50 border-rose-500 text-rose-900';
                    }
                    return (
                      <button
                        key={opt}
                        onClick={() => handleQuizSelect(opt)}
                        className={`p-4 rounded-xl border-2 text-left font-bold text-sm cursor-pointer ${cls}`}
                      >
                        {opt}
                      </button>
                    );
                  })}
                </div>

                {currentQuizChecked && (
                  <div className="bg-blue-50 border border-blue-200 rounded-xl p-4 text-sm text-blue-950 font-medium">
                    {currentQuiz.explanationIdn}
                  </div>
                )}

                <div className="flex justify-between pt-2">
                  <button
                    onClick={() => setQuizIdx((i) => Math.max(0, i - 1))}
                    disabled={quizIdx === 0}
                    className="px-4 py-2 rounded-xl bg-slate-100 text-sm font-bold disabled:opacity-40 cursor-pointer"
                  >
                    ⬅️ Sebelumnya
                  </button>
                  {quizIdx < TIME_QUIZZES.length - 1 ? (
                    <button
                      onClick={() => setQuizIdx((i) => i + 1)}
                      className="px-4 py-2 rounded-xl bg-blue-600 text-white text-sm font-bold cursor-pointer"
                    >
                      Soal Berikutnya ➡️
                    </button>
                  ) : (
                    <button
                      onClick={() => setActiveTab('setclock')}
                      className="px-4 py-2 rounded-xl bg-emerald-600 text-white text-sm font-bold cursor-pointer"
                    >
                      Tantangan Putar Jarum Jam ➡️
                    </button>
                  )}
                </div>
              </div>
            </div>
          </section>
        )}

        {/* TAB 3: SET THE CLOCK CHALLENGE */}
        {activeTab === 'setclock' && (
          <section className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h2 className="text-2xl font-bold text-slate-900">
                  Atur Jam ke: &ldquo;{currentChallenge.label}&rdquo;
                </h2>
                <p className="text-sm text-slate-600">{currentChallenge.idn}</p>
              </div>
              <button
                onClick={() => speakText(`Set the clock to ${currentChallenge.label}`)}
                className="px-4 py-2 rounded-xl bg-blue-100 text-blue-900 text-xs font-bold cursor-pointer"
              >
                🔊 Dengar Soal
              </button>
            </div>

            <div className="flex flex-wrap gap-2">
              {CLOCK_CHALLENGES.map((c, idx) => (
                <button
                  key={c.id}
                  onClick={() => {
                    setChallengeIdx(idx);
                    setChFeedback(null);
                  }}
                  className={`px-3.5 py-2 rounded-xl text-xs font-bold border cursor-pointer ${
                    challengeIdx === idx
                      ? 'bg-blue-600 text-white border-blue-600'
                      : chSolved.includes(c.id)
                      ? 'bg-emerald-50 text-emerald-700 border-emerald-300'
                      : 'bg-slate-50 text-slate-600 border-slate-200'
                  }`}
                >
                  Soal {c.id} {chSolved.includes(c.id) ? '✓' : ''}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
              <div className="lg:col-span-6 bg-slate-50 border border-slate-200 rounded-3xl p-6">
                <AnalogClockSVG
                  hour={chHour}
                  minute={chMinute}
                  onPickHour={(h) => setChHour(h)}
                />
              </div>

              <div className="lg:col-span-6 space-y-4">
                <div className="bg-slate-900 text-white rounded-2xl p-5 flex items-center justify-between">
                  <span className="text-sm text-slate-300 font-bold">Jam yang kamu pasang:</span>
                  <span className="font-mono text-3xl font-bold tabular-nums text-blue-300">
                    {pad2(chHour)}:{pad2(chMinute)}
                  </span>
                </div>

                <div className="space-y-2">
                  <div className="text-xs font-bold text-slate-500">1. Pilih Jarum Pendek (Jam):</div>
                  <div className="grid grid-cols-6 gap-2">
                    {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map((h) => (
                      <button
                        key={h}
                        onClick={() => setChHour(h)}
                        className={`py-2 rounded-xl text-sm font-bold border cursor-pointer tabular-nums ${
                          chHour === h
                            ? 'bg-blue-600 text-white border-blue-600'
                            : 'bg-slate-50 text-slate-700 border-slate-200'
                        }`}
                      >
                        {h}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-2">
                  <div className="text-xs font-bold text-slate-500">2. Pilih Jarum Panjang (Menit):</div>
                  <div className="grid grid-cols-4 gap-2">
                    {[0, 15, 30, 45].map((m) => (
                      <button
                        key={m}
                        onClick={() => setChMinute(m)}
                        className={`py-2.5 rounded-xl text-sm font-bold border cursor-pointer tabular-nums ${
                          chMinute === m
                            ? 'bg-slate-900 text-white border-slate-900'
                            : 'bg-slate-50 text-slate-700 border-slate-200'
                        }`}
                      >
                        :{pad2(m)}
                      </button>
                    ))}
                  </div>
                </div>

                <button
                  onClick={handleCheckClockChallenge}
                  className="w-full py-3.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm cursor-pointer"
                >
                  Periksa Jarum Jam ✓
                </button>

                {chFeedback && (
                  <div
                    className={`rounded-xl p-4 border text-sm font-bold ${
                      chFeedback.startsWith('✓')
                        ? 'bg-emerald-50 border-emerald-300 text-emerald-900'
                        : 'bg-amber-50 border-amber-300 text-amber-900'
                    }`}
                  >
                    {chFeedback}
                  </div>
                )}
              </div>
            </div>
          </section>
        )}
      </div>
    </div>
  );
};

export default TellingTimeIsland;
