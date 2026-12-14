import React, { useState, useEffect, useMemo } from 'react';
import { JournalEntry } from '../types';
import { safeSetItem } from '../services/storageService';

interface ComparisonKingdomIslandProps {
  onBack: () => void;
  addPoints: (amount: number, reason: string) => void;
  onWordLearned: (word: string) => void;
  onSave?: (entry: Omit<JournalEntry, 'id' | 'date'>) => void;
  onUnlockBadge?: (badgeId: string) => void;
  onMasteryUpdate?: (percent: number) => void;
}

type CompareTab = 'arena' | 'mcq' | 'blanks';
type MetricKey = 'height' | 'speed' | 'size';

interface AnimalStat {
  id: string;
  name: string;
  idn: string;
  icon: string;
  heightScore: number;
  heightLabel: string;
  speedScore: number;
  speedLabel: string;
  sizeScore: number;
  sizeLabel: string;
}

const ANIMALS: AnimalStat[] = [
  {
    id: 'giraffe',
    name: 'Giraffe',
    idn: 'Jerapah',
    icon: '🦒',
    heightScore: 95,
    heightLabel: '5.5 m',
    speedScore: 60,
    speedLabel: '55 km/h',
    sizeScore: 80,
    sizeLabel: 'Besar',
  },
  {
    id: 'elephant',
    name: 'Elephant',
    idn: 'Gajah',
    icon: '🐘',
    heightScore: 75,
    heightLabel: '3.3 m',
    speedScore: 45,
    speedLabel: '40 km/h',
    sizeScore: 98,
    sizeLabel: 'Sangat Besar',
  },
  {
    id: 'cheetah',
    name: 'Cheetah',
    idn: 'Citah',
    icon: '🐆',
    heightScore: 35,
    heightLabel: '0.9 m',
    speedScore: 98,
    speedLabel: '110 km/h',
    sizeScore: 52,
    sizeLabel: 'Sedang',
  },
  {
    id: 'rabbit',
    name: 'Rabbit',
    idn: 'Kelinci',
    icon: '🐇',
    heightScore: 18,
    heightLabel: '0.3 m',
    speedScore: 52,
    speedLabel: '48 km/h',
    sizeScore: 20,
    sizeLabel: 'Kecil',
  },
  {
    id: 'turtle',
    name: 'Turtle',
    idn: 'Kura-kura',
    icon: '🐢',
    heightScore: 12,
    heightLabel: '0.2 m',
    speedScore: 10,
    speedLabel: '1 km/h',
    sizeScore: 22,
    sizeLabel: 'Kecil',
  },
];

const COMPARE_RULES = [
  {
    title: 'Kata Sifat Pendek (+er / +est)',
    example: 'Tall → Taller → The Tallest',
    desc: 'Untuk kata sifat 1 suku kata: tambahkan -er (lebih) dan -est (paling).',
  },
  {
    title: 'Huruf Ganda (CVC)',
    example: 'Big → Bigger → The Biggest',
    desc: 'Huruf konsonan terakhir digandakan sebelum -er / -est.',
  },
  {
    title: 'Berakhiran -y (y → ier / iest)',
    example: 'Happy → Happier → The Happiest',
    desc: 'Huruf y diubah menjadi i sebelum -er atau -est.',
  },
  {
    title: 'Kata Sifat Panjang (more / most)',
    example: 'Beautiful → More beautiful → The most beautiful',
    desc: 'Untuk kata sifat panjang (2+ suku kata), pakai more (lebih) dan the most (paling).',
  },
];

interface CompareMcq {
  id: number;
  prompt: string;
  options: string[];
  answer: string;
  explanationIdn: string;
}

const COMPARE_MCQS: CompareMcq[] = [
  {
    id: 1,
    prompt: 'A giraffe is ___ than an elephant.',
    options: ['tall', 'taller', 'tallest', 'more tall'],
    answer: 'taller',
    explanationIdn: 'Membandingkan 2 hewan dengan kata "than" menggunakan Comparative → taller.',
  },
  {
    id: 2,
    prompt: 'The cheetah is the ___ land animal.',
    options: ['fast', 'faster', 'fastest', 'more fast'],
    answer: 'fastest',
    explanationIdn: 'Ada kata "the" untuk menyatakan paling cepat (Superlative) → fastest.',
  },
  {
    id: 3,
    prompt: 'An elephant is ___ than a rabbit.',
    options: ['big', 'biger', 'bigger', 'biggest'],
    answer: 'bigger',
    explanationIdn: '"Big" menggandakan huruf g menjadi → bigger.',
  },
  {
    id: 4,
    prompt: 'A turtle is ___ than a cheetah.',
    options: ['slow', 'slower', 'slowest', 'more slow'],
    answer: 'slower',
    explanationIdn: 'Perbandingan 2 hewan ("than") → slower.',
  },
  {
    id: 5,
    prompt: 'This flower is ___ beautiful than that one.',
    options: ['more', 'most', 'er', 'very'],
    answer: 'more',
    explanationIdn: '"Beautiful" adalah kata sifat panjang, jadi memakai → more beautiful.',
  },
  {
    id: 6,
    prompt: 'Mount Everest is the ___ mountain in the world.',
    options: ['high', 'higher', 'highest', 'more high'],
    answer: 'highest',
    explanationIdn: 'Menyatakan paling tinggi di dunia ("the ...") → highest.',
  },
  {
    id: 7,
    prompt: 'Today, Budi looks ___ than yesterday.',
    options: ['happy', 'happyer', 'happier', 'happiest'],
    answer: 'happier',
    explanationIdn: 'Akhiran -y berubah menjadi -ier → happier.',
  },
  {
    id: 8,
    prompt: 'Math is the ___ interesting subject for me.',
    options: ['more', 'most', 'much', 'est'],
    answer: 'most',
    explanationIdn: '"The ... interesting" memakai Superlative kata panjang → the most interesting.',
  },
];

interface CompareBlank {
  id: number;
  before: string;
  hint: string;
  after: string;
  answer: string;
  choices: string[];
  explanationIdn: string;
}

const COMPARE_BLANKS: CompareBlank[] = [
  { id: 1, before: 'A lion is ', hint: 'fast', after: ' than a turtle.', answer: 'faster', choices: ['faster', 'fastest'], explanationIdn: 'Ada kata "than" → Comparative: faster.' },
  { id: 2, before: 'The whale is the ', hint: 'big', after: ' animal in the sea.', answer: 'biggest', choices: ['biggest', 'bigger'], explanationIdn: 'Ada kata "the" → Superlative: biggest.' },
  { id: 3, before: 'My bag is ', hint: 'heavy', after: ' than yours.', answer: 'heavier', choices: ['heavier', 'heavyer'], explanationIdn: 'heavy → y berubah jadi i + er → heavier.' },
  { id: 4, before: 'This story is ', hint: 'interesting', after: ' than that comic.', answer: 'more interesting', choices: ['more interesting', 'interestinger'], explanationIdn: 'Kata panjang → more interesting.' },
  { id: 5, before: 'Who is the ', hint: 'tall', after: ' student in your class?', answer: 'tallest', choices: ['tallest', 'taller'], explanationIdn: 'Paling tinggi di kelas ("the ...") → tallest.' },
  { id: 6, before: 'An ice cream is ', hint: 'cold', after: ' than hot tea.', answer: 'colder', choices: ['colder', 'coldest'], explanationIdn: 'Membandingkan 2 benda ("than") → colder.' },
];

function loadStorage<T>(key: string, fallback: T): T {
  try {
    const saved = localStorage.getItem(key);
    return saved ? (JSON.parse(saved) as T) : fallback;
  } catch {
    return fallback;
  }
}

export const ComparisonKingdomIsland: React.FC<ComparisonKingdomIslandProps> = ({
  onBack,
  addPoints,
  onWordLearned,
  onUnlockBadge,
  onMasteryUpdate,
}) => {
  const [activeTab, setActiveTab] = useState<CompareTab>('arena');
  const [animalAId, setAnimalAId] = useState('giraffe');
  const [animalBId, setAnimalBId] = useState('elephant');
  const [metric, setMetric] = useState<MetricKey>('height');

  // MCQ
  const [mcqIdx, setMcqIdx] = useState(0);
  const [mcqAnswers, setMcqAnswers] = useState<Record<number, string>>(() =>
    loadStorage('ck_mcq_answers', {})
  );
  const [mcqChecked, setMcqChecked] = useState<Record<number, boolean>>(() =>
    loadStorage('ck_mcq_checked', {})
  );

  // Blanks
  const [blankAnswers, setBlankAnswers] = useState<Record<number, string>>(() =>
    loadStorage('ck_blank_answers', {})
  );
  const [blankChecked, setBlankChecked] = useState<Record<number, boolean>>(() =>
    loadStorage('ck_blank_checked', {})
  );

  const [awarded, setAwarded] = useState<string[]>(() => loadStorage('ck_rewards', []));

  useEffect(() => {
    safeSetItem('ck_mcq_answers', JSON.stringify(mcqAnswers));
    safeSetItem('ck_mcq_checked', JSON.stringify(mcqChecked));
  }, [mcqAnswers, mcqChecked]);

  useEffect(() => {
    safeSetItem('ck_blank_answers', JSON.stringify(blankAnswers));
    safeSetItem('ck_blank_checked', JSON.stringify(blankChecked));
  }, [blankAnswers, blankChecked]);

  useEffect(() => {
    safeSetItem('ck_rewards', JSON.stringify(awarded));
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

  const animalA = ANIMALS.find((a) => a.id === animalAId) || ANIMALS[0];
  const animalB = ANIMALS.find((a) => a.id === animalBId) || ANIMALS[1];

  const comparisonResult = useMemo(() => {
    const getScore = (a: AnimalStat) =>
      metric === 'height' ? a.heightScore : metric === 'speed' ? a.speedScore : a.sizeScore;
    const scoreA = getScore(animalA);
    const scoreB = getScore(animalB);

    const adjHigh = metric === 'height' ? 'taller' : metric === 'speed' ? 'faster' : 'bigger';
    const adjLow = metric === 'height' ? 'shorter' : metric === 'speed' ? 'slower' : 'smaller';
    const superHigh = metric === 'height' ? 'tallest' : metric === 'speed' ? 'fastest' : 'biggest';

    const champion = [...ANIMALS].sort((x, y) => getScore(y) - getScore(x))[0];

    if (animalA.id === animalB.id) {
      return {
        sentence: `The ${animalA.name} is as ${metric === 'height' ? 'tall' : metric === 'speed' ? 'fast' : 'big'} as itself!`,
        idn: `Pilih 2 hewan berbeda untuk membandingkan!`,
        championSentence: `The ${champion.name} is the ${superHigh} animal!`,
        scoreA,
        scoreB,
      };
    }

    const sentence =
      scoreA >= scoreB
        ? `The ${animalA.name} is ${adjHigh} than the ${animalB.name}.`
        : `The ${animalA.name} is ${adjLow} than the ${animalB.name}.`;

    const idn =
      scoreA >= scoreB
        ? `${animalA.idn} lebih ${metric === 'height' ? 'tinggi' : metric === 'speed' ? 'cepat' : 'besar'} daripada ${animalB.idn}.`
        : `${animalA.idn} lebih ${metric === 'height' ? 'pendek' : metric === 'speed' ? 'lambat' : 'kecil'} daripada ${animalB.idn}.`;

    return {
      sentence,
      idn,
      championSentence: `The ${champion.name} is the ${superHigh} animal in the kingdom!`,
      scoreA,
      scoreB,
    };
  }, [animalA, animalB, metric]);

  const mcqCorrect = useMemo(
    () => COMPARE_MCQS.filter((q) => mcqChecked[q.id] && mcqAnswers[q.id] === q.answer).length,
    [mcqAnswers, mcqChecked]
  );

  const blankCorrect = useMemo(
    () => COMPARE_BLANKS.filter((q) => blankChecked[q.id] && blankAnswers[q.id] === q.answer).length,
    [blankAnswers, blankChecked]
  );

  const totalUnits = COMPARE_MCQS.length + COMPARE_BLANKS.length;
  const masteryPct = Math.min(100, Math.round(((mcqCorrect + blankCorrect) / totalUnits) * 100));

  useEffect(() => {
    if (onMasteryUpdate) onMasteryUpdate(masteryPct);
    if (masteryPct >= 75 && onUnlockBadge) {
      onUnlockBadge('comparison_king');
    }
  }, [masteryPct, onMasteryUpdate, onUnlockBadge]);

  const currentMcq = COMPARE_MCQS[mcqIdx];
  const currentMcqChecked = !!mcqChecked[currentMcq.id];
  const currentMcqSelected = mcqAnswers[currentMcq.id] || '';

  const handleSelectMcq = (opt: string) => {
    setMcqAnswers((prev) => ({ ...prev, [currentMcq.id]: opt }));
    setMcqChecked((prev) => ({ ...prev, [currentMcq.id]: true }));
    if (opt === currentMcq.answer) {
      onWordLearned(opt);
      grantOnce(`ck_q_${currentMcq.id}`, 10, `Tepat! ${opt} ⭐`);
    }
  };

  const handleSelectBlank = (id: number, choice: string) => {
    const q = COMPARE_BLANKS.find((b) => b.id === id);
    setBlankAnswers((prev) => ({ ...prev, [id]: choice }));
    setBlankChecked((prev) => ({ ...prev, [id]: true }));
    if (q && choice === q.answer) {
      grantOnce(`ck_b_${id}`, 10, `Benar! ${choice} ✨`);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 pb-20">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 pt-6 space-y-6">
        <div className="flex items-center justify-between gap-3">
          <button
            onClick={onBack}
            className="px-4 py-2.5 rounded-xl bg-white border border-slate-200 text-amber-700 font-bold text-sm hover:bg-amber-50 cursor-pointer"
          >
            ⬅️ Back to Map
          </button>
        </div>

        {/* Hero */}
        <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div>
              <div className="text-xs font-bold text-amber-700 mb-1">
                Comparative &amp; Superlative · -er / -est &amp; more / most
              </div>
              <h1 className="text-3xl sm:text-4xl font-bold text-slate-900">
                🦁 Comparison Kingdom
              </h1>
              <p className="text-slate-600 mt-2 text-sm sm:text-base max-w-2xl">
                Bandingkan tinggi, kecepatan, dan ukuran hewan-hewan kerajaan untuk menguasai{' '}
                <strong>Comparative (-er / more)</strong> dan <strong>Superlative (-est / most)</strong>!
              </p>
            </div>

            <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 min-w-[200px]">
              <div className="flex items-center justify-between text-xs font-bold text-amber-900 mb-1.5">
                <span>Progres Kerajaan</span>
                <span className="tabular-nums">{masteryPct}%</span>
              </div>
              <div className="w-full h-3 bg-white rounded-full overflow-hidden border border-amber-200">
                <div
                  className="h-full bg-amber-500 transition-all duration-500"
                  style={{ width: `${masteryPct}%` }}
                />
              </div>
            </div>
          </div>

          <div className="flex flex-wrap gap-2 mt-6 pt-5 border-t border-slate-100">
            {[
              { id: 'arena' as const, label: '01. Arena Perbandingan' },
              { id: 'mcq' as const, label: `02. Pilihan Ganda (${mcqCorrect}/8)` },
              { id: 'blanks' as const, label: `03. Isian Kalimat (${blankCorrect}/6)` },
            ].map((t) => (
              <button
                key={t.id}
                onClick={() => setActiveTab(t.id)}
                className={`px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold cursor-pointer whitespace-nowrap shrink-0 ${
                  activeTab === t.id
                    ? 'bg-amber-600 text-white'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>

        {/* TAB 1: ARENA & RULES */}
        {activeTab === 'arena' && (
          <div className="space-y-8">
            <section className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h2 className="text-2xl font-bold text-slate-900">Animal Comparison Lab</h2>
                  <p className="text-sm text-slate-600">Pilih metrik dan 2 hewan untuk dibandingkan!</p>
                </div>

                <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-xl">
                  {[
                    { key: 'height' as const, label: '📏 Tinggi' },
                    { key: 'speed' as const, label: '⚡ Kecepatan' },
                    { key: 'size' as const, label: '🐘 Ukuran' },
                  ].map((m) => (
                    <button
                      key={m.key}
                      onClick={() => setMetric(m.key)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                        metric === m.key
                          ? 'bg-white text-slate-900 shadow-sm'
                          : 'text-slate-600'
                      }`}
                    >
                      {m.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Selectors */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 space-y-2">
                  <div className="text-xs font-bold text-slate-500">Hewan 1:</div>
                  <div className="flex flex-wrap gap-2">
                    {ANIMALS.map((a) => (
                      <button
                        key={a.id}
                        onClick={() => setAnimalAId(a.id)}
                        className={`px-3 py-2 rounded-xl text-xs font-bold border cursor-pointer ${
                          animalAId === a.id
                            ? 'bg-amber-600 text-white border-amber-600'
                            : 'bg-white text-slate-700 border-slate-200'
                        }`}
                      >
                        {a.icon} {a.name}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 space-y-2">
                  <div className="text-xs font-bold text-slate-500">Hewan 2:</div>
                  <div className="flex flex-wrap gap-2">
                    {ANIMALS.map((a) => (
                      <button
                        key={a.id}
                        onClick={() => setAnimalBId(a.id)}
                        className={`px-3 py-2 rounded-xl text-xs font-bold border cursor-pointer ${
                          animalBId === a.id
                            ? 'bg-slate-900 text-white border-slate-900'
                            : 'bg-white text-slate-700 border-slate-200'
                        }`}
                      >
                        {a.icon} {a.name}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Visual Bars + Result */}
              <div className="bg-slate-900 text-white rounded-3xl p-6 sm:p-8 space-y-5">
                <div className="space-y-4">
                  <div className="space-y-1.5">
                    <div className="flex justify-between text-sm font-bold">
                      <span>
                        {animalA.icon} {animalA.name}
                      </span>
                      <span className="tabular-nums text-amber-300">
                        {metric === 'height'
                          ? animalA.heightLabel
                          : metric === 'speed'
                          ? animalA.speedLabel
                          : animalA.sizeLabel}
                      </span>
                    </div>
                    <div className="w-full h-4 bg-white/10 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-amber-400 transition-all duration-300"
                        style={{ width: `${comparisonResult.scoreA}%` }}
                      />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <div className="flex justify-between text-sm font-bold">
                      <span>
                        {animalB.icon} {animalB.name}
                      </span>
                      <span className="tabular-nums text-sky-300">
                        {metric === 'height'
                          ? animalB.heightLabel
                          : metric === 'speed'
                          ? animalB.speedLabel
                          : animalB.sizeLabel}
                      </span>
                    </div>
                    <div className="w-full h-4 bg-white/10 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-sky-400 transition-all duration-300"
                        style={{ width: `${comparisonResult.scoreB}%` }}
                      />
                    </div>
                  </div>
                </div>

                <div className="pt-4 border-t border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <div className="text-xs font-bold text-amber-300">Comparative:</div>
                    <div className="text-xl sm:text-2xl font-bold">{comparisonResult.sentence}</div>
                    <div className="text-xs text-slate-300 mt-1">{comparisonResult.idn}</div>
                    <div className="text-xs font-bold text-emerald-300 mt-2">
                      Superlative: {comparisonResult.championSentence}
                    </div>
                  </div>
                  <button
                    onClick={() =>
                      speakText(`${comparisonResult.sentence} ${comparisonResult.championSentence}`)
                    }
                    className="px-4 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-xs cursor-pointer shrink-0"
                  >
                    🔊 Dengarkan
                  </button>
                </div>
              </div>
            </section>

            {/* Rules Grid */}
            <section className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 space-y-4">
              <h2 className="text-xl font-bold text-slate-900">4 Aturan Perubahan Kata Sifat</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {COMPARE_RULES.map((r) => (
                  <div key={r.title} className="bg-slate-50 border border-slate-200 rounded-2xl p-5 space-y-1.5">
                    <div className="font-bold text-amber-800 text-sm">{r.title}</div>
                    <div className="font-bold text-slate-900 text-base">{r.example}</div>
                    <p className="text-xs text-slate-600">{r.desc}</p>
                  </div>
                ))}
              </div>

              <div className="flex justify-end pt-2">
                <button
                  onClick={() => setActiveTab('mcq')}
                  className="px-6 py-3 rounded-xl bg-amber-600 text-white font-bold text-sm cursor-pointer"
                >
                  Lanjut ke Pilihan Ganda (8 Soal) ➡️
                </button>
              </div>
            </section>
          </div>
        )}

        {/* TAB 2: MCQ */}
        {activeTab === 'mcq' && (
          <section className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h2 className="text-2xl font-bold text-slate-900">
                  Kuis Comparative &amp; Superlative
                </h2>
                <p className="text-sm text-slate-600">Pilih bentuk kata sifat yang tepat!</p>
              </div>
              <span className="text-sm font-bold bg-slate-100 px-4 py-2 rounded-xl tabular-nums">
                Benar: {mcqCorrect} / {COMPARE_MCQS.length}
              </span>
            </div>

            <div className="flex flex-wrap gap-2">
              {COMPARE_MCQS.map((q, idx) => {
                const isChecked = mcqChecked[q.id];
                const isCorrect = isChecked && mcqAnswers[q.id] === q.answer;
                return (
                  <button
                    key={q.id}
                    onClick={() => setMcqIdx(idx)}
                    className={`w-10 h-10 rounded-xl font-bold text-sm tabular-nums border cursor-pointer ${
                      mcqIdx === idx
                        ? 'bg-amber-600 text-white border-amber-600'
                        : isChecked
                        ? isCorrect
                          ? 'bg-emerald-50 text-emerald-700 border-emerald-300'
                          : 'bg-rose-50 text-rose-700 border-rose-300'
                        : 'bg-slate-50 text-slate-600 border-slate-200'
                    }`}
                  >
                    {q.id}
                  </button>
                );
              })}
            </div>

            <div className="bg-slate-50 rounded-2xl border border-slate-200 p-6 space-y-5">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <div className="text-xs font-bold text-slate-500 mb-1 tabular-nums">
                    Soal {currentMcq.id} dari {COMPARE_MCQS.length}
                  </div>
                  <h3 className="text-2xl font-bold text-slate-900">{currentMcq.prompt}</h3>
                </div>
                <button
                  onClick={() => speakText(currentMcq.prompt.replace('___', 'blank'))}
                  className="px-3 py-2 rounded-xl bg-white border border-slate-200 text-xs font-bold cursor-pointer shrink-0"
                >
                  🔊 Baca
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {currentMcq.options.map((opt) => {
                  const selected = currentMcqSelected === opt;
                  const isCorrectOpt = opt === currentMcq.answer;
                  let cls = 'bg-white border-slate-200 hover:border-amber-400';
                  if (currentMcqChecked) {
                    if (isCorrectOpt) cls = 'bg-emerald-50 border-emerald-500 text-emerald-900';
                    else if (selected) cls = 'bg-rose-50 border-rose-500 text-rose-900';
                  }
                  return (
                    <button
                      key={opt}
                      onClick={() => handleSelectMcq(opt)}
                      className={`p-4 rounded-xl border-2 text-left font-bold cursor-pointer ${cls}`}
                    >
                      {opt}
                    </button>
                  );
                })}
              </div>

              {currentMcqChecked && (
                <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 text-sm font-medium text-amber-950">
                  {currentMcq.explanationIdn}
                </div>
              )}

              <div className="flex justify-between pt-2">
                <button
                  onClick={() => setMcqIdx((i) => Math.max(0, i - 1))}
                  disabled={mcqIdx === 0}
                  className="px-4 py-2 rounded-xl bg-white border border-slate-200 text-sm font-bold disabled:opacity-40 cursor-pointer"
                >
                  ⬅️ Sebelumnya
                </button>
                {mcqIdx < COMPARE_MCQS.length - 1 ? (
                  <button
                    onClick={() => setMcqIdx((i) => i + 1)}
                    className="px-4 py-2 rounded-xl bg-amber-600 text-white text-sm font-bold cursor-pointer"
                  >
                    Berikutnya ➡️
                  </button>
                ) : (
                  <button
                    onClick={() => setActiveTab('blanks')}
                    className="px-4 py-2 rounded-xl bg-emerald-600 text-white text-sm font-bold cursor-pointer"
                  >
                    Lanjut ke Isian Kalimat ➡️
                  </button>
                )}
              </div>
            </div>
          </section>
        )}

        {/* TAB 3: BLANKS */}
        {activeTab === 'blanks' && (
          <section className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h2 className="text-2xl font-bold text-slate-900">
                  Lengkapi Kalimat Perbandingan (6 Soal)
                </h2>
                <p className="text-sm text-slate-600">Pilih bentuk Comparative atau Superlative yang tepat!</p>
              </div>
              <span className="text-sm font-bold bg-slate-100 px-4 py-2 rounded-xl tabular-nums">
                Benar: {blankCorrect} / {COMPARE_BLANKS.length}
              </span>
            </div>

            <div className="space-y-3">
              {COMPARE_BLANKS.map((item) => {
                const selected = blankAnswers[item.id] || '';
                const isChecked = !!blankChecked[item.id];
                const isCorrect = isChecked && selected === item.answer;
                return (
                  <div
                    key={item.id}
                    className={`rounded-2xl border p-5 space-y-2 ${
                      isChecked
                        ? isCorrect
                          ? 'bg-emerald-50/60 border-emerald-300'
                          : 'bg-rose-50/60 border-rose-300'
                        : 'bg-slate-50 border-slate-200'
                    }`}
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="text-base sm:text-lg font-bold text-slate-900">
                        #{item.id} {item.before}
                        <span className="inline-block min-w-[90px] text-center px-3 py-0.5 mx-1 rounded-lg bg-white border border-slate-300 text-amber-700">
                          {selected || `(${item.hint})`}
                        </span>
                        {item.after}
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        {item.choices.map((c) => (
                          <button
                            key={c}
                            onClick={() => handleSelectBlank(item.id, c)}
                            className={`px-4 py-2 rounded-xl text-sm font-bold border-2 cursor-pointer ${
                              selected === c
                                ? isChecked
                                  ? c === item.answer
                                    ? 'bg-emerald-600 text-white border-emerald-600'
                                    : 'bg-rose-600 text-white border-rose-600'
                                  : 'bg-slate-900 text-white border-slate-900'
                                : 'bg-white text-slate-800 border-slate-200 hover:border-amber-400'
                            }`}
                          >
                            {c}
                          </button>
                        ))}
                      </div>
                    </div>
                    {isChecked && (
                      <div className="text-xs font-medium text-slate-700">
                        {item.explanationIdn}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </section>
        )}
      </div>
    </div>
  );
};

export default ComparisonKingdomIsland;
