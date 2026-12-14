import React, { useState, useEffect, useMemo } from 'react';
import { JournalEntry } from '../types';
import { safeSetItem } from '../services/storageService';

interface PrepositionParkIslandProps {
  onBack: () => void;
  addPoints: (amount: number, reason: string) => void;
  onWordLearned: (word: string) => void;
  onSave?: (entry: Omit<JournalEntry, 'id' | 'date'>) => void;
  onUnlockBadge?: (badgeId: string) => void;
  onMasteryUpdate?: (percent: number) => void;
}

type PrepKey = 'on' | 'in' | 'under' | 'next to' | 'behind' | 'in front of' | 'between';
type PrepTab = 'sandbox' | 'quiz' | 'mission';

interface PrepositionInfo {
  key: PrepKey;
  label: string;
  idn: string;
  sentence: string;
  idnSentence: string;
  catX: number;
  catY: number;
  behindTable?: boolean;
  insideBox?: boolean;
}

const PREPOSITIONS: PrepositionInfo[] = [
  {
    key: 'on',
    label: 'On',
    idn: 'Di atas (menempel)',
    sentence: 'The cat is ON the table.',
    idnSentence: 'Kucing itu ada di atas meja.',
    catX: 210,
    catY: 118,
  },
  {
    key: 'in',
    label: 'In',
    idn: 'Di dalam',
    sentence: 'The cat is IN the box.',
    idnSentence: 'Kucing itu ada di dalam kotak.',
    catX: 392,
    catY: 196,
    insideBox: true,
  },
  {
    key: 'under',
    label: 'Under',
    idn: 'Di bawah',
    sentence: 'The cat is UNDER the table.',
    idnSentence: 'Kucing itu ada di bawah meja.',
    catX: 210,
    catY: 222,
  },
  {
    key: 'next to',
    label: 'Next to',
    idn: 'Di sebelah',
    sentence: 'The cat is NEXT TO the box.',
    idnSentence: 'Kucing itu ada di sebelah kotak.',
    catX: 468,
    catY: 215,
  },
  {
    key: 'behind',
    label: 'Behind',
    idn: 'Di belakang',
    sentence: 'The cat is BEHIND the table.',
    idnSentence: 'Kucing itu ada di belakang meja.',
    catX: 235,
    catY: 146,
    behindTable: true,
  },
  {
    key: 'in front of',
    label: 'In front of',
    idn: 'Di depan',
    sentence: 'The cat is IN FRONT OF the box.',
    idnSentence: 'Kucing itu ada di depan kotak.',
    catX: 392,
    catY: 245,
  },
  {
    key: 'between',
    label: 'Between',
    idn: 'Di antara',
    sentence: 'The cat is BETWEEN the table and the box.',
    idnSentence: 'Kucing itu ada di antara meja dan kotak.',
    catX: 318,
    catY: 215,
  },
];

interface VisualQuizQuestion {
  id: number;
  prep: PrepKey;
  prompt: string;
  options: PrepKey[];
  explanationIdn: string;
}

const VISUAL_QUIZZES: VisualQuizQuestion[] = [
  {
    id: 1,
    prep: 'on',
    prompt: 'Where is the cat? The cat is ___ the table.',
    options: ['on', 'in', 'under', 'behind'],
    explanationIdn: 'Kucing duduk menempel di permukaan atas meja → ON.',
  },
  {
    id: 2,
    prep: 'in',
    prompt: 'Where is the cat? The cat is ___ the box.',
    options: ['on', 'in', 'next to', 'under'],
    explanationIdn: 'Kucing masuk ke bagian dalam kotak → IN.',
  },
  {
    id: 3,
    prep: 'under',
    prompt: 'Where is the cat? The cat is ___ the table.',
    options: ['behind', 'on', 'under', 'between'],
    explanationIdn: 'Kucing berada di bagian kolong/bawah meja → UNDER.',
  },
  {
    id: 4,
    prep: 'next to',
    prompt: 'Where is the cat? The cat is ___ the box.',
    options: ['next to', 'in', 'under', 'on'],
    explanationIdn: 'Kucing berdiri persis di samping/sebelah kotak → NEXT TO.',
  },
  {
    id: 5,
    prep: 'behind',
    prompt: 'Where is the cat? The cat is ___ the table.',
    options: ['in front of', 'behind', 'on', 'in'],
    explanationIdn: 'Kucing bersembunyi di sisi belakang meja → BEHIND.',
  },
  {
    id: 6,
    prep: 'in front of',
    prompt: 'Where is the cat? The cat is ___ the box.',
    options: ['behind', 'under', 'in front of', 'in'],
    explanationIdn: 'Kucing duduk di sisi depan kotak → IN FRONT OF.',
  },
  {
    id: 7,
    prep: 'between',
    prompt: 'Where is the cat? The cat is ___ the table and the box.',
    options: ['between', 'on', 'under', 'behind'],
    explanationIdn: 'Kucing berada di tengah-tengah di antara dua benda → BETWEEN.',
  },
  {
    id: 8,
    prep: 'under',
    prompt: 'The cat wants to hide ___ the table.',
    options: ['on', 'in', 'under', 'next to'],
    explanationIdn: 'Bersembunyi di bawah meja → UNDER.',
  },
];

const PLACEMENT_MISSIONS: { id: number; target: PrepKey; instruction: string; idn: string }[] = [
  { id: 1, target: 'on', instruction: 'Put the cat ON the table!', idn: 'Taruh kucing DI ATAS meja!' },
  { id: 2, target: 'in', instruction: 'Put the cat IN the box!', idn: 'Masukkan kucing KE DALAM kotak!' },
  { id: 3, target: 'under', instruction: 'Put the cat UNDER the table!', idn: 'Taruh kucing DI BAWAH meja!' },
  { id: 4, target: 'between', instruction: 'Put the cat BETWEEN the table and the box!', idn: 'Taruh kucing DI ANTARA meja dan kotak!' },
  { id: 5, target: 'behind', instruction: 'Hide the cat BEHIND the table!', idn: 'Sembunyikan kucing DI BELAKANG meja!' },
  { id: 6, target: 'next to', instruction: 'Put the cat NEXT TO the box!', idn: 'Taruh kucing DI SEBELAH kotak!' },
];

const RoomSceneSVG: React.FC<{
  activePrep: PrepKey;
  interactiveSpots?: boolean;
  onSpotClick?: (prep: PrepKey) => void;
}> = ({ activePrep, interactiveSpots = false, onSpotClick }) => {
  const info = PREPOSITIONS.find((p) => p.key === activePrep) || PREPOSITIONS[0];

  const renderCat = (x: number, y: number, clipHalf?: boolean) => (
    <g
      transform={`translate(${x}, ${y})`}
      style={{ transition: 'transform 300ms cubic-bezier(0.16, 1, 0.3, 1)' }}
    >
      {/* Shadow */}
      {!info.behindTable && !info.insideBox && (
        <ellipse cx="0" cy="24" rx="22" ry="6" fill="rgba(15,23,42,0.15)" />
      )}
      {/* Body */}
      <ellipse cx="0" cy={clipHalf ? 6 : 8} rx="20" ry={clipHalf ? 12 : 16} fill="#f97316" />
      {/* Head */}
      <circle cx="0" cy="-10" r="15" fill="#fb923c" />
      {/* Ears */}
      <polygon points="-13,-18 -6,-30 -1,-21" fill="#f97316" />
      <polygon points="13,-18 6,-30 1,-21" fill="#f97316" />
      {/* Eyes */}
      <circle cx="-5" cy="-11" r="2.3" fill="#0f172a" />
      <circle cx="5" cy="-11" r="2.3" fill="#0f172a" />
      {/* Nose & Whiskers */}
      <polygon points="-2,-7 2,-7 0,-4" fill="#be123c" />
      <path d="M -3 -4 Q 0 -1 3 -4" stroke="#0f172a" strokeWidth="1.5" fill="none" />
      {!clipHalf && (
        <path d="M 18 10 Q 30 0 26 -10" stroke="#ea580c" strokeWidth="5" strokeLinecap="round" fill="none" />
      )}
    </g>
  );

  return (
    <svg viewBox="0 0 540 280" className="w-full h-auto rounded-2xl bg-sky-50 border border-slate-200 select-none">
      {/* Wall & Floor */}
      <rect x="0" y="0" width="540" height="200" fill="#e0f2fe" />
      <rect x="0" y="200" width="540" height="80" fill="#fef3c7" />
      <line x1="0" y1="200" x2="540" y2="200" stroke="#cbd5e1" strokeWidth="2" />

      {/* Window decor */}
      <rect x="35" y="30" width="85" height="75" rx="8" fill="#bae6fd" stroke="#ffffff" strokeWidth="4" />
      <line x1="77.5" y1="30" x2="77.5" y2="105" stroke="#ffffff" strokeWidth="3" />
      <line x1="35" y1="67.5" x2="120" y2="67.5" stroke="#ffffff" strokeWidth="3" />

      {/* Cat BEHIND table renders before table */}
      {info.behindTable && renderCat(info.catX, info.catY, true)}

      {/* Wooden Table */}
      <g>
        <rect x="145" y="150" width="12" height="85" rx="3" fill="#92400e" />
        <rect x="263" y="150" width="12" height="85" rx="3" fill="#92400e" />
        <rect x="132" y="138" width="156" height="16" rx="5" fill="#b45309" />
      </g>

      {/* Cardboard Box (back wall) */}
      <g>
        <rect x="352" y="175" width="80" height="60" rx="4" fill="#d97706" />
        <polygon points="352,175 365,160 445,160 432,175" fill="#b45309" />
      </g>

      {/* Cat INSIDE box renders before box front */}
      {info.insideBox && renderCat(info.catX, info.catY, true)}

      {/* Cardboard Box front */}
      <rect x="352" y="185" width="80" height="50" rx="4" fill="#f59e0b" stroke="#b45309" strokeWidth="2" />
      <text x="392" y="216" textAnchor="middle" fontSize="13" fontWeight="bold" fill="#78350f">
        BOX
      </text>

      {/* Cat for all other positions renders in front */}
      {!info.behindTable && !info.insideBox && renderCat(info.catX, info.catY, false)}

      {/* Interactive clickable hotspots for Mission Tab */}
      {interactiveSpots &&
        PREPOSITIONS.filter((p) => p.key !== 'in front of').map((spot) => (
          <g
            key={spot.key}
            onClick={() => onSpotClick && onSpotClick(spot.key)}
            className="cursor-pointer group"
          >
            <circle
              cx={spot.catX}
              cy={spot.catY}
              r="24"
              fill="rgba(255,255,255,0.45)"
              stroke="#0284c7"
              strokeWidth="2"
              strokeDasharray="4 3"
            />
          </g>
        ))}
    </svg>
  );
};

function loadStorage<T>(key: string, fallback: T): T {
  try {
    const saved = localStorage.getItem(key);
    return saved ? (JSON.parse(saved) as T) : fallback;
  } catch {
    return fallback;
  }
}

export const PrepositionParkIsland: React.FC<PrepositionParkIslandProps> = ({
  onBack,
  addPoints,
  onWordLearned,
  onUnlockBadge,
  onMasteryUpdate,
}) => {
  const [activeTab, setActiveTab] = useState<PrepTab>('sandbox');
  const [selectedPrep, setSelectedPrep] = useState<PrepKey>('on');
  const [exploredPreps, setExploredPreps] = useState<PrepKey[]>(() =>
    loadStorage('pp_explored', ['on'])
  );

  // Quiz
  const [quizIdx, setQuizIdx] = useState(0);
  const [quizAnswers, setQuizAnswers] = useState<Record<number, string>>(() =>
    loadStorage('pp_quiz_answers', {})
  );
  const [quizChecked, setQuizChecked] = useState<Record<number, boolean>>(() =>
    loadStorage('pp_quiz_checked', {})
  );

  // Mission
  const [missionIdx, setMissionIdx] = useState(0);
  const [missionDone, setMissionDone] = useState<number[]>(() =>
    loadStorage('pp_mission_done', [])
  );
  const [missionFeedback, setMissionFeedback] = useState<string | null>(null);
  const [missionCatPrep, setMissionCatPrep] = useState<PrepKey>('on');

  const [awarded, setAwarded] = useState<string[]>(() => loadStorage('pp_rewards', []));

  useEffect(() => {
    safeSetItem('pp_explored', JSON.stringify(exploredPreps));
  }, [exploredPreps]);

  useEffect(() => {
    safeSetItem('pp_quiz_answers', JSON.stringify(quizAnswers));
    safeSetItem('pp_quiz_checked', JSON.stringify(quizChecked));
  }, [quizAnswers, quizChecked]);

  useEffect(() => {
    safeSetItem('pp_mission_done', JSON.stringify(missionDone));
  }, [missionDone]);

  useEffect(() => {
    safeSetItem('pp_rewards', JSON.stringify(awarded));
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
      // Ignore speech error
    }
  };

  const currentPrepInfo = PREPOSITIONS.find((p) => p.key === selectedPrep) || PREPOSITIONS[0];

  const handleChoosePrep = (p: PrepositionInfo) => {
    setSelectedPrep(p.key);
    speakText(p.sentence);
    if (!exploredPreps.includes(p.key)) {
      const next = [...exploredPreps, p.key];
      setExploredPreps(next);
      onWordLearned(p.label);
      addPoints(8, `Learned Preposition: ${p.label}! 📦`);
    }
  };

  const quizCorrect = useMemo(
    () => VISUAL_QUIZZES.filter((q) => quizChecked[q.id] && quizAnswers[q.id] === q.prep).length,
    [quizAnswers, quizChecked]
  );

  const totalUnits = PREPOSITIONS.length + VISUAL_QUIZZES.length + PLACEMENT_MISSIONS.length;
  const masteryPct = Math.min(
    100,
    Math.round(((exploredPreps.length + quizCorrect + missionDone.length) / totalUnits) * 100)
  );

  useEffect(() => {
    if (onMasteryUpdate) onMasteryUpdate(masteryPct);
    if (masteryPct >= 75 && onUnlockBadge) {
      onUnlockBadge('preposition_pro');
    }
  }, [masteryPct, onMasteryUpdate, onUnlockBadge]);

  const currentQuiz = VISUAL_QUIZZES[quizIdx];
  const currentQuizChecked = !!quizChecked[currentQuiz.id];
  const currentQuizSelected = quizAnswers[currentQuiz.id] || '';

  const handleQuizPick = (opt: PrepKey) => {
    setQuizAnswers((prev) => ({ ...prev, [currentQuiz.id]: opt }));
    setQuizChecked((prev) => ({ ...prev, [currentQuiz.id]: true }));
    if (opt === currentQuiz.prep) {
      grantOnce(`pp_q_${currentQuiz.id}`, 10, `Posisi tepat: ${opt.toUpperCase()}! 🐱`);
    }
  };

  const currentMission = PLACEMENT_MISSIONS[missionIdx];

  const handleMissionSpotClick = (spotPrep: PrepKey) => {
    setMissionCatPrep(spotPrep);
    if (spotPrep === currentMission.target) {
      setMissionFeedback(`✓ Hebat! Kucing sudah ada ${spotPrep.toUpperCase()}!`);
      speakText(`Good job! The cat is ${spotPrep}!`);
      if (!missionDone.includes(currentMission.id)) {
        setMissionDone((prev) => [...prev, currentMission.id]);
        grantOnce(`pp_m_${currentMission.id}`, 15, `Misi Posisi ${spotPrep.toUpperCase()}! 🎯`);
      }
    } else {
      setMissionFeedback(
        `Ups, itu posisi "${spotPrep.toUpperCase()}". Coba cari tempat untuk "${currentMission.target.toUpperCase()}"!`
      );
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 pb-20">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 pt-6 space-y-6">
        <div className="flex items-center justify-between gap-3">
          <button
            onClick={onBack}
            className="px-4 py-2.5 rounded-xl bg-white border border-slate-200 text-cyan-700 font-bold text-sm hover:bg-cyan-50 cursor-pointer"
          >
            ⬅️ Back to Map
          </button>
        </div>

        {/* Hero */}
        <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div>
              <div className="text-xs font-bold text-cyan-700 mb-1">
                Prepositions of Place · In, On, Under, Next to, Behind, Between
              </div>
              <h1 className="text-3xl sm:text-4xl font-bold text-slate-900">
                📦 Preposition Park
              </h1>
              <p className="text-slate-600 mt-2 text-sm sm:text-base max-w-2xl">
                Pindahkan kucing oren di ruangan interaktif untuk mengenal kata depan posisi benda
                dalam bahasa Inggris!
              </p>
            </div>

            <div className="bg-cyan-50 border border-cyan-200 rounded-2xl p-4 min-w-[200px]">
              <div className="flex items-center justify-between text-xs font-bold text-cyan-900 mb-1.5">
                <span>Progres Taman</span>
                <span className="tabular-nums">{masteryPct}%</span>
              </div>
              <div className="w-full h-3 bg-white rounded-full overflow-hidden border border-cyan-200">
                <div
                  className="h-full bg-cyan-600 transition-all duration-500"
                  style={{ width: `${masteryPct}%` }}
                />
              </div>
            </div>
          </div>

          <div className="flex flex-wrap gap-2 mt-6 pt-5 border-t border-slate-100">
            {[
              { id: 'sandbox' as const, label: `01. Ruangan Interaktif (${exploredPreps.length}/7)` },
              { id: 'quiz' as const, label: `02. Tebak Gambar (${quizCorrect}/8)` },
              { id: 'mission' as const, label: `03. Misi Pindahkan Kucing (${missionDone.length}/6)` },
            ].map((t) => (
              <button
                key={t.id}
                onClick={() => setActiveTab(t.id)}
                className={`px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold cursor-pointer whitespace-nowrap shrink-0 ${
                  activeTab === t.id
                    ? 'bg-cyan-600 text-white'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>

        {/* TAB 1: SANDBOX */}
        {activeTab === 'sandbox' && (
          <section className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
              <div className="lg:col-span-7 space-y-4">
                <RoomSceneSVG activePrep={selectedPrep} />
                <div className="bg-slate-900 text-white rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <div className="text-xs font-bold text-cyan-300">
                      {currentPrepInfo.label} = {currentPrepInfo.idn}
                    </div>
                    <div className="text-xl sm:text-2xl font-bold mt-0.5">
                      {currentPrepInfo.sentence}
                    </div>
                    <div className="text-xs text-slate-300 mt-1">{currentPrepInfo.idnSentence}</div>
                  </div>
                  <button
                    onClick={() => speakText(currentPrepInfo.sentence)}
                    className="px-4 py-2.5 rounded-xl bg-cyan-400 hover:bg-cyan-300 text-slate-950 font-bold text-xs cursor-pointer shrink-0"
                  >
                    🔊 Dengarkan
                  </button>
                </div>
              </div>

              <div className="lg:col-span-5 space-y-2.5">
                <div className="text-xs font-bold text-slate-500 mb-2">
                  Klik posisi untuk memindahkan kucing:
                </div>
                {PREPOSITIONS.map((p) => {
                  const active = selectedPrep === p.key;
                  const seen = exploredPreps.includes(p.key);
                  return (
                    <button
                      key={p.key}
                      onClick={() => handleChoosePrep(p)}
                      className={`w-full p-3.5 rounded-2xl border-2 text-left flex items-center justify-between gap-3 cursor-pointer transition-colors ${
                        active
                          ? 'bg-cyan-50 border-cyan-500 text-cyan-950'
                          : 'bg-slate-50 border-slate-200 hover:border-cyan-300'
                      }`}
                    >
                      <div>
                        <div className="font-bold text-base text-slate-900">{p.label}</div>
                        <div className="text-xs text-slate-600">{p.idn}</div>
                      </div>
                      <span className="text-xs font-bold text-cyan-700">
                        {seen ? '✓ Dipelajari' : '🔊 Coba'}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex justify-end">
              <button
                onClick={() => setActiveTab('quiz')}
                className="px-6 py-3 rounded-xl bg-cyan-600 text-white font-bold text-sm cursor-pointer"
              >
                Lanjut ke Tebak Gambar (8 Soal) ➡️
              </button>
            </div>
          </section>
        )}

        {/* TAB 2: VISUAL QUIZ */}
        {activeTab === 'quiz' && (
          <section className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h2 className="text-2xl font-bold text-slate-900">
                  Tebak Posisi Kucing! ({quizIdx + 1}/{VISUAL_QUIZZES.length})
                </h2>
                <p className="text-sm text-slate-600">Lihat gambar, lalu pilih preposisi yang tepat.</p>
              </div>
              <span className="text-sm font-bold bg-slate-100 px-4 py-2 rounded-xl tabular-nums">
                Benar: {quizCorrect} / 8
              </span>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              <div className="lg:col-span-7">
                <RoomSceneSVG activePrep={currentQuiz.prep} />
              </div>

              <div className="lg:col-span-5 space-y-4">
                <div className="bg-slate-50 border border-slate-200 rounded-2xl p-5">
                  <div className="text-xs font-bold text-slate-500 mb-1">
                    Soal #{currentQuiz.id}
                  </div>
                  <h3 className="text-xl font-bold text-slate-900">{currentQuiz.prompt}</h3>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  {currentQuiz.options.map((opt) => {
                    const selected = currentQuizSelected === opt;
                    const isCorrectOpt = opt === currentQuiz.prep;
                    let cls = 'bg-white border-slate-200 hover:border-cyan-400';
                    if (currentQuizChecked) {
                      if (isCorrectOpt) cls = 'bg-emerald-50 border-emerald-500 text-emerald-900';
                      else if (selected) cls = 'bg-rose-50 border-rose-500 text-rose-900';
                    }
                    return (
                      <button
                        key={opt}
                        onClick={() => handleQuizPick(opt)}
                        className={`p-4 rounded-xl border-2 font-bold text-base uppercase cursor-pointer ${cls}`}
                      >
                        {opt}
                      </button>
                    );
                  })}
                </div>

                {currentQuizChecked && (
                  <div className="bg-cyan-50 border border-cyan-200 rounded-xl p-4 text-sm text-cyan-950 font-medium">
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
                  {quizIdx < VISUAL_QUIZZES.length - 1 ? (
                    <button
                      onClick={() => setQuizIdx((i) => i + 1)}
                      className="px-4 py-2 rounded-xl bg-cyan-600 text-white text-sm font-bold cursor-pointer"
                    >
                      Soal Berikutnya ➡️
                    </button>
                  ) : (
                    <button
                      onClick={() => setActiveTab('mission')}
                      className="px-4 py-2 rounded-xl bg-emerald-600 text-white text-sm font-bold cursor-pointer"
                    >
                      Misi Pindahkan Kucing ➡️
                    </button>
                  )}
                </div>
              </div>
            </div>
          </section>
        )}

        {/* TAB 3: INTERACTIVE SPOT MISSION */}
        {activeTab === 'mission' && (
          <section className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h2 className="text-2xl font-bold text-slate-900">
                  Misi {missionIdx + 1}: {currentMission.instruction}
                </h2>
                <p className="text-sm text-slate-600">
                  {currentMission.idn} — Klik lingkaran biru putus-putus pada gambar!
                </p>
              </div>
              <button
                onClick={() => speakText(currentMission.instruction)}
                className="px-4 py-2 rounded-xl bg-cyan-100 text-cyan-900 text-xs font-bold cursor-pointer"
              >
                🔊 Dengar Perintah
              </button>
            </div>

            <div className="flex flex-wrap gap-2">
              {PLACEMENT_MISSIONS.map((m, idx) => (
                <button
                  key={m.id}
                  onClick={() => {
                    setMissionIdx(idx);
                    setMissionFeedback(null);
                  }}
                  className={`px-3.5 py-2 rounded-xl text-xs font-bold border cursor-pointer ${
                    missionIdx === idx
                      ? 'bg-cyan-600 text-white border-cyan-600'
                      : missionDone.includes(m.id)
                      ? 'bg-emerald-50 text-emerald-700 border-emerald-300'
                      : 'bg-slate-50 text-slate-600 border-slate-200'
                  }`}
                >
                  Misi {m.id} {missionDone.includes(m.id) ? '✓' : ''}
                </button>
              ))}
            </div>

            <RoomSceneSVG
              activePrep={missionCatPrep}
              interactiveSpots
              onSpotClick={handleMissionSpotClick}
            />

            {missionFeedback && (
              <div
                className={`rounded-2xl p-4 border text-sm font-bold ${
                  missionFeedback.startsWith('✓')
                    ? 'bg-emerald-50 border-emerald-300 text-emerald-900'
                    : 'bg-amber-50 border-amber-300 text-amber-900'
                }`}
              >
                {missionFeedback}
              </div>
            )}
          </section>
        )}
      </div>
    </div>
  );
};

export default PrepositionParkIsland;
