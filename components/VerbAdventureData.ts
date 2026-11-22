export interface VerbIntroExample {
  v1: string;
  indonesian: string;
  icon: string;
}

export interface VerbPairItem {
  id: string;
  v1: string;
  v2: string;
  indonesian: string;
  type: 'regular' | 'irregular';
  icon: string;
  todaySentence: string;
  yesterdaySentence: string;
  todayIdn: string;
  yesterdayIdn: string;
}

export interface SentenceComparisonItem {
  today: string;
  yesterday: string;
  todayIdn: string;
  yesterdayIdn: string;
  verbV1: string;
  verbV2: string;
  icon: string;
}

export interface VerbMcqItem {
  id: number;
  prompt: string;
  options: { label: string; value: string }[];
  answer: string;
  explanationIdn: string;
}

export interface VerbBlankItem {
  id: number;
  part: 1 | 2;
  partTitle: string;
  given: string;
  direction: 'to_v2' | 'to_v1';
  answer: string;
  suggestions: string[];
  explanationIdn: string;
}

export interface CompleteSentenceItem {
  id: number;
  before: string;
  after: string;
  choices: [string, string];
  answer: string;
  timeHint: 'present' | 'past';
  explanationIdn: string;
}

export interface DetectiveItem {
  id: number;
  sentence: string;
  indonesian: string;
  v1Answer: string;
  v2Answer: string;
  explanationIdn: string;
}

export interface BonusChallengeItem {
  id: number;
  left: string | null;
  right: string | null;
  missing: 'v1' | 'v2';
  answer: string;
  hintIdn: string;
}

export const VERB_INTRO_EXAMPLES: VerbIntroExample[] = [
  { v1: 'Eat', indonesian: 'Makan', icon: '🍚' },
  { v1: 'Drink', indonesian: 'Minum', icon: '🥤' },
  { v1: 'Play', indonesian: 'Bermain', icon: '⚽' },
  { v1: 'Walk', indonesian: 'Berjalan', icon: '🚶' },
  { v1: 'Run', indonesian: 'Berlari', icon: '🏃' },
  { v1: 'Sleep', indonesian: 'Tidur', icon: '😴' },
  { v1: 'Read', indonesian: 'Membaca', icon: '📖' },
  { v1: 'Write', indonesian: 'Menulis', icon: '✍️' },
  { v1: 'Go', indonesian: 'Pergi', icon: '🏫' },
  { v1: 'See', indonesian: 'Melihat', icon: '👀' },
];

export const SECTION_A_PRACTICE = [
  { en: 'I eat rice.', idn: 'Saya makan nasi.', verb: 'eat', icon: '🍚' },
  { en: 'She reads a book.', idn: 'Dia membaca sebuah buku.', verb: 'reads', icon: '📖' },
  { en: 'They play football.', idn: 'Mereka bermain sepak bola.', verb: 'play', icon: '⚽' },
];

export const V1_V2_VERBS: VerbPairItem[] = [
  {
    id: 'play',
    v1: 'Play',
    v2: 'Played',
    indonesian: 'Bermain',
    type: 'regular',
    icon: '⚽',
    todaySentence: 'Today, I play football.',
    yesterdaySentence: 'Yesterday, I played football.',
    todayIdn: 'Hari ini, saya bermain sepak bola.',
    yesterdayIdn: 'Kemarin, saya bermain sepak bola.',
  },
  {
    id: 'walk',
    v1: 'Walk',
    v2: 'Walked',
    indonesian: 'Berjalan',
    type: 'regular',
    icon: '🚶',
    todaySentence: 'Today, I walk to the park.',
    yesterdaySentence: 'Yesterday, I walked to the park.',
    todayIdn: 'Hari ini, saya berjalan ke taman.',
    yesterdayIdn: 'Kemarin, saya berjalan ke taman.',
  },
  {
    id: 'watch',
    v1: 'Watch',
    v2: 'Watched',
    indonesian: 'Menonton',
    type: 'regular',
    icon: '📺',
    todaySentence: 'Today, I watch TV.',
    yesterdaySentence: 'Yesterday, I watched TV.',
    todayIdn: 'Hari ini, saya menonton TV.',
    yesterdayIdn: 'Kemarin, saya menonton TV.',
  },
  {
    id: 'clean',
    v1: 'Clean',
    v2: 'Cleaned',
    indonesian: 'Membersihkan',
    type: 'regular',
    icon: '🧹',
    todaySentence: 'Today, I clean my room.',
    yesterdaySentence: 'Yesterday, I cleaned my room.',
    todayIdn: 'Hari ini, saya membersihkan kamarku.',
    yesterdayIdn: 'Kemarin, saya membersihkan kamarku.',
  },
  {
    id: 'cook',
    v1: 'Cook',
    v2: 'Cooked',
    indonesian: 'Memasak',
    type: 'regular',
    icon: '🍳',
    todaySentence: 'Today, I cook soup.',
    yesterdaySentence: 'Yesterday, I cooked soup.',
    todayIdn: 'Hari ini, saya memasak sup.',
    yesterdayIdn: 'Kemarin, saya memasak sup.',
  },
  {
    id: 'eat',
    v1: 'Eat',
    v2: 'Ate',
    indonesian: 'Makan',
    type: 'irregular',
    icon: '🍎',
    todaySentence: 'Today, I eat rice.',
    yesterdaySentence: 'Yesterday, I ate rice.',
    todayIdn: 'Hari ini, saya makan nasi.',
    yesterdayIdn: 'Kemarin, saya makan nasi.',
  },
  {
    id: 'drink',
    v1: 'Drink',
    v2: 'Drank',
    indonesian: 'Minum',
    type: 'irregular',
    icon: '🥛',
    todaySentence: 'Today, I drink milk.',
    yesterdaySentence: 'Yesterday, I drank milk.',
    todayIdn: 'Hari ini, saya minum susu.',
    yesterdayIdn: 'Kemarin, saya minum susu.',
  },
  {
    id: 'go',
    v1: 'Go',
    v2: 'Went',
    indonesian: 'Pergi',
    type: 'irregular',
    icon: '🚌',
    todaySentence: 'Today, I go to school.',
    yesterdaySentence: 'Yesterday, I went to school.',
    todayIdn: 'Hari ini, saya pergi ke sekolah.',
    yesterdayIdn: 'Kemarin, saya pergi ke sekolah.',
  },
  {
    id: 'see',
    v1: 'See',
    v2: 'Saw',
    indonesian: 'Melihat',
    type: 'irregular',
    icon: '👀',
    todaySentence: 'Today, I see my friend.',
    yesterdaySentence: 'Yesterday, I saw my friend.',
    todayIdn: 'Hari ini, saya melihat temanku.',
    yesterdayIdn: 'Kemarin, saya melihat temanku.',
  },
  {
    id: 'write',
    v1: 'Write',
    v2: 'Wrote',
    indonesian: 'Menulis',
    type: 'irregular',
    icon: '✍️',
    todaySentence: 'Today, I write a letter.',
    yesterdaySentence: 'Yesterday, I wrote a letter.',
    todayIdn: 'Hari ini, saya menulis surat.',
    yesterdayIdn: 'Kemarin, saya menulis surat.',
  },
];

export const SENTENCE_COMPARISONS: SentenceComparisonItem[] = [
  {
    today: 'I play football.',
    yesterday: 'I played football.',
    todayIdn: 'Saya bermain sepak bola (hari ini/rutin).',
    yesterdayIdn: 'Saya bermain sepak bola (kemarin/lampau).',
    verbV1: 'play',
    verbV2: 'played',
    icon: '⚽',
  },
  {
    today: 'I eat an apple.',
    yesterday: 'I ate an apple.',
    todayIdn: 'Saya makan apel (hari ini/rutin).',
    yesterdayIdn: 'Saya makan apel (kemarin/lampau).',
    verbV1: 'eat',
    verbV2: 'ate',
    icon: '🍎',
  },
  {
    today: 'I drink milk.',
    yesterday: 'I drank milk.',
    todayIdn: 'Saya minum susu (hari ini/rutin).',
    yesterdayIdn: 'Saya minum susu (kemarin/lampau).',
    verbV1: 'drink',
    verbV2: 'drank',
    icon: '🥛',
  },
  {
    today: 'I go to school.',
    yesterday: 'I went to school.',
    todayIdn: 'Saya pergi ke sekolah (hari ini/rutin).',
    yesterdayIdn: 'Saya pergi ke sekolah (kemarin/lampau).',
    verbV1: 'go',
    verbV2: 'went',
    icon: '🏫',
  },
  {
    today: 'I watch TV.',
    yesterday: 'I watched TV.',
    todayIdn: 'Saya menonton TV (hari ini/rutin).',
    yesterdayIdn: 'Saya menonton TV (kemarin/lampau).',
    verbV1: 'watch',
    verbV2: 'watched',
    icon: '📺',
  },
];

export const TIME_EXPRESSIONS = [
  { en: 'Today', idn: 'Hari ini', tense: 'V1' as const, icon: '☀️' },
  { en: 'Every day', idn: 'Setiap hari', tense: 'V1' as const, icon: '📅' },
  { en: 'Yesterday', idn: 'Kemarin', tense: 'V2' as const, icon: '🕰️' },
  { en: 'Last night', idn: 'Tadi malam', tense: 'V2' as const, icon: '🌙' },
  { en: 'Last Sunday', idn: 'Minggu lalu', tense: 'V2' as const, icon: '📆' },
];

export const MATCHING_PAIRS = [
  { id: 1, v1: 'Eat', v2: 'Ate', idn: 'Makan' },
  { id: 2, v1: 'Play', v2: 'Played', idn: 'Bermain' },
  { id: 3, v1: 'Go', v2: 'Went', idn: 'Pergi' },
  { id: 4, v1: 'Drink', v2: 'Drank', idn: 'Minum' },
  { id: 5, v1: 'Watch', v2: 'Watched', idn: 'Menonton' },
  { id: 6, v1: 'See', v2: 'Saw', idn: 'Melihat' },
  { id: 7, v1: 'Write', v2: 'Wrote', idn: 'Menulis' },
  { id: 8, v1: 'Walk', v2: 'Walked', idn: 'Berjalan' },
];

export const MATCHING_V2_CHOICES = [
  { letter: 'A', v2: 'Went' },
  { letter: 'B', v2: 'Drank' },
  { letter: 'C', v2: 'Played' },
  { letter: 'D', v2: 'Ate' },
  { letter: 'E', v2: 'Watched' },
  { letter: 'F', v2: 'Wrote' },
  { letter: 'G', v2: 'Saw' },
  { letter: 'H', v2: 'Walked' },
];

export const VERB_MCQ_QUESTIONS: VerbMcqItem[] = [
  {
    id: 1,
    prompt: 'What is the V2 of PLAY?',
    options: [
      { label: 'A', value: 'Playing' },
      { label: 'B', value: 'Played' },
      { label: 'C', value: 'Plays' },
      { label: 'D', value: 'Play' },
    ],
    answer: 'Played',
    explanationIdn: '"Play" adalah regular verb, sehingga bentuk V2-nya ditambah -ed menjadi "Played".',
  },
  {
    id: 2,
    prompt: 'What is the V2 of EAT?',
    options: [
      { label: 'A', value: 'Eats' },
      { label: 'B', value: 'Eating' },
      { label: 'C', value: 'Ate' },
      { label: 'D', value: 'Eated' },
    ],
    answer: 'Ate',
    explanationIdn: '"Eat" adalah irregular verb (kata kerja tidak beraturan). V2-nya adalah "Ate", bukan "Eated".',
  },
  {
    id: 3,
    prompt: 'What is the V1 of WENT?',
    options: [
      { label: 'A', value: 'Go' },
      { label: 'B', value: 'Goes' },
      { label: 'C', value: 'Going' },
      { label: 'D', value: 'Gone' },
    ],
    answer: 'Go',
    explanationIdn: '"Went" adalah bentuk lampau (V2) dari kata kerja dasar (V1) "Go" (pergi).',
  },
  {
    id: 4,
    prompt: 'What is the V2 of DRINK?',
    options: [
      { label: 'A', value: 'Drinked' },
      { label: 'B', value: 'Drinks' },
      { label: 'C', value: 'Drank' },
      { label: 'D', value: 'Drinking' },
    ],
    answer: 'Drank',
    explanationIdn: '"Drink" termasuk irregular verb. Bentuk V2-nya adalah "Drank".',
  },
  {
    id: 5,
    prompt: 'Which word is a V2?',
    options: [
      { label: 'A', value: 'Play' },
      { label: 'B', value: 'Eat' },
      { label: 'C', value: 'Walk' },
      { label: 'D', value: 'Walked' },
    ],
    answer: 'Walked',
    explanationIdn: '"Walked" memiliki akhiran -ed yang menandakan bentuk lampau (V2). Play, Eat, dan Walk adalah V1.',
  },
  {
    id: 6,
    prompt: 'Which one is a regular verb pair?',
    options: [
      { label: 'A', value: 'Go – Went' },
      { label: 'B', value: 'Eat – Ate' },
      { label: 'C', value: 'Play – Played' },
      { label: 'D', value: 'See – Saw' },
    ],
    answer: 'Play – Played',
    explanationIdn: 'Regular verb membentuk V2 dengan menambah -ed. Jadi pasangan regular verb adalah "Play – Played".',
  },
  {
    id: 7,
    prompt: 'What is the V1 of SAW?',
    options: [
      { label: 'A', value: 'See' },
      { label: 'B', value: 'Saw' },
      { label: 'C', value: 'Seen' },
      { label: 'D', value: 'Seeing' },
    ],
    answer: 'See',
    explanationIdn: '"Saw" adalah bentuk V2 dari kata dasar (V1) "See" (melihat).',
  },
  {
    id: 8,
    prompt: 'Yesterday, I _____ football.',
    options: [
      { label: 'A', value: 'play' },
      { label: 'B', value: 'plays' },
      { label: 'C', value: 'played' },
      { label: 'D', value: 'playing' },
    ],
    answer: 'played',
    explanationIdn: 'Kata keterangan "Yesterday" (kemarin) menunjukkan masa lalu, jadi gunakan V2 → "played".',
  },
  {
    id: 9,
    prompt: 'Yesterday, she _____ an apple.',
    options: [
      { label: 'A', value: 'eat' },
      { label: 'B', value: 'eats' },
      { label: 'C', value: 'eating' },
      { label: 'D', value: 'ate' },
    ],
    answer: 'ate',
    explanationIdn: 'Karena ada kata "Yesterday", gunakan V2 dari "eat" yaitu "ate".',
  },
  {
    id: 10,
    prompt: 'What is the V2 of WRITE?',
    options: [
      { label: 'A', value: 'Writed' },
      { label: 'B', value: 'Writing' },
      { label: 'C', value: 'Wrote' },
      { label: 'D', value: 'Writes' },
    ],
    answer: 'Wrote',
    explanationIdn: '"Write" adalah irregular verb. Bentuk V2-nya adalah "Wrote".',
  },
  {
    id: 11,
    prompt: 'Which word means "pergi"?',
    options: [
      { label: 'A', value: 'Drink' },
      { label: 'B', value: 'Go' },
      { label: 'C', value: 'Write' },
      { label: 'D', value: 'Sleep' },
    ],
    answer: 'Go',
    explanationIdn: '"Go" artinya pergi (Drink = minum, Write = menulis, Sleep = tidur).',
  },
  {
    id: 12,
    prompt: 'Which pair is correct?',
    options: [
      { label: 'A', value: 'Drink – Drinked' },
      { label: 'B', value: 'Eat – Eated' },
      { label: 'C', value: 'Go – Goed' },
      { label: 'D', value: 'See – Saw' },
    ],
    answer: 'See – Saw',
    explanationIdn: 'Drink → Drank, Eat → Ate, Go → Went. Pasangan yang benar adalah "See – Saw".',
  },
];

export const VERB_FILL_BLANKS: VerbBlankItem[] = [
  // Part 1: Write the correct V2!
  { id: 1, part: 1, partTitle: 'Part 1: Write the correct V2! (1–8)', given: 'Play', direction: 'to_v2', answer: 'Played', suggestions: ['Played', 'Play'], explanationIdn: 'Play (regular verb) + -ed → Played.' },
  { id: 2, part: 1, partTitle: 'Part 1: Write the correct V2! (1–8)', given: 'Walk', direction: 'to_v2', answer: 'Walked', suggestions: ['Walked', 'Walk'], explanationIdn: 'Walk (regular verb) + -ed → Walked.' },
  { id: 3, part: 1, partTitle: 'Part 1: Write the correct V2! (1–8)', given: 'Eat', direction: 'to_v2', answer: 'Ate', suggestions: ['Ate', 'Eated'], explanationIdn: 'Eat (irregular verb) → Ate.' },
  { id: 4, part: 1, partTitle: 'Part 1: Write the correct V2! (1–8)', given: 'Drink', direction: 'to_v2', answer: 'Drank', suggestions: ['Drank', 'Drinked'], explanationIdn: 'Drink (irregular verb) → Drank.' },
  { id: 5, part: 1, partTitle: 'Part 1: Write the correct V2! (1–8)', given: 'Go', direction: 'to_v2', answer: 'Went', suggestions: ['Went', 'Goed'], explanationIdn: 'Go (irregular verb) → Went.' },
  { id: 6, part: 1, partTitle: 'Part 1: Write the correct V2! (1–8)', given: 'Watch', direction: 'to_v2', answer: 'Watched', suggestions: ['Watched', 'Watch'], explanationIdn: 'Watch (regular verb) + -ed → Watched.' },
  { id: 7, part: 1, partTitle: 'Part 1: Write the correct V2! (1–8)', given: 'See', direction: 'to_v2', answer: 'Saw', suggestions: ['Saw', 'Seed'], explanationIdn: 'See (irregular verb) → Saw.' },
  { id: 8, part: 1, partTitle: 'Part 1: Write the correct V2! (1–8)', given: 'Write', direction: 'to_v2', answer: 'Wrote', suggestions: ['Wrote', 'Writed'], explanationIdn: 'Write (irregular verb) → Wrote.' },

  // Part 2: Write the correct V1!
  { id: 9, part: 2, partTitle: 'Part 2: Write the correct V1! (9–15)', given: 'Played', direction: 'to_v1', answer: 'Play', suggestions: ['Play', 'Plays'], explanationIdn: 'V1 (bentuk dasar) dari Played adalah Play.' },
  { id: 10, part: 2, partTitle: 'Part 2: Write the correct V1! (9–15)', given: 'Ate', direction: 'to_v1', answer: 'Eat', suggestions: ['Eat', 'Eats'], explanationIdn: 'V1 (bentuk dasar) dari Ate adalah Eat.' },
  { id: 11, part: 2, partTitle: 'Part 2: Write the correct V1! (9–15)', given: 'Went', direction: 'to_v1', answer: 'Go', suggestions: ['Go', 'Goes'], explanationIdn: 'V1 (bentuk dasar) dari Went adalah Go.' },
  { id: 12, part: 2, partTitle: 'Part 2: Write the correct V1! (9–15)', given: 'Drank', direction: 'to_v1', answer: 'Drink', suggestions: ['Drink', 'Drinks'], explanationIdn: 'V1 (bentuk dasar) dari Drank adalah Drink.' },
  { id: 13, part: 2, partTitle: 'Part 2: Write the correct V1! (9–15)', given: 'Saw', direction: 'to_v1', answer: 'See', suggestions: ['See', 'Sees'], explanationIdn: 'V1 (bentuk dasar) dari Saw adalah See.' },
  { id: 14, part: 2, partTitle: 'Part 2: Write the correct V1! (9–15)', given: 'Watched', direction: 'to_v1', answer: 'Watch', suggestions: ['Watch', 'Watches'], explanationIdn: 'V1 (bentuk dasar) dari Watched adalah Watch.' },
  { id: 15, part: 2, partTitle: 'Part 2: Write the correct V1! (9–15)', given: 'Wrote', direction: 'to_v1', answer: 'Write', suggestions: ['Write', 'Writes'], explanationIdn: 'V1 (bentuk dasar) dari Wrote adalah Write.' },
];

export const COMPLETE_SENTENCES: CompleteSentenceItem[] = [
  {
    id: 1,
    before: 'Yesterday, I ',
    after: ' football.',
    choices: ['play', 'played'],
    answer: 'played',
    timeHint: 'past',
    explanationIdn: 'Ada kata "Yesterday" (kemarin), sehingga kita memakai V2 → played.',
  },
  {
    id: 2,
    before: 'Today, I ',
    after: ' rice.',
    choices: ['eat', 'ate'],
    answer: 'eat',
    timeHint: 'present',
    explanationIdn: 'Ada kata "Today" (hari ini), sehingga kita memakai V1 → eat.',
  },
  {
    id: 3,
    before: 'Last night, she ',
    after: ' milk.',
    choices: ['drink', 'drank'],
    answer: 'drank',
    timeHint: 'past',
    explanationIdn: '"Last night" (tadi malam) adalah waktu lampau, jadi gunakan V2 → drank.',
  },
  {
    id: 4,
    before: 'Every day, they ',
    after: ' to school.',
    choices: ['go', 'went'],
    answer: 'go',
    timeHint: 'present',
    explanationIdn: '"Every day" (setiap hari) adalah kebiasaan, jadi gunakan V1 → go.',
  },
  {
    id: 5,
    before: 'Yesterday, he ',
    after: ' a book.',
    choices: ['read', 'reads'],
    answer: 'read',
    timeHint: 'past',
    explanationIdn: 'Karena ada "Yesterday", gunakan bentuk lampau (V2). V2 dari "read" tetap ditulis "read" (dibaca "red"), bukan "reads".',
  },
  {
    id: 6,
    before: 'Last Sunday, we ',
    after: ' TV.',
    choices: ['watch', 'watched'],
    answer: 'watched',
    timeHint: 'past',
    explanationIdn: '"Last Sunday" (Minggu lalu) adalah masa lalu, jadi gunakan V2 → watched.',
  },
  {
    id: 7,
    before: 'Today, she ',
    after: ' a letter.',
    choices: ['write', 'wrote'],
    answer: 'write',
    timeHint: 'present',
    explanationIdn: '"Today" (hari ini) bukan bentuk lampau, jadi pilih kata kerja dasar "write" (bukan V2 "wrote").',
  },
  {
    id: 8,
    before: 'Yesterday, I ',
    after: ' my friend.',
    choices: ['see', 'saw'],
    answer: 'saw',
    timeHint: 'past',
    explanationIdn: '"Yesterday" (kemarin) menunjukkan kejadian lampau, sehingga memakai V2 → saw.',
  },
];

export const VERB_DETECTIVE_ITEMS: DetectiveItem[] = [
  {
    id: 1,
    sentence: 'She ate an apple.',
    indonesian: 'Dia makan sebuah apel.',
    v1Answer: 'Eat',
    v2Answer: 'Ate',
    explanationIdn: 'Kata kerjanya adalah "ate" (V2), bentuk dasarnya (V1) adalah "eat".',
  },
  {
    id: 2,
    sentence: 'He watched TV.',
    indonesian: 'Dia menonton TV.',
    v1Answer: 'Watch',
    v2Answer: 'Watched',
    explanationIdn: 'Kata kerjanya adalah "watched" (V2), bentuk dasarnya (V1) adalah "watch".',
  },
  {
    id: 3,
    sentence: 'They went to school.',
    indonesian: 'Mereka pergi ke sekolah.',
    v1Answer: 'Go',
    v2Answer: 'Went',
    explanationIdn: 'Kata kerjanya adalah "went" (V2), bentuk dasarnya (V1) adalah "go".',
  },
  {
    id: 4,
    sentence: 'I drank water.',
    indonesian: 'Saya minum air.',
    v1Answer: 'Drink',
    v2Answer: 'Drank',
    explanationIdn: 'Kata kerjanya adalah "drank" (V2), bentuk dasarnya (V1) adalah "drink".',
  },
  {
    id: 5,
    sentence: 'We walked to the park.',
    indonesian: 'Kami berjalan ke taman.',
    v1Answer: 'Walk',
    v2Answer: 'Walked',
    explanationIdn: 'Kata kerjanya adalah "walked" (V2), bentuk dasarnya (V1) adalah "walk".',
  },
];

export const BONUS_CHALLENGE_ITEMS: BonusChallengeItem[] = [
  { id: 1, left: 'Eat', right: 'Ate', missing: 'v2', answer: 'Ate', hintIdn: 'Contoh: Eat → Ate' },
  { id: 2, left: 'Go', right: null, missing: 'v2', answer: 'Went', hintIdn: 'V2 dari Go adalah...' },
  { id: 3, left: null, right: 'Played', missing: 'v1', answer: 'Play', hintIdn: 'V1 dari Played adalah...' },
  { id: 4, left: 'Drink', right: null, missing: 'v2', answer: 'Drank', hintIdn: 'V2 dari Drink adalah...' },
  { id: 5, left: null, right: 'Saw', missing: 'v1', answer: 'See', hintIdn: 'V1 dari Saw adalah...' },
];

export const COLLECTION_SUGGESTIONS = [
  { v1: 'Play', v2: 'Played', indonesian: 'Bermain' },
  { v1: 'Eat', v2: 'Ate', indonesian: 'Makan' },
  { v1: 'Go', v2: 'Went', indonesian: 'Pergi' },
  { v1: 'Drink', v2: 'Drank', indonesian: 'Minum' },
  { v1: 'See', v2: 'Saw', indonesian: 'Melihat' },
  { v1: 'Watch', v2: 'Watched', indonesian: 'Menonton' },
  { v1: 'Write', v2: 'Wrote', indonesian: 'Menulis' },
  { v1: 'Walk', v2: 'Walked', indonesian: 'Berjalan' },
  { v1: 'Clean', v2: 'Cleaned', indonesian: 'Membersihkan' },
  { v1: 'Cook', v2: 'Cooked', indonesian: 'Memasak' },
];
