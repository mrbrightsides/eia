import React, { useState, useEffect, useMemo } from 'react';
import { JournalEntry } from '../types';
import { safeSetItem } from '../services/storageService';

interface CanHeroIslandProps {
  onBack: () => void;
  addPoints: (amount: number, reason: string) => void;
  onWordLearned: (word: string) => void;
  onSave?: (entry: Omit<JournalEntry, 'id' | 'date'>) => void;
  onUnlockBadge?: (badgeId: string) => void;
  onMasteryUpdate?: (percent: number) => void;
}

type HeroTab = 'lab' | 'mcq' | 'practice';

type AbilityKey = 'fly' | 'swim' | 'jump_high' | 'run_fast' | 'climb_trees' | 'speak_english';

interface HeroCharacter {
  id: string;
  name: string;
  idn: string;
  article: string;
  icon: string;
  abilities: Record<AbilityKey, boolean>;
}

interface AbilityMeta {
  key: AbilityKey;
  v1: string;
  idn: string;
  icon: string;
}

const ABILITIES: AbilityMeta[] = [
  { key: 'fly', v1: 'fly', idn: 'terbang', icon: '🕊️' },
  { key: 'swim', v1: 'swim', idn: 'berenang', icon: '🏊' },
  { key: 'jump_high', v1: 'jump high', idn: 'melompat tinggi', icon: '🦘' },
  { key: 'run_fast', v1: 'run fast', idn: 'berlari cepat', icon: '💨' },
  { key: 'climb_trees', v1: 'climb trees', idn: 'memanjat pohon', icon: '🌳' },
  { key: 'speak_english', v1: 'speak English', idn: 'berbicara bahasa Inggris', icon: '🗣️' },
];

const CHARACTERS: HeroCharacter[] = [
  {
    id: 'bird',
    name: 'Bird',
    idn: 'Burung',
    article: 'A bird',
    icon: '🐦',
    abilities: {
      fly: true,
      swim: false,
      jump_high: false,
      run_fast: false,
      climb_trees: false,
      speak_english: false,
    },
  },
  {
    id: 'fish',
    name: 'Fish',
    idn: 'Ikan',
    article: 'A fish',
    icon: '🐟',
    abilities: {
      fly: false,
      swim: true,
      jump_high: false,
      run_fast: false,
      climb_trees: false,
      speak_english: false,
    },
  },
  {
    id: 'rabbit',
    name: 'Rabbit',
    idn: 'Kelinci',
    article: 'A rabbit',
    icon: '🐰',
    abilities: {
      fly: false,
      swim: false,
      jump_high: true,
      run_fast: true,
      climb_trees: false,
      speak_english: false,
    },
  },
  {
    id: 'turtle',
    name: 'Turtle',
    idn: 'Kura-kura',
    article: 'A turtle',
    icon: '🐢',
    abilities: {
      fly: false,
      swim: true,
      jump_high: false,
      run_fast: false,
      climb_trees: false,
      speak_english: false,
    },
  },
  {
    id: 'monkey',
    name: 'Monkey',
    idn: 'Monyet',
    article: 'A monkey',
    icon: '🐒',
    abilities: {
      fly: false,
      swim: false,
      jump_high: true,
      run_fast: true,
      climb_trees: true,
      speak_english: false,
    },
  },
  {
    id: 'kid',
    name: 'Super Kid',
    idn: 'Anak Hebat',
    article: 'A super kid',
    icon: '🦸',
    abilities: {
      fly: false,
      swim: true,
      jump_high: true,
      run_fast: true,
      climb_trees: false,
      speak_english: true,
    },
  },
];

const PERMISSION_CARDS = [
  {
    id: 'toilet',
    icon: '🚻',
    question: 'Can I go to the bathroom, please?',
    questionIdn: 'Bolehkah saya pergi ke kamar mandi?',
    reply: 'Yes, you can. Please wash your hands!',
    replyIdn: 'Ya, boleh. Jangan lupa cuci tangan ya!',
  },
  {
    id: 'water',
    icon: '💧',
    question: 'Can I drink some water?',
    questionIdn: 'Bolehkah saya minum air?',
    reply: 'Sure, you can drink now.',
    replyIdn: 'Tentu, kamu boleh minum sekarang.',
  },
  {
    id: 'pencil',
    icon: '✏️',
    question: 'Can I borrow your pencil?',
    questionIdn: 'Bolehkah saya meminjam pensilmu?',
    reply: 'Yes, you can. Here you go!',
    replyIdn: 'Ya, boleh. Ini dia!',
  },
  {
    id: 'window',
    icon: '🪟',
    question: 'Can I open the window?',
    questionIdn: 'Bolehkah saya membuka jendela?',
    reply: 'Yes, you can. It is warm inside.',
    replyIdn: 'Ya, boleh. Di dalam agak panas.',
  },
  {
    id: 'play',
    icon: '🎮',
    question: 'Can I play games before homework?',
    questionIdn: 'Bolehkah saya main game sebelum PR?',
    reply: "No, you can't. Finish your homework first!",
    replyIdn: 'Tidak boleh. Selesaikan PR-mu dulu ya!',
  },
  {
    id: 'help',
    icon: '🤝',
    question: 'Can I help you carry the books?',
    questionIdn: 'Bolehkah saya membantumu membawa buku?',
    reply: 'Yes, please! Thank you so much.',
    replyIdn: 'Ya, silakan! Terima kasih banyak.',
  },
];

interface CanMcqItem {
  id: number;
  prompt: string;
  options: string[];
  answer: string;
  explanationIdn: string;
}

const CAN_MCQS: CanMcqItem[] = [
  {
    id: 1,
    prompt: 'A bird ___ fly high in the sky.',
    options: ['can', "can't", 'cans', 'is can'],
    answer: 'can',
    explanationIdn: 'Burung bisa terbang, dan kata kerja modal "can" tidak pernah ditambah -s.',
  },
  {
    id: 2,
    prompt: 'A fish ___ walk on the street.',
    options: ['can', "can't", 'cannot to', 'does can'],
    answer: "can't",
    explanationIdn: "Ikan tidak bisa berjalan di jalan, jadi pakai bentuk negatif can't (cannot).",
  },
  {
    id: 3,
    prompt: 'She can ___ English very well.',
    options: ['speaks', 'speaking', 'speak', 'spoke'],
    answer: 'speak',
    explanationIdn: 'Setelah "can" atau "can\'t", kata kerja WAJIB memakai bentuk dasar (V1) → speak.',
  },
  {
    id: 4,
    prompt: '___ you swim in the pool?',
    options: ['Do', 'Are', 'Can', 'Does'],
    answer: 'Can',
    explanationIdn: 'Untuk menanyakan kemampuan, gunakan "Can + Subject + V1?".',
  },
  {
    id: 5,
    prompt: 'Teacher: "Can you ride a bike?" — Budi: "Yes, ___."',
    options: ['I do', 'I am', 'I can', "I can't"],
    answer: 'I can',
    explanationIdn: 'Jika pertanyaan diawali "Can you...?", jawaban positifnya adalah "Yes, I can."',
  },
  {
    id: 6,
    prompt: 'It can jump high and has long ears, but it can\'t fly. What animal is it?',
    options: ['Turtle', 'Rabbit', 'Fish', 'Bird'],
    answer: 'Rabbit',
    explanationIdn: 'Kelinci (Rabbit) bisa melompat tinggi, bertelinga panjang, dan tidak bisa terbang.',
  },
  {
    id: 7,
    prompt: 'A turtle walks slowly. It ___ run fast.',
    options: ['can', "can't", 'cans', 'is'],
    answer: "can't",
    explanationIdn: "Kura-kura berjalan lambat, jadi ia tidak bisa berlari cepat (can't run fast).",
  },
  {
    id: 8,
    prompt: 'You forgot your eraser. What do you say politely to your friend?',
    options: [
      'Can I borrow your eraser?',
      'You can eraser me?',
      'Can I borrowing eraser?',
      'I can eraser please?',
    ],
    answer: 'Can I borrow your eraser?',
    explanationIdn: 'Ungkapan izin meminjam yang benar adalah "Can I + V1 ...?" → Can I borrow your eraser?',
  },
  {
    id: 9,
    prompt: 'My little brother is only 1 year old. He ___ read a storybook yet.',
    options: ['can', "can't", 'is can', 'cans'],
    answer: "can't",
    explanationIdn: "Anak usia 1 tahun belum bisa membaca buku cerita, jadi pakai can't.",
  },
  {
    id: 10,
    prompt: 'Monkeys ___ climb tall trees easily.',
    options: ['can', "can't", 'are can', 'canning'],
    answer: 'can',
    explanationIdn: 'Monyet bisa memanjat pohon tinggi dengan mudah → can.',
  },
];

interface CanFillItem {
  id: number;
  promptIdn: string;
  before: string;
  after: string;
  answer: string;
  choices: string[];
  explanationIdn: string;
}

const CAN_FILLS: CanFillItem[] = [
  {
    id: 1,
    promptIdn: 'Lumba-lumba bisa berenang dengan cepat.',
    before: 'A dolphin',
    after: 'swim fast.',
    answer: 'can',
    choices: ['can', "can't"],
    explanationIdn: 'Lumba-lumba memang pandai berenang → can.',
  },
  {
    id: 2,
    promptIdn: 'Gajah terlalu berat, ia tidak bisa terbang.',
    before: 'An elephant',
    after: 'fly.',
    answer: "can't",
    choices: ['can', "can't"],
    explanationIdn: "Gajah tidak bisa terbang → can't.",
  },
  {
    id: 3,
    promptIdn: 'Setelah "can", gunakan kata kerja bentuk dasar (V1).',
    before: 'Dina can',
    after: 'delicious fried rice.',
    answer: 'cook',
    choices: ['cook', 'cooks', 'cooking'],
    explanationIdn: 'Rumus: Subject + can + V1 → cook.',
  },
  {
    id: 4,
    promptIdn: 'Membuat kalimat tanya kemampuan.',
    before: '',
    after: 'your sister play the piano?',
    answer: 'Can',
    choices: ['Can', 'Does', 'Is'],
    explanationIdn: 'Gunakan "Can" di awal kalimat untuk bertanya apakah seseorang bisa melakukan sesuatu.',
  },
  {
    id: 5,
    promptIdn: 'Meminta izin ke toilet di kelas.',
    before: 'Can I',
    after: 'to the bathroom, Miss?',
    answer: 'go',
    choices: ['go', 'goes', 'going'],
    explanationIdn: 'Setelah "Can I", pakai kata kerja dasar V1 → go.',
  },
  {
    id: 6,
    promptIdn: 'Menjawab "Tidak" untuk pertanyaan "Can you drive a car?"',
    before: 'No, I',
    after: '.',
    answer: "can't",
    choices: ['can', "can't", "don't"],
    explanationIdn: 'Jawaban singkat negatif dari pertanyaan "Can you...?" adalah "No, I can\'t."',
  },
  {
    id: 7,
    promptIdn: 'Burung pinguin tidak bisa terbang walaupun punya sayap.',
    before: 'Penguins have wings, but they',
    after: 'fly.',
    answer: "can't",
    choices: ['can', "can't"],
    explanationIdn: "Ada kata 'but' (tetapi), menunjukkan hal yang tidak bisa dilakukan penguin → can't.",
  },
  {
    id: 8,
    promptIdn: 'Saya bisa menggambar dinosaurus yang keren!',
    before: 'I can',
    after: 'a cool dinosaur!',
    answer: 'draw',
    choices: ['draw', 'draws', 'drew'],
    explanationIdn: 'Setelah "can", pakai bentuk dasar V1 → draw.',
  },
];

const HERO_SKILLS = [
  { id: 'bike', en: 'ride a bike', idn: 'naik sepeda', icon: '🚲' },
  { id: 'swim', en: 'swim', idn: 'berenang', icon: '🏊' },
  { id: 'cook', en: 'cook noodles', idn: 'memasak mi', icon: '🍜' },
  { id: 'football', en: 'play football', idn: 'main sepak bola', icon: '⚽' },
  { id: 'draw', en: 'draw animals', idn: 'menggambar hewan', icon: '🎨' },
  { id: 'sing', en: 'sing English songs', idn: 'menyanyi lagu Inggris', icon: '🎤' },
];

const loadJson = <T,>(key: string, fallback: T): T => {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
};

export const CanHeroIsland: React.FC<CanHeroIslandProps> = ({
  onBack,
  addPoints,
  onWordLearned,
  onSave,
  onUnlockBadge,
  onMasteryUpdate,
}) => {
  const [activeTab, setActiveTab] = useState<HeroTab>('lab');
  const [speechSlow, setSpeechSlow] = useState(false);

  // Tab 1 interactive state
  const [selectedCharId, setSelectedCharId] = useState<string>('bird');
  const [selectedAbilityKey, setSelectedAbilityKey] = useState<AbilityKey>('fly');
  const [selectedPermId, setSelectedPermId] = useState<string>('toilet');

  // Tab 2 MCQ state
  const [mcqAnswers, setMcqAnswers] = useState<Record<number, string>>(() =>
    loadJson('ch_mcq', {})
  );

  // Tab 3 Fill & Survey state
  const [fillInputs, setFillInputs] = useState<Record<number, string>>(() =>
    loadJson('ch_fill_inputs', {})
  );
  const [fillChecked, setFillChecked] = useState<Record<number, boolean>>(() =>
    loadJson('ch_fill_checked', {})
  );
  const [mySkills, setMySkills] = useState<Record<string, boolean>>(() =>
    loadJson('ch_my_skills', {
      bike: true,
      swim: false,
      cook: true,
      football: true,
      draw: true,
      sing: true,
    })
  );
  const [dreamPower, setDreamPower] = useState<string>(() =>
    localStorage.getItem('ch_dream') || 'speak English everywhere'
  );
  const [heroSaved, setHeroSaved] = useState<boolean>(() =>
    localStorage.getItem('ch_hero_saved') === 'true'
  );
  const [heroMsg, setHeroMsg] = useState('');

  const [rewarded, setRewarded] = useState<Record<string, boolean>>(() =>
    loadJson('ch_rewarded', {})
  );

  useEffect(() => {
    safeSetItem('ch_mcq', JSON.stringify(mcqAnswers));
  }, [mcqAnswers]);

  useEffect(() => {
    safeSetItem('ch_fill_inputs', JSON.stringify(fillInputs));
  }, [fillInputs]);

  useEffect(() => {
    safeSetItem('ch_fill_checked', JSON.stringify(fillChecked));
  }, [fillChecked]);

  useEffect(() => {
    safeSetItem('ch_my_skills', JSON.stringify(mySkills));
  }, [mySkills]);

  useEffect(() => {
    safeSetItem('ch_dream', dreamPower);
  }, [dreamPower]);

  useEffect(() => {
    safeSetItem('ch_hero_saved', heroSaved ? 'true' : 'false');
  }, [heroSaved]);

  useEffect(() => {
    safeSetItem('ch_rewarded', JSON.stringify(rewarded));
  }, [rewarded]);

  const speakText = (text: string) => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = 'en-US';
    u.rate = speechSlow ? 0.72 : 0.95;
    window.speechSynthesis.speak(u);
  };

  const grantOnce = (key: string, pts: number, reason: string) => {
    if (rewarded[key]) return;
    setRewarded((prev) => ({ ...prev, [key]: true }));
    addPoints(pts, reason);
  };

  const activeChar = CHARACTERS.find((c) => c.id === selectedCharId) || CHARACTERS[0];
  const activeAbility = ABILITIES.find((a) => a.key === selectedAbilityKey) || ABILITIES[0];
  const canDoIt = activeChar.abilities[activeAbility.key];
  const generatedAbilitySentence = canDoIt
    ? `${activeChar.article} can ${activeAbility.v1}.`
    : `${activeChar.article} can't ${activeAbility.v1}.`;
  const generatedAbilityIdn = canDoIt
    ? `${activeChar.idn} BISA ${activeAbility.idn}.`
    : `${activeChar.idn} TIDAK BISA ${activeAbility.idn}.`;

  const activePerm =
    PERMISSION_CARDS.find((p) => p.id === selectedPermId) || PERMISSION_CARDS[0];

  const mcqCorrect = useMemo(
    () => CAN_MCQS.filter((q) => mcqAnswers[q.id] === q.answer).length,
    [mcqAnswers]
  );

  const fillCorrect = useMemo(
    () =>
      CAN_FILLS.filter(
        (f) => fillChecked[f.id] && (fillInputs[f.id] || '').trim() === f.answer
      ).length,
    [fillChecked, fillInputs]
  );

  const masteryPct = useMemo(() => {
    const pct = Math.min(
      100,
      Math.round((mcqCorrect / CAN_MCQS.length) * 45 + (fillCorrect / CAN_FILLS.length) * 35 + (heroSaved ? 20 : 0))
    );
    return pct;
  }, [mcqCorrect, fillCorrect, heroSaved]);

  useEffect(() => {
    if (onMasteryUpdate) {
      onMasteryUpdate(masteryPct);
    }
    if (masteryPct >= 60 && onUnlockBadge) {
      onUnlockBadge('can_hero');
    }
  }, [masteryPct, onMasteryUpdate, onUnlockBadge]);

  const handleMcqSelect = (item: CanMcqItem, opt: string) => {
    setMcqAnswers((prev) => ({ ...prev, [item.id]: opt }));
    if (opt === item.answer) {
      onWordLearned('can');
      grantOnce(`ch_mcq_${item.id}`, 10, `Can & Can't Kuis #${item.id}`);
    }
  };

  const handleCheckFill = (item: CanFillItem, chosenValue?: string) => {
    const val = (chosenValue ?? fillInputs[item.id] ?? '').trim();
    if (!val) return;
    if (chosenValue !== undefined) {
      setFillInputs((prev) => ({ ...prev, [item.id]: chosenValue }));
    }
    setFillChecked((prev) => ({ ...prev, [item.id]: true }));
    if (val === item.answer) {
      onWordLearned("can't");
      grantOnce(`ch_fill_${item.id}`, 12, `Isian Can Hero #${item.id}`);
    }
  };

  const handleSaveHeroCard = () => {
    const canList = HERO_SKILLS.filter((s) => mySkills[s.id]).map((s) => s.en);
    const cantList = HERO_SKILLS.filter((s) => !mySkills[s.id]).map((s) => s.en);
    const summaryEn = `My Superpowers: I can ${
      canList.length > 0 ? canList.join(', ') : 'learn new things'
    }.${cantList.length > 0 ? ` I can't ${cantList.join(', ')} yet.` : ''} One day I will ${
      dreamPower.trim() || 'be awesome'
    }!`;

    onWordLearned('can');
    onWordLearned("can't");
    if (onSave) {
      onSave({
        type: 'story',
        english: summaryEn,
        indonesian: 'Kartu Kemampuan Pahlawan (Can & Can\'t)',
        data: `data:image/svg+xml;utf8,${encodeURIComponent(
          `<svg xmlns="http://www.w3.org/2000/svg" width="400" height="400" viewBox="0 0 400 400"><rect width="400" height="400" rx="32" fill="#ecfdf5"/><text x="200" y="130" text-anchor="middle" font-size="82">🦸</text><text x="200" y="210" text-anchor="middle" font-family="sans-serif" font-weight="bold" font-size="24" fill="#065f46">CAN &amp; CAN'T HERO</text><text x="200" y="248" text-anchor="middle" font-family="sans-serif" font-size="16" fill="#059669">${canList.length} Superpowers Ready!</text></svg>`
        )}`,
      });
    }
    setHeroSaved(true);
    if (onUnlockBadge) onUnlockBadge('can_hero');
    grantOnce('ch_hero_card', 35, 'Kartu Pahlawan Can & Can\'t Disimpan! 🦸');
    setHeroMsg('Kartu Pahlawanmu berhasil disimpan ke My Scrapbook! 📓');
  };

  return (
    <div className="min-h-screen bg-slate-50 pb-20">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 pt-6 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            onClick={onBack}
            className="px-4 py-2.5 rounded-xl bg-white border border-slate-200 text-emerald-700 font-bold text-sm hover:bg-emerald-50 cursor-pointer"
          >
            ⬅️ Back to Map
          </button>
          <button
            onClick={() => setSpeechSlow((s) => !s)}
            className={`px-4 py-2 rounded-xl text-xs font-bold border cursor-pointer ${
              speechSlow
                ? 'bg-emerald-600 text-white border-emerald-600'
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
              <div className="text-xs font-bold text-emerald-600 mb-1">
                Modal Verb Can &amp; Can&apos;t · Ability &amp; Permission
              </div>
              <h1 className="text-3xl sm:text-4xl font-bold text-slate-900">
                🦸 Can &amp; Can&apos;t Hero
              </h1>
              <p className="text-slate-600 mt-2 text-sm sm:text-base max-w-2xl">
                Belajar menyatakan kemampuan (<strong>can / can&apos;t + V1</strong>) dan meminta
                izin secara sopan dalam bahasa Inggris (<strong>Can I ...?</strong>).
              </p>
            </div>

            <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-4 min-w-[200px]">
              <div className="flex items-center justify-between text-xs font-bold text-emerald-900 mb-1.5">
                <span>Progres Modul</span>
                <span className="tabular-nums">{masteryPct}%</span>
              </div>
              <div className="w-full h-3 bg-white rounded-full overflow-hidden border border-emerald-200">
                <div
                  className="h-full bg-emerald-600 transition-all duration-500"
                  style={{ width: `${masteryPct}%` }}
                />
              </div>
            </div>
          </div>

          <div className="flex flex-wrap gap-2 mt-6 pt-5 border-t border-slate-100">
            {[
              { id: 'lab' as const, label: '01. Lab Kemampuan & Izin' },
              { id: 'mcq' as const, label: `02. Pilihan Ganda (${mcqCorrect}/${CAN_MCQS.length})` },
              { id: 'practice' as const, label: `03. Isian & Survei (${fillCorrect}/${CAN_FILLS.length})` },
            ].map((t) => (
              <button
                key={t.id}
                onClick={() => setActiveTab(t.id)}
                className={`px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold cursor-pointer whitespace-nowrap shrink-0 ${
                  activeTab === t.id
                    ? 'bg-emerald-600 text-white'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>

        {/* TAB 1: ABILITY SWITCHBOARD & PERMISSION LAB */}
        {activeTab === 'lab' && (
          <div className="space-y-8">
            <section className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 space-y-6">
              <div>
                <h2 className="text-2xl font-bold text-slate-900">
                  Character Ability Switchboard
                </h2>
                <p className="text-sm text-slate-600 mt-1">
                  Pilih karakter dan kemampuannya untuk melihat kapan memakai{' '}
                  <strong>can</strong> dan <strong>can&apos;t</strong>!
                </p>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
                {/* Visual Stage */}
                <div className="lg:col-span-7 bg-slate-900 text-white rounded-3xl p-6 sm:p-8 flex flex-col justify-between gap-6">
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <span className="text-5xl">{activeChar.icon}</span>
                      <div>
                        <div className="text-lg font-bold">{activeChar.name}</div>
                        <div className="text-xs text-slate-300">{activeChar.idn}</div>
                      </div>
                    </div>
                    <div
                      className={`px-4 py-1.5 rounded-xl text-xs font-bold ${
                        canDoIt
                          ? 'bg-emerald-500 text-slate-950'
                          : 'bg-rose-500 text-white'
                      }`}
                    >
                      {canDoIt ? '✅ CAN (BISA)' : "❌ CAN'T (TIDAK BISA)"}
                    </div>
                  </div>

                  <div className="bg-white/10 rounded-2xl p-5 space-y-2">
                    <div className="text-xs text-emerald-300 font-bold">
                      {activeAbility.icon} Kemampuan: {activeAbility.v1} ({activeAbility.idn})
                    </div>
                    <div className="text-2xl sm:text-3xl font-bold leading-snug">
                      {generatedAbilitySentence}
                    </div>
                    <p className="text-sm text-slate-200">{generatedAbilityIdn}</p>
                  </div>

                  {/* Quick Matrix for selected character */}
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                    {ABILITIES.map((ab) => {
                      const ok = activeChar.abilities[ab.key];
                      return (
                        <button
                          key={ab.key}
                          onClick={() => setSelectedAbilityKey(ab.key)}
                          className={`px-3 py-2 rounded-xl text-left text-xs font-bold cursor-pointer transition-colors ${
                            selectedAbilityKey === ab.key
                              ? 'bg-amber-400 text-slate-950'
                              : ok
                              ? 'bg-emerald-500/20 text-emerald-200 hover:bg-emerald-500/30'
                              : 'bg-white/5 text-slate-300 hover:bg-white/10'
                          }`}
                        >
                          {ok ? '✅' : '❌'} {ab.v1}
                        </button>
                      );
                    })}
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-white/10">
                    <span className="text-xs text-amber-300 font-bold">
                      Ingat: setelah can / can&apos;t, kata kerja tetap V1 ({activeAbility.v1})!
                    </span>
                    <button
                      onClick={() => speakText(generatedAbilitySentence)}
                      className="px-4 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-xs cursor-pointer"
                    >
                      🔊 Dengarkan Kalimat
                    </button>
                  </div>
                </div>

                {/* Control Deck */}
                <div className="lg:col-span-5 bg-slate-50 border border-slate-200 rounded-3xl p-5 space-y-5">
                  <div>
                    <div className="text-xs font-bold text-slate-500 mb-2">
                      1. Pilih Karakter
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      {CHARACTERS.map((ch) => (
                        <button
                          key={ch.id}
                          onClick={() => setSelectedCharId(ch.id)}
                          className={`p-3 rounded-xl text-left text-xs font-bold border cursor-pointer flex items-center gap-2 ${
                            selectedCharId === ch.id
                              ? 'bg-emerald-600 text-white border-emerald-600'
                              : 'bg-white text-slate-800 border-slate-200 hover:bg-emerald-50'
                          }`}
                        >
                          <span className="text-xl">{ch.icon}</span>
                          <span>{ch.name}</span>
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <div className="text-xs font-bold text-slate-500 mb-2">
                      2. Pilih Aksi (V1)
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      {ABILITIES.map((ab) => (
                        <button
                          key={ab.key}
                          onClick={() => setSelectedAbilityKey(ab.key)}
                          className={`p-2.5 rounded-xl text-left text-xs font-bold border cursor-pointer ${
                            selectedAbilityKey === ab.key
                              ? 'bg-slate-900 text-white border-slate-900'
                              : 'bg-white text-slate-800 border-slate-200 hover:bg-slate-100'
                          }`}
                        >
                          {ab.icon} {ab.v1}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              {/* 3 Formula Cards */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2">
                <div className="rounded-2xl bg-emerald-50 border border-emerald-200 p-5 space-y-2">
                  <div className="text-xs font-bold text-emerald-700">POSITIF (+)</div>
                  <div className="text-base font-bold text-slate-900">Subject + can + V1</div>
                  <p className="text-xs text-slate-600">
                    Contoh: <strong>I can swim.</strong> / <strong>She can draw.</strong> (Tidak
                    perlu tambah -s!)
                  </p>
                </div>
                <div className="rounded-2xl bg-rose-50 border border-rose-200 p-5 space-y-2">
                  <div className="text-xs font-bold text-rose-700">NEGATIF (-)</div>
                  <div className="text-base font-bold text-slate-900">
                    Subject + can&apos;t + V1
                  </div>
                  <p className="text-xs text-slate-600">
                    <strong>can&apos;t = cannot</strong>. Contoh:{' '}
                    <strong>A turtle can&apos;t fly.</strong>
                  </p>
                </div>
                <div className="rounded-2xl bg-sky-50 border border-sky-200 p-5 space-y-2">
                  <div className="text-xs font-bold text-sky-700">TANYA (?)</div>
                  <div className="text-base font-bold text-slate-900">Can + Subject + V1?</div>
                  <p className="text-xs text-slate-600">
                    Contoh: <strong>Can you jump?</strong> → <em>Yes, I can / No, I can&apos;t.</em>
                  </p>
                </div>
              </div>
            </section>

            {/* Classroom Permission Lab */}
            <section className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 space-y-5">
              <div>
                <h2 className="text-xl font-bold text-slate-900">
                  🏫 Lab Meminta Izin di Kelas (Can I ...?)
                </h2>
                <p className="text-sm text-slate-600 mt-1">
                  Klik kartu situasi di bawah ini untuk mendengar kalimat izin sopan dan jawabannya.
                </p>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
                <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {PERMISSION_CARDS.map((card) => (
                    <button
                      key={card.id}
                      onClick={() => {
                        setSelectedPermId(card.id);
                        speakText(card.question);
                      }}
                      className={`p-4 rounded-2xl border text-left cursor-pointer transition-colors ${
                        selectedPermId === card.id
                          ? 'bg-emerald-600 text-white border-emerald-600'
                          : 'bg-slate-50 text-slate-800 border-slate-200 hover:bg-emerald-50'
                      }`}
                    >
                      <div className="text-2xl mb-1">{card.icon}</div>
                      <div className="text-sm font-bold leading-snug">{card.question}</div>
                      <div
                        className={`text-xs mt-1 ${
                          selectedPermId === card.id ? 'text-emerald-100' : 'text-slate-500'
                        }`}
                      >
                        {card.questionIdn}
                      </div>
                    </button>
                  ))}
                </div>

                <div className="lg:col-span-5 bg-emerald-50 border border-emerald-200 rounded-3xl p-6 flex flex-col justify-between gap-4">
                  <div className="space-y-3">
                    <div className="text-4xl">{activePerm.icon}</div>
                    <div>
                      <div className="text-xs font-bold text-emerald-700">Kamu bertanya:</div>
                      <div className="text-lg font-bold text-slate-900">{activePerm.question}</div>
                      <div className="text-xs text-slate-600">{activePerm.questionIdn}</div>
                    </div>
                    <div className="bg-white rounded-2xl border border-emerald-200 p-4">
                      <div className="text-xs font-bold text-emerald-700">Jawaban sopan:</div>
                      <div className="text-base font-bold text-slate-900 mt-0.5">
                        {activePerm.reply}
                      </div>
                      <div className="text-xs text-slate-600 mt-1">{activePerm.replyIdn}</div>
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button
                      onClick={() => speakText(activePerm.question)}
                      className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer"
                    >
                      🔊 Putar Tanya
                    </button>
                    <button
                      onClick={() => speakText(activePerm.reply)}
                      className="px-4 py-2 rounded-xl bg-white border border-emerald-300 text-emerald-800 text-xs font-bold cursor-pointer hover:bg-emerald-100"
                    >
                      🔊 Putar Jawaban
                    </button>
                  </div>
                </div>
              </div>
            </section>
          </div>
        )}

        {/* TAB 2: MULTIPLE CHOICE */}
        {activeTab === 'mcq' && (
          <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-2xl font-bold text-slate-900">
                  Kuis Pilihan Ganda Can &amp; Can&apos;t
                </h2>
                <p className="text-sm text-slate-600 mt-1">
                  Jawab {CAN_MCQS.length} soal kemampuan hewan, tata bahasa V1, dan kalimat izin.
                </p>
              </div>
              <div className="px-4 py-2 rounded-xl bg-emerald-50 border border-emerald-200 text-sm font-bold text-emerald-900 tabular-nums">
                Skor: {mcqCorrect} / {CAN_MCQS.length}
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {CAN_MCQS.map((item) => {
                const picked = mcqAnswers[item.id];
                const isCorrect = picked === item.answer;
                return (
                  <div
                    key={item.id}
                    className="rounded-2xl border border-slate-200 bg-slate-50 p-5 space-y-3"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <span className="text-xs font-bold text-emerald-700 tabular-nums">
                        Soal #{item.id}
                      </span>
                      <button
                        onClick={() => speakText(item.prompt.replace('___', item.answer))}
                        className="text-xs font-bold text-slate-600 hover:text-emerald-700 cursor-pointer"
                      >
                        🔊 Audio
                      </button>
                    </div>
                    <div className="text-base font-bold text-slate-900">{item.prompt}</div>

                    <div className="grid grid-cols-2 gap-2">
                      {item.options.map((opt) => {
                        const chosen = picked === opt;
                        const rightOpt = opt === item.answer;
                        let cls =
                          'bg-white border-slate-200 text-slate-800 hover:bg-emerald-50';
                        if (picked) {
                          if (chosen && isCorrect) {
                            cls = 'bg-emerald-600 border-emerald-600 text-white';
                          } else if (chosen && !isCorrect) {
                            cls = 'bg-rose-500 border-rose-500 text-white';
                          } else if (rightOpt) {
                            cls = 'bg-emerald-50 border-emerald-400 text-emerald-900';
                          }
                        }
                        return (
                          <button
                            key={opt}
                            onClick={() => handleMcqSelect(item, opt)}
                            className={`px-3 py-2.5 rounded-xl border text-xs sm:text-sm font-bold text-left cursor-pointer transition-colors ${cls}`}
                          >
                            {opt}
                          </button>
                        );
                      })}
                    </div>

                    {picked && (
                      <div
                        className={`text-xs rounded-xl p-3 font-medium ${
                          isCorrect
                            ? 'bg-emerald-100 text-emerald-900'
                            : 'bg-rose-100 text-rose-900'
                        }`}
                      >
                        <strong>{isCorrect ? 'Benar!' : 'Coba cek lagi:'}</strong>{' '}
                        {item.explanationIdn}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* TAB 3: FILL IN BLANKS + MY SUPERPOWERS CHECKLIST */}
        {activeTab === 'practice' && (
          <div className="space-y-8">
            <section className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-2xl font-bold text-slate-900">
                    Isian Cepat (Can / Can&apos;t / V1)
                  </h2>
                  <p className="text-sm text-slate-600 mt-1">
                    Klik kata yang tepat untuk melengkapi kalimat di bawah ini.
                  </p>
                </div>
                <div className="px-4 py-2 rounded-xl bg-emerald-50 border border-emerald-200 text-sm font-bold text-emerald-900 tabular-nums">
                  Benar: {fillCorrect} / {CAN_FILLS.length}
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {CAN_FILLS.map((item) => {
                  const val = fillInputs[item.id] || '';
                  const checked = fillChecked[item.id];
                  const isOk = checked && val === item.answer;
                  return (
                    <div
                      key={item.id}
                      className="rounded-2xl border border-slate-200 bg-slate-50 p-5 space-y-3"
                    >
                      <div className="text-xs font-bold text-slate-500">
                        #{item.id} · {item.promptIdn}
                      </div>
                      <div className="text-base font-bold text-slate-900 leading-relaxed">
                        {item.before ? `${item.before} ` : ''}
                        <span className="inline-block min-w-[78px] px-2.5 py-0.5 mx-1 rounded-lg bg-white border border-slate-300 text-center text-emerald-700">
                          {val || '___'}
                        </span>{' '}
                        {item.after}
                      </div>

                      <div className="flex flex-wrap gap-2">
                        {item.choices.map((ch) => (
                          <button
                            key={ch}
                            onClick={() => handleCheckFill(item, ch)}
                            className={`px-3.5 py-2 rounded-xl border text-xs font-bold cursor-pointer ${
                              val === ch
                                ? isOk
                                  ? 'bg-emerald-600 text-white border-emerald-600'
                                  : checked
                                  ? 'bg-rose-500 text-white border-rose-500'
                                  : 'bg-slate-900 text-white border-slate-900'
                                : 'bg-white text-slate-800 border-slate-200 hover:bg-emerald-50'
                            }`}
                          >
                            {ch}
                          </button>
                        ))}
                      </div>

                      {checked && (
                        <div
                          className={`text-xs rounded-xl p-3 font-medium ${
                            isOk
                              ? 'bg-emerald-100 text-emerald-900'
                              : 'bg-rose-100 text-rose-900'
                          }`}
                        >
                          {isOk ? 'Mantap! ' : `Jawaban tepat: "${item.answer}". `}
                          {item.explanationIdn}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </section>

            {/* My Superpowers Hero Card */}
            <section className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 space-y-5">
              <div>
                <h2 className="text-2xl font-bold text-slate-900">
                  🦸 Survei Kekuatan Pahlawanku (My Superpowers)
                </h2>
                <p className="text-sm text-slate-600 mt-1">
                  Pilih kegiatan apa saja yang sudah bisa (<strong>I can</strong>) atau belum bisa (
                  <strong>I can&apos;t</strong>) kamu lakukan, lalu simpan ke Scrapbook!
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {HERO_SKILLS.map((skill) => {
                  const canDo = !!mySkills[skill.id];
                  return (
                    <button
                      key={skill.id}
                      onClick={() =>
                        setMySkills((prev) => ({ ...prev, [skill.id]: !prev[skill.id] }))
                      }
                      className={`p-4 rounded-2xl border text-left cursor-pointer transition-colors ${
                        canDo
                          ? 'bg-emerald-50 border-emerald-300 text-emerald-950'
                          : 'bg-slate-50 border-slate-200 text-slate-700'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-2xl">{skill.icon}</span>
                        <span
                          className={`text-xs font-bold px-2.5 py-1 rounded-lg ${
                            canDo
                              ? 'bg-emerald-600 text-white'
                              : 'bg-rose-100 text-rose-800'
                          }`}
                        >
                          {canDo ? 'I can ✅' : "I can't ❌"}
                        </span>
                      </div>
                      <div className="font-bold text-sm mt-2">
                        {canDo ? `I can ${skill.en}.` : `I can't ${skill.en}.`}
                      </div>
                      <div className="text-xs text-slate-500 mt-0.5">{skill.idn}</div>
                    </button>
                  );
                })}
              </div>

              <div className="space-y-2">
                <label className="block text-xs font-bold text-slate-700">
                  Impian kekuatan baruku (One day, I want to be able to...):
                </label>
                <input
                  type="text"
                  value={dreamPower}
                  onChange={(e) => setDreamPower(e.target.value)}
                  placeholder="Contoh: speak English fluently and travel the world"
                  className="w-full px-4 py-3 rounded-xl border border-slate-300 bg-slate-50 text-sm font-medium text-slate-900 focus:outline-none focus:border-emerald-500"
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3">
                <button
                  onClick={() => {
                    const firstSkill = HERO_SKILLS[0];
                    const txt = `${
                      mySkills[firstSkill.id] ? 'I can' : "I can't"
                    } ${firstSkill.en}. One day I will ${dreamPower}!`;
                    speakText(txt);
                  }}
                  className="px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold cursor-pointer"
                >
                  🔊 Bacakan Kartu Saya
                </button>
                <button
                  onClick={handleSaveHeroCard}
                  className="px-6 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-bold cursor-pointer"
                >
                  💾 Simpan Kartu Pahlawan ke Scrapbook
                </button>
              </div>

              {heroMsg && (
                <div className="text-xs font-bold text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-xl p-3">
                  {heroMsg}
                </div>
              )}
            </section>
          </div>
        )}
      </div>
    </div>
  );
};

export default CanHeroIsland;
