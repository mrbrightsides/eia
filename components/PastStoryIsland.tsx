import React, { useState, useEffect, useMemo } from 'react';
import { JournalEntry } from '../types';
import { safeSetItem } from '../services/storageService';

interface PastStoryIslandProps {
  onBack: () => void;
  addPoints: (amount: number, reason: string) => void;
  onWordLearned: (word: string) => void;
  onSave?: (entry: Omit<JournalEntry, 'id' | 'date'>) => void;
  onUnlockBadge?: (badgeId: string) => void;
  onMasteryUpdate?: (percent: number) => void;
}

type PastTab = 'lab' | 'mcq' | 'practice';
type SentencePolarity = 'positive' | 'negative' | 'question';

interface PastVerbOption {
  id: string;
  v1: string;
  v2: string;
  object: string;
  meaning: string;
  icon: string;
}

interface PastMcqItem {
  id: number;
  prompt: string;
  options: { label: string; value: string }[];
  answer: string;
  explanationIdn: string;
}

interface PastFillItem {
  id: number;
  mode: string;
  prompt: string;
  before: string;
  after: string;
  answer: string;
  choices: string[];
  explanationIdn: string;
}

const SUBJECTS = [
  { key: 'I', idn: 'Saya' },
  { key: 'You', idn: 'Kamu' },
  { key: 'She', idn: 'Dia (pr)' },
  { key: 'He', idn: 'Dia (lk)' },
  { key: 'We', idn: 'Kami' },
  { key: 'They', idn: 'Mereka' },
] as const;

const PAST_VERBS: PastVerbOption[] = [
  { id: 'play', v1: 'play', v2: 'played', object: 'football', meaning: 'bermain sepak bola', icon: '⚽' },
  { id: 'eat', v1: 'eat', v2: 'ate', object: 'fried rice', meaning: 'makan nasi goreng', icon: '🍛' },
  { id: 'go', v1: 'go', v2: 'went', object: 'to the zoo', meaning: 'pergi ke kebun binatang', icon: '🦁' },
  { id: 'watch', v1: 'watch', v2: 'watched', object: 'a movie', meaning: 'menonton film', icon: '🎬' },
  { id: 'drink', v1: 'drink', v2: 'drank', object: 'orange juice', meaning: 'minum jus jeruk', icon: '🍊' },
  { id: 'visit', v1: 'visit', v2: 'visited', object: 'grandma', meaning: 'mengunjungi nenek', icon: '🏡' },
];

const TIME_MARKERS = [
  { en: 'yesterday', idn: 'kemarin', example: 'I played games yesterday.' },
  { en: 'last night', idn: 'tadi malam', example: 'She watched TV last night.' },
  { en: 'last Sunday', idn: 'Minggu lalu', example: 'We went to the park last Sunday.' },
  { en: 'two days ago', idn: 'dua hari yang lalu', example: 'He visited Bali two days ago.' },
  { en: 'last week', idn: 'minggu lalu', example: 'They studied English last week.' },
];

const PAST_MCQS: PastMcqItem[] = [
  {
    id: 1,
    prompt: 'I did not ___ football yesterday.',
    options: [
      { label: 'A', value: 'played' },
      { label: 'B', value: 'play' },
      { label: 'C', value: 'playing' },
      { label: 'D', value: 'plays' },
    ],
    answer: 'play',
    explanationIdn: 'Setelah "did not" (didn\'t), kata kerja WAJIB kembali ke bentuk dasar (V1) → play.',
  },
  {
    id: 2,
    prompt: '___ you go to school yesterday?',
    options: [
      { label: 'A', value: 'Do' },
      { label: 'B', value: 'Does' },
      { label: 'C', value: 'Did' },
      { label: 'D', value: 'Are' },
    ],
    answer: 'Did',
    explanationIdn: 'Untuk menanyakan kejadian masa lalu ("yesterday"), kalimat tanya dimulai dengan "Did".',
  },
  {
    id: 3,
    prompt: 'She ___ eat breakfast this morning.',
    options: [
      { label: 'A', value: "didn't" },
      { label: 'B', value: "doesn't" },
      { label: 'C', value: "don't" },
      { label: 'D', value: "isn't" },
    ],
    answer: "didn't",
    explanationIdn: 'Untuk kalimat negatif bentuk lampau, gunakan "didn\'t" untuk semua subjek.',
  },
  {
    id: 4,
    prompt: 'Did he ___ the movie last night?',
    options: [
      { label: 'A', value: 'watched' },
      { label: 'B', value: 'watches' },
      { label: 'C', value: 'watching' },
      { label: 'D', value: 'watch' },
    ],
    answer: 'watch',
    explanationIdn: 'Karena sudah ada kata tanya "Did" di depan, kata kerjanya kembali ke V1 → watch.',
  },
  {
    id: 5,
    prompt: 'We ___ to the beach last Sunday.',
    options: [
      { label: 'A', value: 'go' },
      { label: 'B', value: 'went' },
      { label: 'C', value: 'goes' },
      { label: 'D', value: 'going' },
    ],
    answer: 'went',
    explanationIdn: 'Kalimat positif masa lalu ("last Sunday") menggunakan V2 dari go yaitu "went".',
  },
  {
    id: 6,
    prompt: 'Did they play basketball? — Yes, they ___.',
    options: [
      { label: 'A', value: 'do' },
      { label: 'B', value: 'did' },
      { label: 'C', value: 'are' },
      { label: 'D', value: 'played' },
    ],
    answer: 'did',
    explanationIdn: 'Pertanyaan "Did they ...?" dijawab singkat dengan "Yes, they did." atau "No, they didn\'t."',
  },
  {
    id: 7,
    prompt: 'My sister didn\'t ___ milk last night.',
    options: [
      { label: 'A', value: 'drank' },
      { label: 'B', value: 'drink' },
      { label: 'C', value: 'drinks' },
      { label: 'D', value: 'drinking' },
    ],
    answer: 'drink',
    explanationIdn: 'Setelah "didn\'t", kata kerja kembali ke V1 ("drink", bukan "drank").',
  },
  {
    id: 8,
    prompt: 'Two days ___, Budi visited his uncle.',
    options: [
      { label: 'A', value: 'yesterday' },
      { label: 'B', value: 'last' },
      { label: 'C', value: 'ago' },
      { label: 'D', value: 'tomorrow' },
    ],
    answer: 'ago',
    explanationIdn: '"Two days ago" artinya dua hari yang lalu (penanda waktu Past Tense).',
  },
  {
    id: 9,
    prompt: 'Which negative sentence is CORRECT?',
    options: [
      { label: 'A', value: "I didn't went home." },
      { label: 'B', value: "I didn't go home." },
      { label: 'C', value: "I not went home." },
      { label: 'D', value: "I doesn't go home." },
    ],
    answer: "I didn't go home.",
    explanationIdn: 'Rumus negatif Past Tense: Subject + didn\'t + V1 → "I didn\'t go home."',
  },
  {
    id: 10,
    prompt: 'Did Siti write a letter? — No, she ___.',
    options: [
      { label: 'A', value: "doesn't" },
      { label: 'B', value: "didn't" },
      { label: 'C', value: "wasn't" },
      { label: 'D', value: "don't" },
    ],
    answer: "didn't",
    explanationIdn: 'Jawaban singkat negatif untuk pertanyaan "Did Siti...?" adalah "No, she didn\'t."',
  },
  {
    id: 11,
    prompt: 'What did you ___ yesterday?',
    options: [
      { label: 'A', value: 'eat' },
      { label: 'B', value: 'ate' },
      { label: 'C', value: 'eats' },
      { label: 'D', value: 'eating' },
    ],
    answer: 'eat',
    explanationIdn: 'Karena ada "did" pada pertanyaan "What did you ...", verb kembali ke V1 → eat.',
  },
  {
    id: 12,
    prompt: 'Last night, I ___ very tired, so I slept early.',
    options: [
      { label: 'A', value: 'am' },
      { label: 'B', value: 'was' },
      { label: 'C', value: 'were' },
      { label: 'D', value: 'did' },
    ],
    answer: 'was',
    explanationIdn: 'Untuk kata sifat (tired) di masa lalu dengan subjek "I", to be lampaunya adalah "was".',
  },
];

const PAST_FILL_ITEMS: PastFillItem[] = [
  {
    id: 1,
    mode: 'Positif (V2)',
    prompt: 'Ubah ke Past Tense positif:',
    before: 'Yesterday, I ',
    after: ' a delicious cake. (eat)',
    answer: 'ate',
    choices: ['ate', 'eat'],
    explanationIdn: 'Kalimat positif masa lalu memakai V2 → ate.',
  },
  {
    id: 2,
    mode: 'Negatif (didn\'t + V1)',
    prompt: 'Lengkapi kalimat negatif:',
    before: "She didn't ",
    after: ' TV last night. (watch)',
    answer: 'watch',
    choices: ['watch', 'watched'],
    explanationIdn: 'Setelah didn\'t gunakan V1 → watch.',
  },
  {
    id: 3,
    mode: 'Tanya (Did + S + V1?)',
    prompt: 'Lengkapi kalimat tanya:',
    before: '',
    after: ' you visit grandma last Sunday?',
    answer: 'Did',
    choices: ['Did', 'Do'],
    explanationIdn: 'Kejadian "last Sunday" memakai kata tanya Did.',
  },
  {
    id: 4,
    mode: 'Tanya (Did + S + V1?)',
    prompt: 'Pilih kata kerja yang tepat:',
    before: 'Did they ',
    after: ' to the zoo? (go)',
    answer: 'go',
    choices: ['go', 'went'],
    explanationIdn: 'Sudah ada "Did" di depan, jadi gunakan V1 → go.',
  },
  {
    id: 5,
    mode: 'Positif (V2)',
    prompt: 'Pilih kata kerja V2:',
    before: 'Two days ago, Andi ',
    after: ' a letter. (write)',
    answer: 'wrote',
    choices: ['wrote', 'write'],
    explanationIdn: 'Kalimat positif masa lalu memakai V2 dari write → wrote.',
  },
  {
    id: 6,
    mode: 'Negatif (didn\'t + V1)',
    prompt: 'Lengkapi kalimat negatif:',
    before: 'We ',
    after: ' play games yesterday.',
    answer: "didn't",
    choices: ["didn't", "don't"],
    explanationIdn: '"Yesterday" menunjukkan masa lalu → didn\'t.',
  },
  {
    id: 7,
    mode: 'Negatif (didn\'t + V1)',
    prompt: 'Pilih bentuk kata kerja:',
    before: "My brother didn't ",
    after: ' coffee. (drink)',
    answer: 'drink',
    choices: ['drink', 'drank'],
    explanationIdn: 'Setelah didn\'t wajib V1 → drink.',
  },
  {
    id: 8,
    mode: 'Jawaban Singkat',
    prompt: 'Lengkapi jawaban:',
    before: 'Did you clean your room? — Yes, I ',
    after: '.',
    answer: 'did',
    choices: ['did', 'cleaned'],
    explanationIdn: 'Jawaban singkat untuk "Did you...?" adalah "Yes, I did."',
  },
];

function loadStorage<T>(key: string, fallback: T): T {
  try {
    const saved = localStorage.getItem(key);
    return saved ? (JSON.parse(saved) as T) : fallback;
  } catch {
    return fallback;
  }
}

const normalize = (v: string) => v.trim().toLowerCase().replace(/\s+/g, ' ');

export const PastStoryIsland: React.FC<PastStoryIslandProps> = ({
  onBack,
  addPoints,
  onWordLearned,
  onSave,
  onUnlockBadge,
  onMasteryUpdate,
}) => {
  const [activeTab, setActiveTab] = useState<PastTab>('lab');
  const [speechSlow, setSpeechSlow] = useState(false);

  // Interactive Transformer Lab
  const [subject, setSubject] = useState<string>('I');
  const [verbId, setVerbId] = useState<string>('play');
  const [polarity, setPolarity] = useState<SentencePolarity>('positive');
  const [timeExpr, setTimeExpr] = useState<string>('yesterday');

  // MCQ
  const [mcqIdx, setMcqIdx] = useState(0);
  const [mcqAnswers, setMcqAnswers] = useState<Record<number, string>>(() =>
    loadStorage('ps_mcq_answers', {})
  );
  const [mcqChecked, setMcqChecked] = useState<Record<number, boolean>>(() =>
    loadStorage('ps_mcq_checked', {})
  );

  // Fill
  const [fillAnswers, setFillAnswers] = useState<Record<number, string>>(() =>
    loadStorage('ps_fill_answers', {})
  );
  const [fillChecked, setFillChecked] = useState<Record<number, boolean>>(() =>
    loadStorage('ps_fill_checked', {})
  );

  // Weekend Story Builder
  const [storyMorning, setStoryMorning] = useState(() =>
    loadStorage('ps_story_morning', 'I woke up early and ate breakfast.')
  );
  const [storyActivity, setStoryActivity] = useState(() =>
    loadStorage('ps_story_activity', 'I played football with my friends.')
  );
  const [storyNegative, setStoryNegative] = useState(() =>
    loadStorage('ps_story_negative', "I didn't watch TV too long.")
  );
  const [storySavedMsg, setStorySavedMsg] = useState<string | null>(null);

  const [awarded, setAwarded] = useState<string[]>(() => loadStorage('ps_rewards', []));

  useEffect(() => {
    safeSetItem('ps_mcq_answers', JSON.stringify(mcqAnswers));
    safeSetItem('ps_mcq_checked', JSON.stringify(mcqChecked));
  }, [mcqAnswers, mcqChecked]);

  useEffect(() => {
    safeSetItem('ps_fill_answers', JSON.stringify(fillAnswers));
    safeSetItem('ps_fill_checked', JSON.stringify(fillChecked));
  }, [fillAnswers, fillChecked]);

  useEffect(() => {
    safeSetItem('ps_story_morning', JSON.stringify(storyMorning));
    safeSetItem('ps_story_activity', JSON.stringify(storyActivity));
    safeSetItem('ps_story_negative', JSON.stringify(storyNegative));
  }, [storyMorning, storyActivity, storyNegative]);

  useEffect(() => {
    safeSetItem('ps_rewards', JSON.stringify(awarded));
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
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = 'en-US';
      utterance.rate = speechSlow ? 0.72 : 0.95;
      const voices = window.speechSynthesis.getVoices();
      const preferred =
        voices.find((v) => v.lang.startsWith('en-US')) ||
        voices.find((v) => v.lang.startsWith('en'));
      if (preferred) utterance.voice = preferred;
      window.speechSynthesis.speak(utterance);
    } catch {
      // Ignore if SpeechSynthesis is unsupported
    }
  };

  const activeVerb = PAST_VERBS.find((v) => v.id === verbId) || PAST_VERBS[0];

  const generatedSentence = useMemo(() => {
    if (polarity === 'positive') {
      return `${subject} ${activeVerb.v2} ${activeVerb.object} ${timeExpr}.`;
    }
    if (polarity === 'negative') {
      return `${subject} didn't ${activeVerb.v1} ${activeVerb.object} ${timeExpr}.`;
    }
    return `Did ${subject === 'I' ? 'you' : subject.toLowerCase()} ${activeVerb.v1} ${activeVerb.object} ${timeExpr}?`;
  }, [subject, activeVerb, polarity, timeExpr]);

  const mcqCorrect = useMemo(
    () => PAST_MCQS.filter((q) => mcqChecked[q.id] && mcqAnswers[q.id] === q.answer).length,
    [mcqAnswers, mcqChecked]
  );

  const fillCorrect = useMemo(
    () =>
      PAST_FILL_ITEMS.filter(
        (q) => fillChecked[q.id] && normalize(fillAnswers[q.id] || '') === normalize(q.answer)
      ).length,
    [fillAnswers, fillChecked]
  );

  const storyDone =
    storyMorning.trim().length > 5 &&
    storyActivity.trim().length > 5 &&
    storyNegative.trim().length > 5
      ? 1
      : 0;

  const totalUnits = PAST_MCQS.length + PAST_FILL_ITEMS.length + 1;
  const masteryPct = Math.min(
    100,
    Math.round(((mcqCorrect + fillCorrect + storyDone) / totalUnits) * 100)
  );

  useEffect(() => {
    if (onMasteryUpdate) onMasteryUpdate(masteryPct);
    if (masteryPct >= 75 && onUnlockBadge) {
      onUnlockBadge('past_storyteller');
    }
  }, [masteryPct, onMasteryUpdate, onUnlockBadge]);

  const currentMcq = PAST_MCQS[mcqIdx];
  const currentMcqSelected = mcqAnswers[currentMcq.id] || '';
  const currentMcqChecked = !!mcqChecked[currentMcq.id];

  const handleSelectMcq = (id: number, value: string) => {
    const q = PAST_MCQS.find((m) => m.id === id);
    setMcqAnswers((prev) => ({ ...prev, [id]: value }));
    setMcqChecked((prev) => ({ ...prev, [id]: true }));
    if (q && value === q.answer) {
      grantOnce(`ps_mcq_${id}`, 10, `Hebat! ${q.answer} tepat! ⭐`);
    }
  };

  const handleSelectFill = (id: number, choice: string) => {
    const q = PAST_FILL_ITEMS.find((f) => f.id === id);
    setFillAnswers((prev) => ({ ...prev, [id]: choice }));
    setFillChecked((prev) => ({ ...prev, [id]: true }));
    if (q && normalize(choice) === normalize(q.answer)) {
      grantOnce(`ps_fill_${id}`, 10, `Tepat! ${choice} ✨`);
    }
  };

  const handleSaveWeekendStory = () => {
    if (!storyMorning.trim() || !storyActivity.trim() || !storyNegative.trim()) {
      setStorySavedMsg('Lengkapi ketiga bagian cerita akhir pekanmu dulu ya!');
      return;
    }
    const fullStory = `${storyMorning.trim()} ${storyActivity.trim()} ${storyNegative.trim()}`;
    onWordLearned('yesterday');
    onWordLearned("didn't");
    if (onSave) {
      onSave({
        type: 'story',
        english: fullStory,
        indonesian: 'Cerita Akhir Pekan (Simple Past Tense)',
        data: `data:image/svg+xml;utf8,${encodeURIComponent(
          `<svg xmlns="http://www.w3.org/2000/svg" width="400" height="400" viewBox="0 0 400 400"><rect width="400" height="400" rx="32" fill="#eef2ff"/><text x="200" y="130" text-anchor="middle" font-size="80">📖</text><text x="200" y="210" text-anchor="middle" font-family="sans-serif" font-weight="bold" font-size="24" fill="#312e81">PAST STORY ADVENTURE</text><text x="200" y="248" text-anchor="middle" font-family="sans-serif" font-size="16" fill="#4f46e5">My Weekend Story</text></svg>`
        )}`,
      });
    }
    grantOnce('ps_story', 35, 'Cerita Past Tense Disimpan! 📖');
    setStorySavedMsg('Ceritamu berhasil disimpan ke My Scrapbook! 📓');
  };

  return (
    <div className="min-h-screen bg-slate-50 pb-20">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 pt-6 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            onClick={onBack}
            className="px-4 py-2.5 rounded-xl bg-white border border-slate-200 text-indigo-700 font-bold text-sm hover:bg-indigo-50 cursor-pointer"
          >
            ⬅️ Back to Map
          </button>
          <button
            onClick={() => setSpeechSlow((s) => !s)}
            className={`px-4 py-2 rounded-xl text-xs font-bold border cursor-pointer ${
              speechSlow
                ? 'bg-indigo-600 text-white border-indigo-600'
                : 'bg-white text-slate-700 border-slate-200'
            }`}
          >
            🐢 Suara: {speechSlow ? 'Pelan' : 'Normal'}
          </button>
        </div>

        {/* Header */}
        <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div>
              <div className="text-xs font-bold text-indigo-600 mb-1">
                Simple Past Tense Lengkap · Positif, Negatif &amp; Tanya
              </div>
              <h1 className="text-3xl sm:text-4xl font-bold text-slate-900">
                📖 Past Story Adventure
              </h1>
              <p className="text-slate-600 mt-2 text-sm sm:text-base max-w-2xl">
                Lanjutan dari V1 &amp; V2! Pelajari cara membuat kalimat cerita masa lalu dengan{' '}
                <strong>V2</strong>, kalimat negatif <strong>didn&apos;t + V1</strong>, dan kalimat
                tanya <strong>Did ... + V1?</strong>
              </p>
            </div>

            <div className="bg-indigo-50 border border-indigo-200 rounded-2xl p-4 min-w-[200px]">
              <div className="flex items-center justify-between text-xs font-bold text-indigo-900 mb-1.5">
                <span>Progres Modul</span>
                <span className="tabular-nums">{masteryPct}%</span>
              </div>
              <div className="w-full h-3 bg-white rounded-full overflow-hidden border border-indigo-200">
                <div
                  className="h-full bg-indigo-600 transition-all duration-500"
                  style={{ width: `${masteryPct}%` }}
                />
              </div>
            </div>
          </div>

          <div className="flex flex-wrap gap-2 mt-6 pt-5 border-t border-slate-100">
            {[
              { id: 'lab' as const, label: '01. Rumus & Lab Kalimat' },
              { id: 'mcq' as const, label: `02. Kuis Pilihan Ganda (${mcqCorrect}/12)` },
              { id: 'practice' as const, label: `03. Isian & Cerita (${fillCorrect}/8)` },
            ].map((t) => (
              <button
                key={t.id}
                onClick={() => setActiveTab(t.id)}
                className={`px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold cursor-pointer whitespace-nowrap shrink-0 ${
                  activeTab === t.id
                    ? 'bg-indigo-600 text-white'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>

        {/* TAB 1: LAB & FORMULA */}
        {activeTab === 'lab' && (
          <div className="space-y-8">
            {/* Two-zone interactive transformer */}
            <section className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 space-y-6">
              <div>
                <h2 className="text-2xl font-bold text-slate-900">
                  Interactive Past Sentence Builder
                </h2>
                <p className="text-sm text-slate-600 mt-1">
                  Perhatikan aturan emasnya: hanya kalimat <strong>Positif</strong> yang memakai{' '}
                  <strong>V2</strong>. Jika ada <strong>did / didn&apos;t</strong>, kata kerja
                  kembali ke <strong>V1</strong>!
                </p>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
                {/* Interactive Stage */}
                <div className="lg:col-span-7 bg-slate-900 text-white rounded-3xl p-6 sm:p-8 flex flex-col justify-between gap-6">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-indigo-300">
                      {polarity === 'positive'
                        ? 'Positif: Subject + V2'
                        : polarity === 'negative'
                        ? "Negatif: Subject + didn't + V1"
                        : 'Tanya: Did + Subject + V1?'}
                    </span>
                    <span className="text-3xl">{activeVerb.icon}</span>
                  </div>

                  <div className="space-y-2">
                    <div className="text-2xl sm:text-3xl font-bold leading-snug">
                      {generatedSentence}
                    </div>
                    <p className="text-sm text-slate-300">
                      {polarity === 'positive'
                        ? `${SUBJECTS.find((s) => s.key === subject)?.idn} ${activeVerb.meaning} (${timeExpr}).`
                        : polarity === 'negative'
                        ? `${SUBJECTS.find((s) => s.key === subject)?.idn} TIDAK ${activeVerb.meaning} (${timeExpr}).`
                        : `Apakah ${subject === 'I' ? 'kamu' : SUBJECTS.find((s) => s.key === subject)?.idn?.toLowerCase()} ${activeVerb.meaning} (${timeExpr})?`}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-white/10">
                    <div className="text-xs text-amber-300 font-bold">
                      {polarity === 'positive'
                        ? `Kata kerja yang dipakai: V2 (${activeVerb.v2})`
                        : `Ada did/didn't → pakai V1 (${activeVerb.v1})!`}
                    </div>
                    <button
                      onClick={() => speakText(generatedSentence)}
                      className="px-4 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-xs cursor-pointer"
                    >
                      🔊 Dengarkan Kalimat
                    </button>
                  </div>
                </div>

                {/* Control Deck */}
                <div className="lg:col-span-5 bg-slate-50 border border-slate-200 rounded-3xl p-5 space-y-4">
                  <div>
                    <div className="text-xs font-bold text-slate-500 mb-2">1. Bentuk Kalimat</div>
                    <div className="grid grid-cols-3 gap-1.5 bg-slate-200/70 p-1 rounded-xl">
                      {[
                        { id: 'positive' as const, label: '+ Positif' },
                        { id: 'negative' as const, label: '- Negatif' },
                        { id: 'question' as const, label: '? Tanya' },
                      ].map((mode) => (
                        <button
                          key={mode.id}
                          onClick={() => setPolarity(mode.id)}
                          className={`py-2 rounded-lg text-xs font-bold cursor-pointer ${
                            polarity === mode.id
                              ? 'bg-white text-slate-900 shadow-sm'
                              : 'text-slate-600'
                          }`}
                        >
                          {mode.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <div className="text-xs font-bold text-slate-500 mb-2">2. Pilih Subjek</div>
                    <div className="flex flex-wrap gap-1.5">
                      {SUBJECTS.map((s) => (
                        <button
                          key={s.key}
                          onClick={() => setSubject(s.key)}
                          className={`px-3 py-1.5 rounded-lg text-xs font-bold border cursor-pointer ${
                            subject === s.key
                              ? 'bg-indigo-600 text-white border-indigo-600'
                              : 'bg-white text-slate-700 border-slate-200'
                          }`}
                        >
                          {s.key}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <div className="text-xs font-bold text-slate-500 mb-2">3. Pilih Kegiatan</div>
                    <div className="flex flex-wrap gap-1.5">
                      {PAST_VERBS.map((v) => (
                        <button
                          key={v.id}
                          onClick={() => setVerbId(v.id)}
                          className={`px-3 py-1.5 rounded-lg text-xs font-bold border cursor-pointer ${
                            verbId === v.id
                              ? 'bg-indigo-600 text-white border-indigo-600'
                              : 'bg-white text-slate-700 border-slate-200'
                          }`}
                        >
                          {v.icon} {v.v1} / {v.v2}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <div className="text-xs font-bold text-slate-500 mb-2">4. Waktu Lampau</div>
                    <div className="flex flex-wrap gap-1.5">
                      {TIME_MARKERS.map((t) => (
                        <button
                          key={t.en}
                          onClick={() => setTimeExpr(t.en)}
                          className={`px-2.5 py-1.5 rounded-lg text-xs font-bold border cursor-pointer ${
                            timeExpr === t.en
                              ? 'bg-slate-900 text-white border-slate-900'
                              : 'bg-white text-slate-700 border-slate-200'
                          }`}
                        >
                          {t.en}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </section>

            {/* Golden Formula Summary */}
            <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-2">
                <div className="text-xs font-bold text-emerald-700">1. Kalimat Positif (+)</div>
                <div className="text-lg font-bold text-slate-900">Subject + Verb 2</div>
                <p className="text-xs text-slate-600">
                  Contoh: <strong>She went</strong> to Bali yesterday.
                </p>
              </div>
              <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-2">
                <div className="text-xs font-bold text-rose-700">2. Kalimat Negatif (-)</div>
                <div className="text-lg font-bold text-slate-900">Subject + didn&apos;t + Verb 1</div>
                <p className="text-xs text-slate-600">
                  Contoh: <strong>She didn&apos;t go</strong> to Bali yesterday.
                </p>
              </div>
              <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-2">
                <div className="text-xs font-bold text-indigo-700">3. Kalimat Tanya (?)</div>
                <div className="text-lg font-bold text-slate-900">Did + Subject + Verb 1?</div>
                <p className="text-xs text-slate-600">
                  Jawab: <strong>Yes, she did.</strong> / <strong>No, she didn&apos;t.</strong>
                </p>
              </div>
            </section>

            <div className="flex justify-end">
              <button
                onClick={() => setActiveTab('mcq')}
                className="px-6 py-3 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-sm cursor-pointer"
              >
                Lanjut ke Kuis Pilihan Ganda (12 Soal) ➡️
              </button>
            </div>
          </div>
        )}

        {/* TAB 2: MCQ */}
        {activeTab === 'mcq' && (
          <section className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h2 className="text-2xl font-bold text-slate-900">
                  Kuis Past Tense (Positif, Negatif &amp; Tanya)
                </h2>
                <p className="text-sm text-slate-600">Pilih jawaban yang benar!</p>
              </div>
              <div className="text-sm font-bold text-slate-700 bg-slate-100 px-4 py-2 rounded-xl tabular-nums">
                Benar: {mcqCorrect} / {PAST_MCQS.length}
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              {PAST_MCQS.map((q, idx) => {
                const isChecked = mcqChecked[q.id];
                const isCorrect = isChecked && mcqAnswers[q.id] === q.answer;
                return (
                  <button
                    key={q.id}
                    onClick={() => setMcqIdx(idx)}
                    className={`w-10 h-10 rounded-xl font-bold text-sm tabular-nums border cursor-pointer ${
                      mcqIdx === idx
                        ? 'bg-indigo-600 text-white border-indigo-600'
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
                    Soal {currentMcq.id} dari {PAST_MCQS.length}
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
                  const selected = currentMcqSelected === opt.value;
                  const isCorrectOption = opt.value === currentMcq.answer;
                  let cls = 'bg-white border-slate-200 text-slate-800 hover:border-indigo-400';
                  if (currentMcqChecked) {
                    if (isCorrectOption) cls = 'bg-emerald-50 border-emerald-500 text-emerald-900';
                    else if (selected) cls = 'bg-rose-50 border-rose-500 text-rose-900';
                  }
                  return (
                    <button
                      key={opt.label}
                      onClick={() => handleSelectMcq(currentMcq.id, opt.value)}
                      className={`p-4 rounded-xl border-2 text-left font-bold flex items-center justify-between cursor-pointer ${cls}`}
                    >
                      <span>
                        <span className="inline-block w-7 text-slate-400">{opt.label}.</span>
                        {opt.value}
                      </span>
                      {currentMcqChecked && isCorrectOption && <span className="text-xs">✓ Benar</span>}
                      {currentMcqChecked && selected && !isCorrectOption && (
                        <span className="text-xs">✕ Salah</span>
                      )}
                    </button>
                  );
                })}
              </div>

              {currentMcqChecked && (
                <div
                  className={`rounded-xl p-4 border text-sm font-medium ${
                    currentMcqSelected === currentMcq.answer
                      ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                      : 'bg-amber-50 border-amber-200 text-amber-900'
                  }`}
                >
                  {currentMcq.explanationIdn}
                </div>
              )}

              <div className="flex justify-between pt-2">
                <button
                  onClick={() => setMcqIdx((i) => Math.max(0, i - 1))}
                  disabled={mcqIdx === 0}
                  className="px-5 py-2.5 rounded-xl bg-white border border-slate-200 text-sm font-bold disabled:opacity-40 cursor-pointer"
                >
                  ⬅️ Sebelumnya
                </button>
                {mcqIdx < PAST_MCQS.length - 1 ? (
                  <button
                    onClick={() => setMcqIdx((i) => i + 1)}
                    className="px-5 py-2.5 rounded-xl bg-indigo-600 text-white text-sm font-bold cursor-pointer"
                  >
                    Berikutnya ➡️
                  </button>
                ) : (
                  <button
                    onClick={() => setActiveTab('practice')}
                    className="px-5 py-2.5 rounded-xl bg-emerald-600 text-white text-sm font-bold cursor-pointer"
                  >
                    Lanjut ke Latihan &amp; Cerita ➡️
                  </button>
                )}
              </div>
            </div>
          </section>
        )}

        {/* TAB 3: FILL BLANKS & STORY */}
        {activeTab === 'practice' && (
          <div className="space-y-8">
            <section className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h2 className="text-2xl font-bold text-slate-900">
                    Lengkapi Kalimat Past Tense (8 Soal)
                  </h2>
                  <p className="text-sm text-slate-600">
                    Pilih kata yang tepat sesuai bentuk positif, negatif, atau tanya!
                  </p>
                </div>
                <span className="text-sm font-bold bg-slate-100 px-4 py-2 rounded-xl tabular-nums">
                  Benar: {fillCorrect} / 8
                </span>
              </div>

              <div className="space-y-3">
                {PAST_FILL_ITEMS.map((item) => {
                  const selected = fillAnswers[item.id] || '';
                  const isChecked = !!fillChecked[item.id];
                  const isCorrect = isChecked && normalize(selected) === normalize(item.answer);
                  return (
                    <div
                      key={item.id}
                      className={`rounded-2xl border p-4 sm:p-5 space-y-2 ${
                        isChecked
                          ? isCorrect
                            ? 'bg-emerald-50/60 border-emerald-300'
                            : 'bg-rose-50/60 border-rose-300'
                          : 'bg-slate-50 border-slate-200'
                      }`}
                    >
                      <div className="text-xs font-bold text-indigo-700">{item.mode}</div>
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div className="text-base sm:text-lg font-bold text-slate-900">
                          #{item.id} {item.before}
                          <span className="inline-block min-w-[75px] text-center px-2.5 py-0.5 mx-1 rounded-lg bg-white border border-slate-300 text-indigo-700">
                            {selected || '_____'}
                          </span>
                          {item.after}
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          {item.choices.map((c) => (
                            <button
                              key={c}
                              onClick={() => handleSelectFill(item.id, c)}
                              className={`px-4 py-2 rounded-xl text-sm font-bold border-2 cursor-pointer ${
                                selected === c
                                  ? isChecked
                                    ? c === item.answer
                                      ? 'bg-emerald-600 text-white border-emerald-600'
                                      : 'bg-rose-600 text-white border-rose-600'
                                    : 'bg-slate-900 text-white border-slate-900'
                                  : 'bg-white text-slate-800 border-slate-200 hover:border-indigo-400'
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

            {/* My Weekend Story */}
            <section className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 space-y-5">
              <div>
                <h2 className="text-2xl font-bold text-slate-900">
                  ✍️ My Weekend Story Builder
                </h2>
                <p className="text-sm text-slate-600">
                  Ceritakan akhir pekanmu dalam 3 kalimat pendek menggunakan V2 dan didn&apos;t!
                </p>
              </div>

              <div className="space-y-4">
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">
                    1. Pagi hari (pakai V2, contoh: I woke up early and ate fried rice.)
                  </label>
                  <input
                    type="text"
                    value={storyMorning}
                    onChange={(e) => setStoryMorning(e.target.value)}
                    className="w-full p-3.5 rounded-xl border border-slate-300 bg-slate-50 font-medium text-slate-900 outline-none focus:border-indigo-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">
                    2. Kegiatan seru (pakai V2, contoh: I went to the park / played football.)
                  </label>
                  <input
                    type="text"
                    value={storyActivity}
                    onChange={(e) => setStoryActivity(e.target.value)}
                    className="w-full p-3.5 rounded-xl border border-slate-300 bg-slate-50 font-medium text-slate-900 outline-none focus:border-indigo-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">
                    3. Yang tidak kamu lakukan (pakai didn&apos;t + V1)
                  </label>
                  <input
                    type="text"
                    value={storyNegative}
                    onChange={(e) => setStoryNegative(e.target.value)}
                    className="w-full p-3.5 rounded-xl border border-slate-300 bg-slate-50 font-medium text-slate-900 outline-none focus:border-indigo-500"
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <button
                  onClick={() => speakText(`${storyMorning} ${storyActivity} ${storyNegative}`)}
                  className="px-5 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-sm cursor-pointer"
                >
                  🔊 Dengarkan Ceritaku
                </button>
                <button
                  onClick={handleSaveWeekendStory}
                  className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-sm cursor-pointer"
                >
                  📓 Simpan ke Scrapbook (+35 ⭐)
                </button>
              </div>
              {storySavedMsg && (
                <div className="text-sm font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-xl p-3">
                  {storySavedMsg}
                </div>
              )}
            </section>
          </div>
        )}
      </div>
    </div>
  );
};

export default PastStoryIsland;
