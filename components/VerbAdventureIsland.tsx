import React, { useState, useEffect, useMemo } from 'react';
import { JournalEntry } from '../types';
import { safeSetItem } from '../services/storageService';
import {
  VERB_INTRO_EXAMPLES,
  SECTION_A_PRACTICE,
  V1_V2_VERBS,
  SENTENCE_COMPARISONS,
  TIME_EXPRESSIONS,
  MATCHING_PAIRS,
  MATCHING_V2_CHOICES,
  VERB_MCQ_QUESTIONS,
  VERB_FILL_BLANKS,
  COMPLETE_SENTENCES,
  VERB_DETECTIVE_ITEMS,
  BONUS_CHALLENGE_ITEMS,
  COLLECTION_SUGGESTIONS,
  VerbPairItem,
} from './VerbAdventureData';

interface VerbAdventureIslandProps {
  onBack: () => void;
  addPoints: (amount: number, reason: string) => void;
  onWordLearned: (word: string) => void;
  onSave?: (entry: Omit<JournalEntry, 'id' | 'date'>) => void;
  onUnlockBadge?: (badgeId: string) => void;
  onMasteryUpdate?: (percent: number) => void;
}

type VerbTab = 'learn' | 'match' | 'mcq' | 'blanks' | 'detective';

interface CollectionRow {
  v1: string;
  v2: string;
  indonesian: string;
}

const normalize = (value: string) =>
  value
    .trim()
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .replace(/[.!?]+$/, '');

function loadStorage<T>(key: string, fallback: T): T {
  try {
    const saved = localStorage.getItem(key);
    return saved ? (JSON.parse(saved) as T) : fallback;
  } catch {
    return fallback;
  }
}

export const VerbAdventureIsland: React.FC<VerbAdventureIslandProps> = ({
  onBack,
  addPoints,
  onWordLearned,
  onSave,
  onUnlockBadge,
  onMasteryUpdate,
}) => {
  const [activeTab, setActiveTab] = useState<VerbTab>('learn');
  const [speechSlow, setSpeechSlow] = useState(false);

  // Section B & C: Verb filter & Time Machine Sandbox
  const [verbTypeFilter, setVerbTypeFilter] = useState<'all' | 'regular' | 'irregular'>('all');
  const [timeMode, setTimeMode] = useState<'today' | 'yesterday'>('today');
  const [selectedLabVerbId, setSelectedLabVerbId] = useState<string>('play');
  const [learnedVerbIds, setLearnedVerbIds] = useState<string[]>(() =>
    loadStorage('va_learned_verbs', [])
  );

  // Section E: Verb Matching Challenge (8 items)
  const [selectedLeftId, setSelectedLeftId] = useState<number | null>(null);
  const [matchedMap, setMatchedMap] = useState<Record<number, string>>(() =>
    loadStorage('va_matched_map', {})
  );
  const [matchChecked, setMatchChecked] = useState<boolean>(() =>
    loadStorage('va_match_checked', false)
  );

  // Section F: Multiple Choice (12 items)
  const [mcqIdx, setMcqIdx] = useState(0);
  const [mcqAnswers, setMcqAnswers] = useState<Record<number, string>>(() =>
    loadStorage('va_mcq_answers', {})
  );
  const [mcqChecked, setMcqChecked] = useState<Record<number, boolean>>(() =>
    loadStorage('va_mcq_checked', {})
  );

  // Section G: Fill in the Blanks (15 items)
  const [blankPartFilter, setBlankPartFilter] = useState<'all' | 1 | 2>('all');
  const [blankAnswers, setBlankAnswers] = useState<Record<number, string>>(() =>
    loadStorage('va_blank_answers', {})
  );
  const [blankChecked, setBlankChecked] = useState<Record<number, boolean>>(() =>
    loadStorage('va_blank_checked', {})
  );

  // Section H: Complete the Sentences (8 items)
  const [completeAnswers, setCompleteAnswers] = useState<Record<number, string>>(() =>
    loadStorage('va_complete_answers', {})
  );
  const [completeChecked, setCompleteChecked] = useState<Record<number, boolean>>(() =>
    loadStorage('va_complete_checked', {})
  );

  // Section I: Verb Detective (5 items)
  const [detectiveAnswers, setDetectiveAnswers] = useState<
    Record<number, { v1: string; v2: string }>
  >(() => loadStorage('va_detective_answers', {}));
  const [detectiveChecked, setDetectiveChecked] = useState<Record<number, boolean>>(() =>
    loadStorage('va_detective_checked', {})
  );

  // Section J: My Verb Collection (5 rows)
  const [collectionRows, setCollectionRows] = useState<CollectionRow[]>(() =>
    loadStorage('va_collection_rows', [
      { v1: '', v2: '', indonesian: '' },
      { v1: '', v2: '', indonesian: '' },
      { v1: '', v2: '', indonesian: '' },
      { v1: '', v2: '', indonesian: '' },
      { v1: '', v2: '', indonesian: '' },
    ])
  );
  const [collectionSavedNotice, setCollectionSavedNotice] = useState<string | null>(null);

  // BONUS: Verb Master Challenge (items 2–5 interactive, 1 is example)
  const [bonusAnswers, setBonusAnswers] = useState<Record<number, string>>(() =>
    loadStorage('va_bonus_answers', { 2: '', 3: '', 4: '', 5: '' })
  );
  const [bonusChecked, setBonusChecked] = useState<boolean>(() =>
    loadStorage('va_bonus_checked', false)
  );

  // Rewards tracking
  const [awardedMilestones, setAwardedMilestones] = useState<string[]>(() =>
    loadStorage('va_rewards', [])
  );

  // Persist to localStorage safely
  useEffect(() => {
    safeSetItem('va_learned_verbs', JSON.stringify(learnedVerbIds));
  }, [learnedVerbIds]);

  useEffect(() => {
    safeSetItem('va_matched_map', JSON.stringify(matchedMap));
    safeSetItem('va_match_checked', JSON.stringify(matchChecked));
  }, [matchedMap, matchChecked]);

  useEffect(() => {
    safeSetItem('va_mcq_answers', JSON.stringify(mcqAnswers));
    safeSetItem('va_mcq_checked', JSON.stringify(mcqChecked));
  }, [mcqAnswers, mcqChecked]);

  useEffect(() => {
    safeSetItem('va_blank_answers', JSON.stringify(blankAnswers));
    safeSetItem('va_blank_checked', JSON.stringify(blankChecked));
  }, [blankAnswers, blankChecked]);

  useEffect(() => {
    safeSetItem('va_complete_answers', JSON.stringify(completeAnswers));
    safeSetItem('va_complete_checked', JSON.stringify(completeChecked));
  }, [completeAnswers, completeChecked]);

  useEffect(() => {
    safeSetItem('va_detective_answers', JSON.stringify(detectiveAnswers));
    safeSetItem('va_detective_checked', JSON.stringify(detectiveChecked));
  }, [detectiveAnswers, detectiveChecked]);

  useEffect(() => {
    safeSetItem('va_collection_rows', JSON.stringify(collectionRows));
  }, [collectionRows]);

  useEffect(() => {
    safeSetItem('va_bonus_answers', JSON.stringify(bonusAnswers));
    safeSetItem('va_bonus_checked', JSON.stringify(bonusChecked));
  }, [bonusAnswers, bonusChecked]);

  useEffect(() => {
    safeSetItem('va_rewards', JSON.stringify(awardedMilestones));
  }, [awardedMilestones]);

  const grantOnce = (key: string, pts: number, reason: string) => {
    if (awardedMilestones.includes(key)) return;
    setAwardedMilestones((prev) => [...prev, key]);
    addPoints(pts, reason);
  };

  const speakText = (text: string) => {
    try {
      if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = 'en-US';
      utterance.rate = speechSlow ? 0.72 : 0.95;
      utterance.pitch = 1.05;
      const voices = window.speechSynthesis.getVoices();
      const preferred =
        voices.find((v) => v.lang.startsWith('en-US')) ||
        voices.find((v) => v.lang.startsWith('en'));
      if (preferred) utterance.voice = preferred;
      window.speechSynthesis.speak(utterance);
    } catch {
      // Ignore if speech synthesis is unavailable in WebView
    }
  };

  // Progress counts
  const matchCorrectCount = useMemo(
    () =>
      MATCHING_PAIRS.filter(
        (pair) => matchChecked && matchedMap[pair.id] === pair.v2
      ).length,
    [matchedMap, matchChecked]
  );

  const mcqCorrectCount = useMemo(
    () =>
      VERB_MCQ_QUESTIONS.filter(
        (q) => mcqChecked[q.id] && mcqAnswers[q.id] === q.answer
      ).length,
    [mcqAnswers, mcqChecked]
  );

  const blanksCorrectCount = useMemo(
    () =>
      VERB_FILL_BLANKS.filter(
        (item) =>
          blankChecked[item.id] &&
          normalize(blankAnswers[item.id] || '') === normalize(item.answer)
      ).length,
    [blankAnswers, blankChecked]
  );

  const completeCorrectCount = useMemo(
    () =>
      COMPLETE_SENTENCES.filter(
        (item) =>
          completeChecked[item.id] &&
          normalize(completeAnswers[item.id] || '') === normalize(item.answer)
      ).length,
    [completeAnswers, completeChecked]
  );

  const detectiveCorrectCount = useMemo(
    () =>
      VERB_DETECTIVE_ITEMS.filter((item) => {
        if (!detectiveChecked[item.id]) return false;
        const ans = detectiveAnswers[item.id] || { v1: '', v2: '' };
        return (
          normalize(ans.v1) === normalize(item.v1Answer) &&
          normalize(ans.v2) === normalize(item.v2Answer)
        );
      }).length,
    [detectiveAnswers, detectiveChecked]
  );

  const collectionFilledCount = useMemo(
    () =>
      collectionRows.filter(
        (row) => row.v1.trim() && row.v2.trim() && row.indonesian.trim()
      ).length,
    [collectionRows]
  );

  const bonusQuestions = BONUS_CHALLENGE_ITEMS.filter((b) => b.id > 1);
  const bonusCorrectCount = useMemo(
    () =>
      bonusQuestions.filter(
        (b) =>
          bonusChecked &&
          normalize(bonusAnswers[b.id] || '') === normalize(b.answer)
      ).length,
    [bonusAnswers, bonusChecked, bonusQuestions]
  );

  const totalUnits =
    V1_V2_VERBS.length +
    MATCHING_PAIRS.length +
    VERB_MCQ_QUESTIONS.length +
    VERB_FILL_BLANKS.length +
    COMPLETE_SENTENCES.length +
    VERB_DETECTIVE_ITEMS.length +
    collectionRows.length +
    bonusQuestions.length;

  const completedUnits =
    learnedVerbIds.length +
    matchCorrectCount +
    mcqCorrectCount +
    blanksCorrectCount +
    completeCorrectCount +
    detectiveCorrectCount +
    collectionFilledCount +
    bonusCorrectCount;

  const masteryPct = Math.min(100, Math.round((completedUnits / totalUnits) * 100));

  useEffect(() => {
    if (onMasteryUpdate) onMasteryUpdate(masteryPct);
    if (masteryPct >= 65 && onUnlockBadge) {
      onUnlockBadge('verb_explorer');
    }
  }, [masteryPct, onMasteryUpdate, onUnlockBadge]);

  // Lab helpers
  const activeLabVerb =
    V1_V2_VERBS.find((v) => v.id === selectedLabVerbId) || V1_V2_VERBS[0];
  const filteredVerbs =
    verbTypeFilter === 'all'
      ? V1_V2_VERBS
      : V1_V2_VERBS.filter((v) => v.type === verbTypeFilter);

  const handleLearnVerb = (verb: VerbPairItem) => {
    speakText(`${verb.v1}, ${verb.v2}. ${verb.todaySentence} ${verb.yesterdaySentence}`);
    if (!learnedVerbIds.includes(verb.id)) {
      const next = [...learnedVerbIds, verb.id];
      setLearnedVerbIds(next);
      onWordLearned(`${verb.v1} / ${verb.v2}`);
      addPoints(10, `Learned V1 & V2: ${verb.v1} → ${verb.v2}! 🕰️`);
      if (next.length === V1_V2_VERBS.length) {
        grantOnce('all_verbs', 40, 'Mastered all 10 V1 & V2 verbs! 🌟');
      }
    }
  };

  // Matching handlers
  const handleSelectRightMatch = (v2Word: string) => {
    if (selectedLeftId === null) return;
    setMatchChecked(false);
    setMatchedMap((prev) => {
      const updated = { ...prev };
      // Remove v2Word if previously assigned to another row
      for (const key of Object.keys(updated)) {
        const numKey = Number(key);
        if (updated[numKey] === v2Word) {
          delete updated[numKey];
        }
      }
      updated[selectedLeftId] = v2Word;
      return updated;
    });
    setSelectedLeftId(null);
  };

  const handleCheckMatching = () => {
    setMatchChecked(true);
    const correct = MATCHING_PAIRS.filter((p) => matchedMap[p.id] === p.v2).length;
    if (correct === MATCHING_PAIRS.length) {
      grantOnce('match_perfect', 40, 'Verb Matching Master! 8/8 🎯');
    } else if (correct >= 4) {
      grantOnce('match_half', 15, 'Great Verb Matching! 🧩');
    }
  };

  const handleResetMatching = () => {
    setMatchedMap({});
    setMatchChecked(false);
    setSelectedLeftId(null);
  };

  // MCQ handlers
  const currentMcq = VERB_MCQ_QUESTIONS[mcqIdx];
  const currentMcqSelected = mcqAnswers[currentMcq.id] || '';
  const currentMcqChecked = !!mcqChecked[currentMcq.id];

  const handleMcqSelect = (id: number, value: string) => {
    const q = VERB_MCQ_QUESTIONS.find((item) => item.id === id);
    setMcqAnswers((prev) => ({ ...prev, [id]: value }));
    setMcqChecked((prev) => ({ ...prev, [id]: true }));
    if (q && value === q.answer) {
      grantOnce(`mcq_${id}`, 10, `Correct! ${q.answer} ⭐`);
    }
  };

  // Fill in blanks handlers
  const filteredBlanks =
    blankPartFilter === 'all'
      ? VERB_FILL_BLANKS
      : VERB_FILL_BLANKS.filter((item) => item.part === blankPartFilter);

  const handleCheckBlank = (id: number) => {
    const item = VERB_FILL_BLANKS.find((b) => b.id === id);
    if (!item) return;
    setBlankChecked((prev) => ({ ...prev, [id]: true }));
    if (normalize(blankAnswers[id] || '') === normalize(item.answer)) {
      grantOnce(`blank_${id}`, 8, `Tepat! ${item.answer} ✨`);
    }
  };

  const handleCheckAllBlanks = () => {
    const checked: Record<number, boolean> = {};
    let correct = 0;
    VERB_FILL_BLANKS.forEach((item) => {
      checked[item.id] = true;
      if (normalize(blankAnswers[item.id] || '') === normalize(item.answer)) {
        correct++;
      }
    });
    setBlankChecked(checked);
    if (correct === VERB_FILL_BLANKS.length) {
      grantOnce('blanks_perfect', 50, 'Fill in the Blanks 15/15 Perfect! 🏆');
    } else if (correct >= 10) {
      grantOnce('blanks_good', 20, 'Hebat! Bagian G selesai! 🌟');
    }
  };

  // Complete sentences handlers (Section H)
  const handleSelectComplete = (id: number, choice: string) => {
    const item = COMPLETE_SENTENCES.find((c) => c.id === id);
    setCompleteAnswers((prev) => ({ ...prev, [id]: choice }));
    setCompleteChecked((prev) => ({ ...prev, [id]: true }));
    if (item && normalize(choice) === normalize(item.answer)) {
      grantOnce(`complete_${id}`, 10, `Bagus! "${choice}" tepat! ⭐`);
    }
  };

  // Detective handlers (Section I)
  const handleCheckDetective = (id: number) => {
    const item = VERB_DETECTIVE_ITEMS.find((d) => d.id === id);
    if (!item) return;
    setDetectiveChecked((prev) => ({ ...prev, [id]: true }));
    const ans = detectiveAnswers[id] || { v1: '', v2: '' };
    if (
      normalize(ans.v1) === normalize(item.v1Answer) &&
      normalize(ans.v2) === normalize(item.v2Answer)
    ) {
      grantOnce(`detective_${id}`, 15, `Verb Detective! ${item.v1Answer} → ${item.v2Answer} 🔍`);
    }
  };

  // Collection handlers (Section J)
  const handleUpdateCollectionRow = (
    idx: number,
    field: keyof CollectionRow,
    val: string
  ) => {
    setCollectionRows((prev) =>
      prev.map((row, i) => (i === idx ? { ...row, [field]: val } : row))
    );
    setCollectionSavedNotice(null);
  };

  const handleSaveCollectionToScrapbook = () => {
    const filled = collectionRows.filter(
      (r) => r.v1.trim() && r.v2.trim() && r.indonesian.trim()
    );
    if (filled.length === 0) {
      setCollectionSavedNotice('Isi minimal 1 baris V1, V2, dan artinya dulu ya!');
      return;
    }

    filled.forEach((r) => onWordLearned(`${r.v1.trim()} / ${r.v2.trim()}`));

    if (onSave) {
      const summaryEn = filled.map((r) => `${r.v1.trim()} → ${r.v2.trim()}`).join(' | ');
      const summaryIdn = filled.map((r) => r.indonesian.trim()).join(', ');
      onSave({
        type: 'story',
        english: `My V1 & V2 Verb Collection: ${summaryEn}`,
        indonesian: `Koleksi Kata Kerja: ${summaryIdn}`,
        data: `data:image/svg+xml;utf8,${encodeURIComponent(
          `<svg xmlns="http://www.w3.org/2000/svg" width="400" height="400" viewBox="0 0 400 400"><rect width="400" height="400" rx="32" fill="#fffbeb"/><text x="200" y="130" text-anchor="middle" font-size="80">🕰️</text><text x="200" y="210" text-anchor="middle" font-family="sans-serif" font-weight="bold" font-size="26" fill="#92400e">VERB ADVENTURE</text><text x="200" y="250" text-anchor="middle" font-family="sans-serif" font-size="18" fill="#b45309">${filled.length} V1 &amp; V2 Verbs Collected!</text></svg>`
        )}`,
      });
    }

    grantOnce('collection_saved', 30, 'Verb Collection Saved to Scrapbook! 📓');
    setCollectionSavedNotice('Berhasil disimpan ke My Scrapbook! 📓✨');
  };

  // Bonus handler
  const handleCheckBonus = () => {
    setBonusChecked(true);
    const correct = bonusQuestions.filter(
      (b) => normalize(bonusAnswers[b.id] || '') === normalize(b.answer)
    ).length;
    if (correct === bonusQuestions.length) {
      grantOnce('bonus_master', 50, 'VERB MASTER CHALLENGE COMPLETE! ������');
      if (onUnlockBadge) onUnlockBadge('verb_explorer');
    }
  };

  const tabs: { id: VerbTab; label: string; badge?: string }[] = [
    { id: 'learn', label: 'A–D · Materi V1 & V2' },
    { id: 'match', label: 'E · Verb Matching', badge: `${matchCorrectCount}/8` },
    { id: 'mcq', label: 'F · Pilihan Ganda', badge: `${mcqCorrectCount}/12` },
    {
      id: 'blanks',
      label: 'G–H · Isian & Kalimat',
      badge: `${blanksCorrectCount + completeCorrectCount}/23`,
    },
    { id: 'detective', label: 'I–J & Bonus · Detektif' },
  ];

  return (
    <div className="min-h-screen bg-gradient-to-b from-amber-50/70 via-white to-orange-50/40 pb-20">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 pt-6 space-y-6">
        {/* Top Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            onClick={onBack}
            className="px-4 py-2.5 rounded-xl bg-white border border-slate-200 text-amber-700 font-bold text-sm hover:bg-amber-50 flex items-center gap-2 shadow-sm cursor-pointer"
          >
            ⬅️ Back to Map (Kembali)
          </button>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setSpeechSlow((s) => !s)}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold border transition-colors cursor-pointer ${
                speechSlow
                  ? 'bg-amber-600 text-white border-amber-600'
                  : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
              }`}
            >
              🐢 Suara: {speechSlow ? 'Pelan' : 'Normal'}
            </button>
          </div>
        </div>

        {/* Hero Banner */}
        <div className="bg-white rounded-3xl border border-amber-200/80 p-6 sm:p-8 shadow-sm">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div>
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-lg bg-amber-100 text-amber-800 text-xs font-bold uppercase tracking-wider mb-3">
                <span>🕰️</span>
                <span>Past Tense Intro · English Island</span>
              </div>
              <h1 className="text-3xl sm:text-4xl font-bold text-slate-900 tracking-tight">
                VERB ADVENTURE – Discover V1 &amp; V2!
              </h1>
              <p className="text-slate-600 mt-2 text-sm sm:text-base max-w-2xl">
                Kenalan dengan perbedaan kata kerja bentuk dasar (<strong>V1 – Base Form</strong>) dan
                bentuk lampau (<strong>V2 – Past Form</strong>) untuk menceritakan kegiatan yang sudah
                terjadi!
              </p>
            </div>

            <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 min-w-[210px]">
              <div className="flex items-center justify-between text-xs font-bold text-amber-900 mb-1.5">
                <span>Progres Petualangan</span>
                <span className="tabular-nums">{masteryPct}%</span>
              </div>
              <div className="w-full h-3 bg-white rounded-full overflow-hidden border border-amber-200">
                <div
                  className="h-full bg-amber-500 transition-all duration-500"
                  style={{ width: `${masteryPct}%` }}
                />
              </div>
              <p className="text-[11px] text-amber-800 mt-2 font-medium tabular-nums">
                {completedUnits} / {totalUnits} tantangan selesai
              </p>
            </div>
          </div>

          {/* Navigation Tabs */}
          <div className="flex flex-wrap gap-2 mt-6 pt-5 border-t border-slate-100">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition-all flex items-center gap-2 cursor-pointer ${
                  activeTab === tab.id
                    ? 'bg-amber-600 text-white shadow-sm'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                <span>{tab.label}</span>
                {tab.badge && (
                  <span
                    className={`px-2 py-0.5 rounded-md text-[11px] tabular-nums ${
                      activeTab === tab.id
                        ? 'bg-white/20 text-white'
                        : 'bg-white text-slate-700'
                    }`}
                  >
                    {tab.badge}
                  </span>
                )}
              </button>
            ))}
          </div>
        </div>

        {/* TAB 1: SECTIONS A–D */}
        {activeTab === 'learn' && (
          <div className="space-y-8">
            {/* Section A: What Is a Verb? */}
            <section className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 space-y-6">
              <div>
                <p className="text-xs font-bold text-amber-600 uppercase tracking-wider mb-1">
                  Bagian A · Mengenal Kata Kerja
                </p>
                <h2 className="text-2xl font-bold text-slate-900">What Is a Verb?</h2>
                <p className="text-slate-600 mt-1">
                  A <strong>verb</strong> adalah <strong>kata kerja</strong>. Verb digunakan untuk
                  menunjukkan kegiatan atau tindakan.
                </p>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                {VERB_INTRO_EXAMPLES.map((item) => (
                  <button
                    key={item.v1}
                    onClick={() => speakText(item.v1)}
                    className="bg-amber-50/60 hover:bg-amber-100/80 border border-amber-200 rounded-2xl p-4 text-left transition-colors cursor-pointer group"
                  >
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-2xl">{item.icon}</span>
                      <span className="text-xs text-amber-700 opacity-70 group-hover:opacity-100">
                        🔊
                      </span>
                    </div>
                    <div className="font-bold text-slate-900 text-base">{item.v1}</div>
                    <div className="text-xs text-slate-600 font-medium">{item.indonesian}</div>
                  </button>
                ))}
              </div>

              <div className="bg-slate-50 border border-slate-200 rounded-2xl p-5 space-y-3">
                <div className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                  Let&apos;s Practice! (Klik untuk mendengar)
                </div>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  {SECTION_A_PRACTICE.map((ex, i) => (
                    <button
                      key={i}
                      onClick={() => speakText(ex.en)}
                      className="bg-white hover:bg-amber-50 border border-slate-200 rounded-xl p-4 text-left flex items-center justify-between gap-3 cursor-pointer"
                    >
                      <div>
                        <div className="font-bold text-slate-900 text-base">
                          {ex.icon} {ex.en}
                        </div>
                        <div className="text-xs text-slate-500 mt-0.5">{ex.idn}</div>
                      </div>
                      <span className="text-sm shrink-0">🔊</span>
                    </button>
                  ))}
                </div>
              </div>
            </section>

            {/* Section B & C: What Are V1 & V2 + Regular vs Irregular */}
            <section className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 space-y-6">
              <div>
                <p className="text-xs font-bold text-sky-600 uppercase tracking-wider mb-1">
                  Bagian B &amp; C · V1 vs V2 &amp; Jenis Kata Kerja
                </p>
                <h2 className="text-2xl font-bold text-slate-900">What Are V1 and V2?</h2>
                <p className="text-slate-600 mt-1">
                  Dalam bahasa Inggris, kata kerja memiliki bentuk yang berbeda sesuai waktunya:
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="bg-sky-50 border border-sky-200 rounded-2xl p-5">
                  <div className="inline-block px-3 py-1 rounded-lg bg-sky-600 text-white text-xs font-bold mb-2">
                    V1 = Verb 1 (Base Form)
                  </div>
                  <p className="text-sm text-sky-950 font-medium">
                    Bentuk dasar kata kerja. Digunakan untuk kegiatan sekarang atau kebiasaan (Today / Every day).
                  </p>
                  <div className="mt-3 flex gap-3 text-sm font-bold text-sky-900">
                    <span className="bg-white px-3 py-1.5 rounded-lg border border-sky-200">
                      V1: Play
                    </span>
                    <span className="bg-white px-3 py-1.5 rounded-lg border border-sky-200">
                      V1: Eat
                    </span>
                  </div>
                </div>

                <div className="bg-amber-50 border border-amber-200 rounded-2xl p-5">
                  <div className="inline-block px-3 py-1 rounded-lg bg-amber-600 text-white text-xs font-bold mb-2">
                    V2 = Verb 2 (Past Form)
                  </div>
                  <p className="text-sm text-amber-950 font-medium">
                    Bentuk kata kerja untuk menceritakan kegiatan yang sudah terjadi di masa lalu (Yesterday / Last night).
                  </p>
                  <div className="mt-3 flex gap-3 text-sm font-bold text-amber-900">
                    <span className="bg-white px-3 py-1.5 rounded-lg border border-amber-200">
                      V2: Played
                    </span>
                    <span className="bg-white px-3 py-1.5 rounded-lg border border-amber-200">
                      V2: Ate
                    </span>
                  </div>
                </div>
              </div>

              {/* Two Types Explanation */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="bg-emerald-50/70 border border-emerald-200 rounded-2xl p-5 space-y-2">
                  <h3 className="font-bold text-emerald-900 text-lg">
                    1. Regular Verbs (Kata Kerja Beraturan)
                  </h3>
                  <p className="text-sm text-emerald-900">
                    Biasanya cukup ditambahkan <strong>-ed</strong> di akhir kata untuk membentuk V2.
                  </p>
                  <div className="bg-white rounded-xl p-3 border border-emerald-200 text-sm space-y-1">
                    <div>
                      Today, I <strong>play</strong> football.
                    </div>
                    <div className="text-emerald-700 font-bold">
                      Yesterday, I <strong>played</strong> football.
                    </div>
                  </div>
                </div>

                <div className="bg-rose-50/70 border border-rose-200 rounded-2xl p-5 space-y-2">
                  <h3 className="font-bold text-rose-900 text-lg">
                    2. Irregular Verbs (Tidak Beraturan)
                  </h3>
                  <p className="text-sm text-rose-900">
                    Berubah bentuk dengan cara khusus dan <strong>tidak</strong> mengikuti pola penambahan -ed!
                  </p>
                  <div className="bg-white rounded-xl p-3 border border-rose-200 text-sm space-y-1">
                    <div>
                      Today, I <strong>eat</strong> rice.
                    </div>
                    <div className="text-rose-700 font-bold">
                      Yesterday, I <strong>ate</strong> rice.
                    </div>
                  </div>
                </div>
              </div>

              {/* Filterable Verb Cards */}
              <div className="space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <h3 className="text-lg font-bold text-slate-900">
                    Kartu Belajar 10 Pasang V1 &amp; V2 ({learnedVerbIds.length}/10 Dipelajari)
                  </h3>
                  <div className="flex flex-wrap gap-2">
                    {[
                      { key: 'all' as const, label: 'Semua (10)' },
                      { key: 'regular' as const, label: 'Regular (+ed)' },
                      { key: 'irregular' as const, label: 'Irregular (Unik)' },
                    ].map((f) => (
                      <button
                        key={f.key}
                        onClick={() => setVerbTypeFilter(f.key)}
                        className={`px-3.5 py-1.5 rounded-xl text-xs font-bold cursor-pointer ${
                          verbTypeFilter === f.key
                            ? 'bg-slate-900 text-white'
                            : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                        }`}
                      >
                        {f.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {filteredVerbs.map((verb) => {
                    const isLearned = learnedVerbIds.includes(verb.id);
                    return (
                      <div
                        key={verb.id}
                        className={`rounded-2xl border p-5 flex flex-col justify-between transition-colors ${
                          isLearned
                            ? 'bg-amber-50/70 border-amber-300'
                            : 'bg-slate-50 border-slate-200'
                        }`}
                      >
                        <div>
                          <div className="flex items-start justify-between gap-2 mb-3">
                            <span className="text-3xl">{verb.icon}</span>
                            <span
                              className={`px-2.5 py-1 rounded-lg text-[11px] font-bold uppercase ${
                                verb.type === 'regular'
                                  ? 'bg-emerald-100 text-emerald-800'
                                  : 'bg-rose-100 text-rose-800'
                              }`}
                            >
                              {verb.type === 'regular' ? 'Regular (+ed)' : 'Irregular'}
                            </span>
                          </div>

                          <div className="text-xl font-bold text-slate-900">
                            {verb.v1} <span className="text-slate-400 mx-1">→</span>{' '}
                            <span className="text-amber-700">{verb.v2}</span>
                          </div>
                          <div className="text-sm font-bold text-sky-700 mt-0.5">
                            {verb.indonesian}
                          </div>

                          <div className="mt-3 pt-3 border-t border-slate-200/80 text-xs space-y-1 text-slate-600">
                            <div>
                              <span className="font-bold text-sky-700">V1:</span>{' '}
                              {verb.todaySentence}
                            </div>
                            <div>
                              <span className="font-bold text-amber-700">V2:</span>{' '}
                              {verb.yesterdaySentence}
                            </div>
                          </div>
                        </div>

                        <button
                          onClick={() => handleLearnVerb(verb)}
                          className={`mt-4 w-full py-2.5 rounded-xl font-bold text-xs transition-colors cursor-pointer ${
                            isLearned
                              ? 'bg-amber-600 text-white'
                              : 'bg-white border border-slate-300 text-slate-700 hover:bg-slate-100'
                          }`}
                        >
                          {isLearned ? '🔊 Sudah Dipelajari (+10 ⭐)' : '🔊 Pelajari & Dengarkan (+10 ⭐)'}
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            </section>

            {/* Section D: V1 vs V2 in Sentences + Time Machine Lab */}
            <section className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 space-y-6">
              <div>
                <p className="text-xs font-bold text-indigo-600 uppercase tracking-wider mb-1">
                  Bagian D · Kalimat &amp; Keterangan Waktu
                </p>
                <h2 className="text-2xl font-bold text-slate-900">V1 vs V2 in Sentences</h2>
                <p className="text-slate-600 mt-1">
                  Coba mesin waktu di bawah ini untuk melihat perubahan kata kerja dari{' '}
                  <strong>Today (V1)</strong> menjadi <strong>Yesterday (V2)</strong>!
                </p>
              </div>

              {/* Interactive Time Machine Sandbox */}
              <div className="bg-gradient-to-br from-slate-900 to-indigo-950 text-white rounded-3xl p-6 sm:p-8 space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="text-xs font-bold uppercase tracking-wider text-amber-300">
                    🕰️ Mesin Waktu Kalimat (Interactive Lab)
                  </div>
                  <div className="flex gap-1 bg-white/10 p-1 rounded-xl">
                    <button
                      onClick={() => setTimeMode('today')}
                      className={`px-4 py-1.5 rounded-lg text-xs font-bold cursor-pointer transition-colors ${
                        timeMode === 'today' ? 'bg-sky-500 text-white' : 'text-slate-300'
                      }`}
                    >
                      ☀️ Today (V1)
                    </button>
                    <button
                      onClick={() => setTimeMode('yesterday')}
                      className={`px-4 py-1.5 rounded-lg text-xs font-bold cursor-pointer transition-colors ${
                        timeMode === 'yesterday' ? 'bg-amber-500 text-white' : 'text-slate-300'
                      }`}
                    >
                      🕰️ Yesterday (V2)
                    </button>
                  </div>
                </div>

                <div className="flex flex-wrap gap-2">
                  {V1_V2_VERBS.map((v) => (
                    <button
                      key={v.id}
                      onClick={() => setSelectedLabVerbId(v.id)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer border transition-colors ${
                        selectedLabVerbId === v.id
                          ? 'bg-white text-slate-900 border-white'
                          : 'bg-white/10 text-slate-200 border-white/15 hover:bg-white/20'
                      }`}
                    >
                      {v.icon} {v.v1}
                    </button>
                  ))}
                </div>

                <div className="bg-white/10 border border-white/15 rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <div className="text-xs font-bold text-amber-300 uppercase mb-1">
                      {timeMode === 'today' ? 'Base Form (V1)' : 'Past Form (V2)'} ·{' '}
                      {activeLabVerb.type === 'regular' ? 'Regular Verb (+ed)' : 'Irregular Verb'}
                    </div>
                    <div className="text-2xl sm:text-3xl font-bold">
                      {timeMode === 'today'
                        ? activeLabVerb.todaySentence
                        : activeLabVerb.yesterdaySentence}
                    </div>
                    <div className="text-sm text-slate-300 mt-1">
                      {timeMode === 'today'
                        ? activeLabVerb.todayIdn
                        : activeLabVerb.yesterdayIdn}
                    </div>
                  </div>
                  <button
                    onClick={() =>
                      speakText(
                        timeMode === 'today'
                          ? activeLabVerb.todaySentence
                          : activeLabVerb.yesterdaySentence
                      )
                    }
                    className="px-5 py-3 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-sm shrink-0 cursor-pointer"
                  >
                    🔊 Dengarkan
                  </button>
                </div>
              </div>

              {/* Comparison Table */}
              <div className="space-y-3">
                {SENTENCE_COMPARISONS.map((pair, idx) => (
                  <div
                    key={idx}
                    className="grid grid-cols-1 md:grid-cols-2 gap-3 bg-slate-50 border border-slate-200 rounded-2xl p-4"
                  >
                    <button
                      onClick={() => speakText(pair.today)}
                      className="bg-white hover:bg-sky-50 border border-sky-200 rounded-xl p-4 text-left flex items-center justify-between gap-3 cursor-pointer"
                    >
                      <div>
                        <div className="text-[11px] font-bold text-sky-600 uppercase">
                          V1 – Today ({pair.verbV1})
                        </div>
                        <div className="text-base font-bold text-slate-900 mt-0.5">
                          {pair.icon} {pair.today}
                        </div>
                        <div className="text-xs text-slate-500 mt-0.5">{pair.todayIdn}</div>
                      </div>
                      <span>🔊</span>
                    </button>

                    <button
                      onClick={() => speakText(pair.yesterday)}
                      className="bg-white hover:bg-amber-50 border border-amber-200 rounded-xl p-4 text-left flex items-center justify-between gap-3 cursor-pointer"
                    >
                      <div>
                        <div className="text-[11px] font-bold text-amber-600 uppercase">
                          V2 – Yesterday ({pair.verbV2})
                        </div>
                        <div className="text-base font-bold text-slate-900 mt-0.5">
                          {pair.icon} {pair.yesterday}
                        </div>
                        <div className="text-xs text-slate-500 mt-0.5">{pair.yesterdayIdn}</div>
                      </div>
                      <span>🔊</span>
                    </button>
                  </div>
                ))}
              </div>

              {/* Time Expressions */}
              <div>
                <h3 className="text-base font-bold text-slate-900 mb-3">
                  Time Expressions (Penanda Waktu):
                </h3>
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                  {TIME_EXPRESSIONS.map((t) => (
                    <button
                      key={t.en}
                      onClick={() => speakText(t.en)}
                      className={`p-4 rounded-2xl border text-left cursor-pointer transition-colors ${
                        t.tense === 'V1'
                          ? 'bg-sky-50 border-sky-200 hover:bg-sky-100'
                          : 'bg-amber-50 border-amber-200 hover:bg-amber-100'
                      }`}
                    >
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-xl">{t.icon}</span>
                        <span
                          className={`text-[10px] font-bold px-2 py-0.5 rounded-md ${
                            t.tense === 'V1'
                              ? 'bg-sky-600 text-white'
                              : 'bg-amber-600 text-white'
                          }`}
                        >
                          Pakai {t.tense}
                        </span>
                      </div>
                      <div className="font-bold text-slate-900 text-sm">{t.en}</div>
                      <div className="text-xs text-slate-600">{t.idn}</div>
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex justify-end">
                <button
                  onClick={() => setActiveTab('match')}
                  className="px-6 py-3 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-bold text-sm cursor-pointer"
                >
                  Lanjut ke Bagian E: Verb Matching Challenge ➡️
                </button>
              </div>
            </section>
          </div>
        )}

        {/* TAB 2: SECTION E — VERB MATCHING CHALLENGE */}
        {activeTab === 'match' && (
          <section className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <p className="text-xs font-bold text-amber-600 uppercase tracking-wider mb-1">
                  Bagian E · Verb Matching Challenge
                </p>
                <h2 className="text-2xl font-bold text-slate-900">
                  Match V1 with the correct V2! (8 Pasang)
                </h2>
                <p className="text-sm text-slate-600 mt-1">
                  Klik kata <strong>V1</strong> di sebelah kiri, lalu klik pasangannya (<strong>V2</strong>)
                  di sebelah kanan!
                </p>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-sm font-bold text-slate-700 bg-slate-100 px-4 py-2 rounded-xl tabular-nums">
                  Benar: {matchCorrectCount} / 8
                </span>
                <button
                  onClick={handleResetMatching}
                  className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-sm cursor-pointer"
                >
                  Reset
                </button>
                <button
                  onClick={handleCheckMatching}
                  className="px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-bold text-sm cursor-pointer"
                >
                  Periksa
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Left Column: V1 */}
              <div className="space-y-2.5">
                <div className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">
                  1. Pilih Kata Kerja V1:
                </div>
                {MATCHING_PAIRS.map((pair) => {
                  const chosenV2 = matchedMap[pair.id];
                  const isSelected = selectedLeftId === pair.id;
                  const isCorrect = matchChecked && chosenV2 === pair.v2;
                  const isWrong = matchChecked && chosenV2 && chosenV2 !== pair.v2;

                  return (
                    <button
                      key={pair.id}
                      onClick={() => setSelectedLeftId(isSelected ? null : pair.id)}
                      className={`w-full p-4 rounded-2xl border-2 text-left flex items-center justify-between gap-3 transition-all cursor-pointer ${
                        isSelected
                          ? 'bg-amber-50 border-amber-500 ring-2 ring-amber-200'
                          : isCorrect
                          ? 'bg-emerald-50 border-emerald-400'
                          : isWrong
                          ? 'bg-rose-50 border-rose-400'
                          : chosenV2
                          ? 'bg-sky-50 border-sky-300'
                          : 'bg-slate-50 border-slate-200 hover:border-amber-300'
                      }`}
                    >
                      <div>
                        <span className="text-xs font-bold text-slate-400 mr-2">#{pair.id}</span>
                        <span className="font-bold text-slate-900 text-lg">{pair.v1}</span>
                        <span className="text-xs text-slate-500 ml-2">({pair.idn})</span>
                      </div>
                      <div className="text-sm font-bold">
                        {chosenV2 ? (
                          <span
                            className={`px-3 py-1 rounded-lg ${
                              isCorrect
                                ? 'bg-emerald-600 text-white'
                                : isWrong
                                ? 'bg-rose-600 text-white'
                                : 'bg-sky-600 text-white'
                            }`}
                          >
                            → {chosenV2}
                          </span>
                        ) : (
                          <span className="text-xs text-slate-400">Belum dipilih</span>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* Right Column: V2 Choices */}
              <div className="space-y-2.5">
                <div className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">
                  2. Klik Pasangan V2 yang Cocok:
                </div>
                {MATCHING_V2_CHOICES.map((choice) => {
                  const usedByPair = MATCHING_PAIRS.find(
                    (p) => matchedMap[p.id] === choice.v2
                  );
                  return (
                    <button
                      key={choice.letter}
                      onClick={() => handleSelectRightMatch(choice.v2)}
                      disabled={selectedLeftId === null}
                      className={`w-full p-4 rounded-2xl border-2 text-left flex items-center justify-between gap-3 transition-all ${
                        selectedLeftId !== null
                          ? 'cursor-pointer hover:border-amber-500 hover:bg-amber-50 bg-white border-slate-200'
                          : usedByPair
                          ? 'bg-sky-50/70 border-sky-200 text-sky-900'
                          : 'bg-slate-50 border-slate-200 text-slate-700 opacity-80'
                      }`}
                    >
                      <div>
                        <span className="inline-block w-7 font-bold text-slate-400">
                          {choice.letter}.
                        </span>
                        <span className="font-bold text-lg">{choice.v2}</span>
                      </div>
                      {usedByPair && (
                        <span className="text-xs font-bold text-sky-700 bg-sky-100 px-2.5 py-1 rounded-lg">
                          Dipasangkan dengan #{usedByPair.id} ({usedByPair.v1})
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            {matchChecked && (
              <div
                className={`rounded-2xl p-4 border text-sm font-medium ${
                  matchCorrectCount === 8
                    ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                    : 'bg-amber-50 border-amber-200 text-amber-900'
                }`}
              >
                {matchCorrectCount === 8
                  ? '🎉 Luar biasa! Semua 8 pasangan V1 dan V2 benar sempurna!'
                  : `Kamu menjawab ${matchCorrectCount} dari 8 pasangan dengan tepat. Periksa yang berwarna merah lalu klik "Periksa" lagi ya!`}
              </div>
            )}

            <div className="flex justify-end">
              <button
                onClick={() => setActiveTab('mcq')}
                className="px-6 py-3 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-bold text-sm cursor-pointer"
              >
                Lanjut ke Bagian F: Pilihan Ganda (12 Soal) ➡️
              </button>
            </div>
          </section>
        )}

        {/* TAB 3: SECTION F — MULTIPLE CHOICE (12 QUESTIONS) */}
        {activeTab === 'mcq' && (
          <section className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <p className="text-xs font-bold text-amber-600 uppercase tracking-wider mb-1">
                  Bagian F · Multiple Choice
                </p>
                <h2 className="text-2xl font-bold text-slate-900">
                  Choose the correct answer! (12 Soal)
                </h2>
              </div>
              <div className="text-sm font-bold text-slate-700 bg-slate-100 px-4 py-2 rounded-xl tabular-nums">
                Benar: {mcqCorrectCount} / {VERB_MCQ_QUESTIONS.length}
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              {VERB_MCQ_QUESTIONS.map((q, idx) => {
                const isChecked = mcqChecked[q.id];
                const isCorrect = isChecked && mcqAnswers[q.id] === q.answer;
                return (
                  <button
                    key={q.id}
                    onClick={() => setMcqIdx(idx)}
                    className={`w-10 h-10 rounded-xl font-bold text-sm tabular-nums transition-colors cursor-pointer border ${
                      mcqIdx === idx
                        ? 'bg-amber-600 text-white border-amber-600'
                        : isChecked
                        ? isCorrect
                          ? 'bg-emerald-50 text-emerald-700 border-emerald-300'
                          : 'bg-rose-50 text-rose-700 border-rose-300'
                        : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    {q.id}
                  </button>
                );
              })}
            </div>

            <div className="bg-slate-50 rounded-2xl border border-slate-200 p-6 sm:p-8 space-y-6">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <div className="text-xs font-bold text-slate-500 uppercase mb-2 tabular-nums">
                    Soal Nomor {currentMcq.id} dari {VERB_MCQ_QUESTIONS.length}
                  </div>
                  <h3 className="text-2xl sm:text-3xl font-bold text-slate-900">
                    {currentMcqChecked &&
                    currentMcqSelected === currentMcq.answer &&
                    currentMcq.prompt.includes('_____')
                      ? currentMcq.prompt.replace('_____', currentMcq.answer)
                      : currentMcq.prompt}
                  </h3>
                </div>
                <button
                  onClick={() =>
                    speakText(
                      currentMcqChecked &&
                        currentMcqSelected === currentMcq.answer &&
                        currentMcq.prompt.includes('_____')
                        ? currentMcq.prompt.replace('_____', currentMcq.answer)
                        : currentMcq.prompt.replace('_____', 'blank')
                    )
                  }
                  className="px-3 py-2 rounded-xl bg-white border border-slate-200 hover:bg-amber-50 text-amber-700 text-xs font-bold shrink-0 cursor-pointer"
                >
                  🔊 Baca
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {currentMcq.options.map((opt) => {
                  const selected = currentMcqSelected === opt.value;
                  const isCorrectOption = opt.value === currentMcq.answer;
                  let styleClass =
                    'bg-white border-slate-200 text-slate-800 hover:border-amber-400 hover:bg-amber-50';
                  if (currentMcqChecked) {
                    if (isCorrectOption) {
                      styleClass = 'bg-emerald-50 border-emerald-500 text-emerald-900';
                    } else if (selected && !isCorrectOption) {
                      styleClass = 'bg-rose-50 border-rose-500 text-rose-900';
                    }
                  }

                  return (
                    <button
                      key={opt.label}
                      onClick={() => handleMcqSelect(currentMcq.id, opt.value)}
                      className={`p-4 rounded-xl border-2 text-left font-bold text-base sm:text-lg flex items-center justify-between transition-colors cursor-pointer ${styleClass}`}
                    >
                      <span>
                        <span className="inline-block w-7 text-slate-400 font-bold">
                          {opt.label}.
                        </span>
                        {opt.value}
                      </span>
                      {currentMcqChecked && isCorrectOption && (
                        <span className="text-sm shrink-0 ml-2">✓ Benar</span>
                      )}
                      {currentMcqChecked && selected && !isCorrectOption && (
                        <span className="text-sm shrink-0 ml-2">✕ Salah</span>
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
                  <div className="font-bold mb-1">
                    {currentMcqSelected === currentMcq.answer
                      ? '✓ Jawaban Tepat!'
                      : `✕ Jawaban yang tepat adalah "${currentMcq.answer}".`}
                  </div>
                  <div>{currentMcq.explanationIdn}</div>
                </div>
              )}

              <div className="flex items-center justify-between pt-2">
                <button
                  onClick={() => setMcqIdx((i) => Math.max(0, i - 1))}
                  disabled={mcqIdx === 0}
                  className="px-5 py-2.5 rounded-xl bg-white border border-slate-200 text-slate-700 font-bold text-sm disabled:opacity-40 cursor-pointer"
                >
                  ⬅️ Sebelumnya
                </button>
                {mcqIdx < VERB_MCQ_QUESTIONS.length - 1 ? (
                  <button
                    onClick={() => setMcqIdx((i) => i + 1)}
                    className="px-5 py-2.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-bold text-sm cursor-pointer"
                  >
                    Soal Berikutnya ➡️
                  </button>
                ) : (
                  <button
                    onClick={() => setActiveTab('blanks')}
                    className="px-5 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-700 text-white font-bold text-sm cursor-pointer"
                  >
                    Lanjut ke Bagian G–H (Isian &amp; Kalimat) ➡️
                  </button>
                )}
              </div>
            </div>
          </section>
        )}

        {/* TAB 4: SECTIONS G & H */}
        {activeTab === 'blanks' && (
          <div className="space-y-8">
            {/* Section G: Fill in the Blanks */}
            <section className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 space-y-6">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                  <p className="text-xs font-bold text-amber-600 uppercase tracking-wider mb-1">
                    Bagian G · Fill in the Blanks
                  </p>
                  <h2 className="text-2xl font-bold text-slate-900">
                    Ubah Bentuk Kata Kerja V1 ↔ V2 (15 Soal)
                  </h2>
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-sm font-bold text-slate-700 bg-slate-100 px-4 py-2 rounded-xl tabular-nums">
                    Benar: {blanksCorrectCount} / 15
                  </span>
                  <button
                    onClick={handleCheckAllBlanks}
                    className="px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-bold text-sm cursor-pointer whitespace-nowrap"
                  >
                    Periksa Semua
                  </button>
                </div>
              </div>

              <div className="flex flex-wrap gap-2">
                {[
                  { key: 'all' as const, label: 'Semua (1–15)' },
                  { key: 1 as const, label: 'Part 1: Tulis V2 (1–8)' },
                  { key: 2 as const, label: 'Part 2: Tulis V1 (9–15)' },
                ].map((p) => (
                  <button
                    key={String(p.key)}
                    onClick={() => setBlankPartFilter(p.key)}
                    className={`px-4 py-2 rounded-xl text-xs font-bold cursor-pointer ${
                      blankPartFilter === p.key
                        ? 'bg-slate-900 text-white'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
                  >
                    {p.label}
                  </button>
                ))}
              </div>

              <div className="space-y-4">
                {filteredBlanks.map((item, idx) => {
                  const prevPart = idx > 0 ? filteredBlanks[idx - 1].part : null;
                  const showHeader = item.part !== prevPart;
                  const val = blankAnswers[item.id] || '';
                  const isChecked = !!blankChecked[item.id];
                  const isCorrect = isChecked && normalize(val) === normalize(item.answer);

                  return (
                    <React.Fragment key={item.id}>
                      {showHeader && (
                        <div className="pt-2">
                          <h3 className="text-base font-bold text-amber-800">{item.partTitle}</h3>
                        </div>
                      )}
                      <div
                        className={`rounded-2xl border p-4 sm:p-5 space-y-3 ${
                          isChecked
                            ? isCorrect
                              ? 'bg-emerald-50/50 border-emerald-300'
                              : 'bg-rose-50/50 border-rose-300'
                            : 'bg-slate-50 border-slate-200'
                        }`}
                      >
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                          <div className="flex flex-wrap items-center gap-2 text-lg font-bold text-slate-900">
                            <span className="text-xs font-bold text-slate-400 w-6">
                              #{item.id}
                            </span>
                            <span
                              className={`px-2.5 py-0.5 rounded-lg text-xs font-bold ${
                                item.direction === 'to_v2'
                                  ? 'bg-sky-100 text-sky-800'
                                  : 'bg-amber-100 text-amber-800'
                              }`}
                            >
                              {item.direction === 'to_v2' ? 'V1' : 'V2'}
                            </span>
                            <span>{item.given}</span>
                            <span className="text-slate-400">→</span>
                            <input
                              type="text"
                              value={val}
                              onChange={(e) => {
                                const nextVal = e.target.value;
                                setBlankAnswers((prev) => ({ ...prev, [item.id]: nextVal }));
                                if (blankChecked[item.id]) {
                                  setBlankChecked((prev) => ({ ...prev, [item.id]: false }));
                                }
                              }}
                              placeholder={item.direction === 'to_v2' ? 'Tulis V2...' : 'Tulis V1...'}
                              className="px-3 py-1.5 rounded-xl border border-slate-300 bg-white text-base font-bold text-slate-900 w-36 outline-none focus:border-amber-500"
                            />
                            <span
                              className={`px-2.5 py-0.5 rounded-lg text-xs font-bold ${
                                item.direction === 'to_v2'
                                  ? 'bg-amber-100 text-amber-800'
                                  : 'bg-sky-100 text-sky-800'
                              }`}
                            >
                              {item.direction === 'to_v2' ? 'V2' : 'V1'}
                            </span>
                          </div>

                          <div className="flex items-center gap-2 flex-wrap">
                            {item.suggestions.map((s) => (
                              <button
                                key={s}
                                onClick={() => {
                                  setBlankAnswers((prev) => ({ ...prev, [item.id]: s }));
                                  setBlankChecked((prev) => ({ ...prev, [item.id]: true }));
                                  if (normalize(s) === normalize(item.answer)) {
                                    grantOnce(`blank_${item.id}`, 8, `Tepat! ${item.answer} ✨`);
                                  }
                                }}
                                className={`px-3 py-1.5 rounded-lg text-xs font-bold border cursor-pointer ${
                                  normalize(val) === normalize(s)
                                    ? 'bg-slate-900 text-white border-slate-900'
                                    : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
                                }`}
                              >
                                {s}
                              </button>
                            ))}
                            <button
                              onClick={() => handleCheckBlank(item.id)}
                              className="px-3.5 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold cursor-pointer"
                            >
                              Cek
                            </button>
                          </div>
                        </div>

                        {isChecked && (
                          <div
                            className={`text-xs font-medium ${
                              isCorrect ? 'text-emerald-800' : 'text-rose-800'
                            }`}
                          >
                            {isCorrect ? '✓ Benar! ' : `✕ Jawaban yang tepat: ${item.answer}. `}
                            {item.explanationIdn}
                          </div>
                        )}
                      </div>
                    </React.Fragment>
                  );
                })}
              </div>
            </section>

            {/* Section H: Complete the Sentences (8 questions) */}
            <section className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <p className="text-xs font-bold text-sky-600 uppercase tracking-wider mb-1">
                    Bagian H · Complete the Sentences
                  </p>
                  <h2 className="text-2xl font-bold text-slate-900">
                    Pilih Kata Kerja yang Tepat! (8 Soal)
                  </h2>
                </div>
                <div className="text-sm font-bold text-slate-700 bg-slate-100 px-4 py-2 rounded-xl tabular-nums">
                  Benar: {completeCorrectCount} / 8
                </div>
              </div>

              <div className="space-y-4">
                {COMPLETE_SENTENCES.map((item) => {
                  const selected = completeAnswers[item.id] || '';
                  const isChecked = !!completeChecked[item.id];
                  const isCorrect = isChecked && normalize(selected) === normalize(item.answer);
                  const fullSentence = `${item.before}${selected || item.answer}${item.after}`;

                  return (
                    <div
                      key={item.id}
                      className={`rounded-2xl border p-5 space-y-3 ${
                        isChecked
                          ? isCorrect
                            ? 'bg-emerald-50/50 border-emerald-300'
                            : 'bg-rose-50/50 border-rose-300'
                          : 'bg-slate-50 border-slate-200'
                      }`}
                    >
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div className="text-base sm:text-lg font-bold text-slate-900">
                          <span className="text-xs text-slate-400 mr-2">#{item.id}</span>
                          {item.before}
                          <span className="inline-block min-w-[85px] text-center px-3 py-0.5 mx-1 rounded-lg bg-white border border-slate-300 text-amber-700">
                            {selected || '_____'}
                          </span>
                          {item.after}
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          {item.choices.map((choice) => (
                            <button
                              key={choice}
                              onClick={() => handleSelectComplete(item.id, choice)}
                              className={`px-4 py-2 rounded-xl text-sm font-bold border-2 cursor-pointer transition-colors ${
                                selected === choice
                                  ? isChecked
                                    ? choice === item.answer
                                      ? 'bg-emerald-600 text-white border-emerald-600'
                                      : 'bg-rose-600 text-white border-rose-600'
                                    : 'bg-slate-900 text-white border-slate-900'
                                  : 'bg-white text-slate-800 border-slate-200 hover:border-amber-400'
                              }`}
                            >
                              {choice}
                            </button>
                          ))}
                          <button
                            onClick={() => speakText(fullSentence)}
                            className="px-3 py-2 rounded-xl bg-white border border-slate-200 hover:bg-amber-50 text-xs font-bold cursor-pointer"
                            title="Dengarkan kalimat"
                          >
                            🔊
                          </button>
                        </div>
                      </div>

                      {isChecked && (
                        <div
                          className={`text-xs font-medium ${
                            isCorrect ? 'text-emerald-800' : 'text-rose-800'
                          }`}
                        >
                          {isCorrect ? '✓ Benar! ' : `✕ Jawaban tepat: "${item.answer}". `}
                          {item.explanationIdn}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              <div className="flex justify-end">
                <button
                  onClick={() => setActiveTab('detective')}
                  className="px-6 py-3 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-bold text-sm cursor-pointer"
                >
                  Lanjut ke Bagian I–J &amp; Bonus: Verb Detective ➡️
                </button>
              </div>
            </section>
          </div>
        )}

        {/* TAB 5: SECTIONS I, J & BONUS */}
        {activeTab === 'detective' && (
          <div className="space-y-8">
            {/* Section I: Verb Detective */}
            <section className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <p className="text-xs font-bold text-indigo-600 uppercase tracking-wider mb-1">
                    Bagian I · Verb Detective
                  </p>
                  <h2 className="text-2xl font-bold text-slate-900">
                    Temukan Kata Kerja V1 &amp; V2 dalam Kalimat! (5 Soal)
                  </h2>
                </div>
                <div className="text-sm font-bold text-slate-700 bg-slate-100 px-4 py-2 rounded-xl tabular-nums">
                  Benar: {detectiveCorrectCount} / 5
                </div>
              </div>

              <div className="bg-indigo-50 border border-indigo-200 rounded-2xl p-4 text-sm text-indigo-950">
                <strong>Contoh:</strong> Sentence: <em>I played football.</em> →{' '}
                <strong>V1: Play</strong> · <strong>V2: Played</strong>
              </div>

              <div className="space-y-4">
                {VERB_DETECTIVE_ITEMS.map((item) => {
                  const ans = detectiveAnswers[item.id] || { v1: '', v2: '' };
                  const isChecked = !!detectiveChecked[item.id];
                  const isCorrect =
                    isChecked &&
                    normalize(ans.v1) === normalize(item.v1Answer) &&
                    normalize(ans.v2) === normalize(item.v2Answer);

                  return (
                    <div
                      key={item.id}
                      className={`rounded-2xl border p-5 space-y-4 ${
                        isChecked
                          ? isCorrect
                            ? 'bg-emerald-50/50 border-emerald-300'
                            : 'bg-rose-50/50 border-rose-300'
                          : 'bg-slate-50 border-slate-200'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-3">
                        <div>
                          <div className="text-lg font-bold text-slate-900">
                            {item.id}. {item.sentence}
                          </div>
                          <div className="text-xs text-slate-500">{item.indonesian}</div>
                        </div>
                        <button
                          onClick={() => speakText(item.sentence)}
                          className="px-3 py-1.5 rounded-xl bg-white border border-slate-200 text-xs font-bold cursor-pointer"
                        >
                          🔊 Baca
                        </button>
                      </div>

                      <div className="flex flex-wrap items-center gap-4">
                        <label className="flex items-center gap-2 text-sm font-bold text-slate-700">
                          <span className="px-2 py-0.5 rounded bg-sky-100 text-sky-800 text-xs">
                            V1
                          </span>
                          <input
                            type="text"
                            value={ans.v1}
                            onChange={(e) => {
                              const v1 = e.target.value;
                              setDetectiveAnswers((prev) => ({
                                ...prev,
                                [item.id]: { v1, v2: prev[item.id]?.v2 || '' },
                              }));
                            }}
                            placeholder="V1..."
                            className="px-3 py-2 rounded-xl border border-slate-300 bg-white w-32 font-bold outline-none focus:border-indigo-500"
                          />
                        </label>

                        <label className="flex items-center gap-2 text-sm font-bold text-slate-700">
                          <span className="px-2 py-0.5 rounded bg-amber-100 text-amber-800 text-xs">
                            V2
                          </span>
                          <input
                            type="text"
                            value={ans.v2}
                            onChange={(e) => {
                              const v2 = e.target.value;
                              setDetectiveAnswers((prev) => ({
                                ...prev,
                                [item.id]: { v1: prev[item.id]?.v1 || '', v2 },
                              }));
                            }}
                            placeholder="V2..."
                            className="px-3 py-2 rounded-xl border border-slate-300 bg-white w-32 font-bold outline-none focus:border-indigo-500"
                          />
                        </label>

                        <button
                          onClick={() => handleCheckDetective(item.id)}
                          className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold cursor-pointer"
                        >
                          Periksa Detektif 🔍
                        </button>
                      </div>

                      {isChecked && (
                        <div
                          className={`text-xs font-medium ${
                            isCorrect ? 'text-emerald-800' : 'text-rose-800'
                          }`}
                        >
                          {isCorrect
                            ? '✓ Detektif Hebat! '
                            : `✕ Jawaban tepat: V1 = ${item.v1Answer}, V2 = ${item.v2Answer}. `}
                          {item.explanationIdn}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </section>

            {/* Section J: My Verb Collection */}
            <section className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 space-y-6">
              <div>
                <p className="text-xs font-bold text-emerald-600 uppercase tracking-wider mb-1">
                  Bagian J · My Verb Collection
                </p>
                <h2 className="text-2xl font-bold text-slate-900">
                  Tulis 5 Kata Kerja V1, V2 &amp; Artinya!
                </h2>
                <p className="text-slate-600 mt-1 text-sm">
                  Kumpulkan 5 kata kerja favoritmu, lalu simpan ke <strong>My Scrapbook</strong>!
                </p>
              </div>

              <div className="flex flex-wrap gap-2">
                <span className="text-xs font-bold text-slate-500 self-center mr-1">
                  Ide Cepat:
                </span>
                {COLLECTION_SUGGESTIONS.slice(0, 6).map((s) => (
                  <button
                    key={s.v1}
                    onClick={() => {
                      const emptyIdx = collectionRows.findIndex(
                        (r) => !r.v1.trim() && !r.v2.trim()
                      );
                      const targetIdx = emptyIdx !== -1 ? emptyIdx : 0;
                      setCollectionRows((prev) =>
                        prev.map((row, idx) => (idx === targetIdx ? { ...s } : row))
                      );
                    }}
                    className="px-3 py-1 rounded-lg bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-emerald-800 text-xs font-bold cursor-pointer"
                  >
                    + {s.v1} / {s.v2}
                  </button>
                ))}
              </div>

              <div className="space-y-3">
                {collectionRows.map((row, idx) => (
                  <div
                    key={idx}
                    className="grid grid-cols-1 sm:grid-cols-12 gap-3 bg-slate-50 border border-slate-200 rounded-2xl p-3 items-center"
                  >
                    <div className="sm:col-span-1 text-xs font-bold text-slate-400 pl-2">
                      #{idx + 1}
                    </div>
                    <input
                      type="text"
                      value={row.v1}
                      onChange={(e) => handleUpdateCollectionRow(idx, 'v1', e.target.value)}
                      placeholder="V1 (contoh: Play)"
                      className="sm:col-span-3 px-3 py-2 rounded-xl border border-slate-300 bg-white text-sm font-bold outline-none focus:border-emerald-500"
                    />
                    <input
                      type="text"
                      value={row.v2}
                      onChange={(e) => handleUpdateCollectionRow(idx, 'v2', e.target.value)}
                      placeholder="V2 (contoh: Played)"
                      className="sm:col-span-4 px-3 py-2 rounded-xl border border-slate-300 bg-white text-sm font-bold outline-none focus:border-emerald-500"
                    />
                    <input
                      type="text"
                      value={row.indonesian}
                      onChange={(e) =>
                        handleUpdateCollectionRow(idx, 'indonesian', e.target.value)
                      }
                      placeholder="Indonesian (contoh: Bermain)"
                      className="sm:col-span-4 px-3 py-2 rounded-xl border border-slate-300 bg-white text-sm font-medium outline-none focus:border-emerald-500"
                    />
                  </div>
                ))}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3">
                <span className="text-xs font-bold text-slate-500">
                  Terisi: {collectionFilledCount} / 5 baris
                </span>
                <button
                  onClick={handleSaveCollectionToScrapbook}
                  className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm cursor-pointer"
                >
                  📓 Simpan ke Scrapbook (+30 ⭐)
                </button>
              </div>
              {collectionSavedNotice && (
                <div className="text-sm font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-xl p-3">
                  {collectionSavedNotice}
                </div>
              )}
            </section>

            {/* BONUS: Verb Master Challenge */}
            <section className="bg-gradient-to-br from-amber-50 to-yellow-50 rounded-3xl border-2 border-amber-300 p-6 sm:p-8 space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <p className="text-xs font-bold text-amber-700 uppercase tracking-wider mb-1">
                    BONUS · Tantangan Terakhir
                  </p>
                  <h2 className="text-2xl font-bold text-slate-900">
                    🏆 Verb Master Challenge!
                  </h2>
                  <p className="text-sm text-slate-700 mt-1">
                    Lengkapi kata kerja V1 atau V2 yang hilang di bawah ini!
                  </p>
                </div>
                <button
                  onClick={handleCheckBonus}
                  className="px-5 py-2.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-bold text-sm cursor-pointer shrink-0"
                >
                  Periksa Tantangan Bonus ✨
                </button>
              </div>

              <div className="space-y-3">
                {BONUS_CHALLENGE_ITEMS.map((item) => {
                  if (item.id === 1) {
                    return (
                      <div
                        key={item.id}
                        className="bg-white/80 border border-amber-200 rounded-2xl p-4 flex items-center gap-3 font-bold text-slate-800"
                      >
                        <span className="text-xs text-slate-400 w-6">#1</span>
                        <span className="text-sky-700">{item.left}</span>
                        <span className="text-slate-400">→</span>
                        <span className="text-amber-700">{item.right}</span>
                        <span className="text-xs bg-amber-100 text-amber-800 px-2.5 py-0.5 rounded-md ml-auto">
                          Contoh
                        </span>
                      </div>
                    );
                  }

                  const val = bonusAnswers[item.id] || '';
                  const isCorrect =
                    bonusChecked && normalize(val) === normalize(item.answer);

                  return (
                    <div
                      key={item.id}
                      className={`rounded-2xl border p-4 flex flex-wrap items-center gap-3 font-bold ${
                        bonusChecked
                          ? isCorrect
                            ? 'bg-emerald-50 border-emerald-300'
                            : 'bg-rose-50 border-rose-300'
                          : 'bg-white border-amber-200'
                      }`}
                    >
                      <span className="text-xs text-slate-400 w-6">#{item.id}</span>

                      {item.missing === 'v1' ? (
                        <>
                          <input
                            type="text"
                            value={val}
                            onChange={(e) =>
                              setBonusAnswers((prev) => ({
                                ...prev,
                                [item.id]: e.target.value,
                              }))
                            }
                            placeholder="V1..."
                            className="px-3 py-1.5 rounded-xl border border-slate-300 bg-white w-32 font-bold outline-none focus:border-amber-500"
                          />
                          <span className="text-slate-400">→</span>
                          <span className="text-amber-700 text-lg">{item.right}</span>
                        </>
                      ) : (
                        <>
                          <span className="text-sky-700 text-lg">{item.left}</span>
                          <span className="text-slate-400">→</span>
                          <input
                            type="text"
                            value={val}
                            onChange={(e) =>
                              setBonusAnswers((prev) => ({
                                ...prev,
                                [item.id]: e.target.value,
                              }))
                            }
                            placeholder="V2..."
                            className="px-3 py-1.5 rounded-xl border border-slate-300 bg-white w-32 font-bold outline-none focus:border-amber-500"
                          />
                        </>
                      )}

                      {bonusChecked && (
                        <span
                          className={`text-xs ml-auto ${
                            isCorrect ? 'text-emerald-700' : 'text-rose-700'
                          }`}
                        >
                          {isCorrect ? '✓ Benar!' : `✕ Jawaban: ${item.answer}`}
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>

              {bonusChecked && bonusCorrectCount === bonusQuestions.length && (
                <div className="bg-emerald-600 text-white rounded-2xl p-6 text-center space-y-2 shadow-md">
                  <div className="text-4xl">🎉🏆🕰️</div>
                  <h3 className="text-xl font-bold">Congratulations, Verb Explorer!</h3>
                  <p className="text-sm text-emerald-50">
                    You have discovered the secret of V1 and V2. Keep learning and become an English
                    Legend!
                  </p>
                </div>
              )}
            </section>
          </div>
        )}
      </div>
    </div>
  );
};

export default VerbAdventureIsland;
