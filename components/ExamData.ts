export type ExamTopicId =
  | 'daily_activities'
  | 'present_continuous'
  | 'verb_adventure'
  | 'past_story'
  | 'preposition_park'
  | 'telling_time'
  | 'comparison_kingdom'
  | 'can_hero'
  | 'listening_lagoon'
  | 'hello_hero'
  | 'wisdom_island'
  | 'vocab_grammar';

export interface ExamTopicMeta {
  id: ExamTopicId;
  title: string;
  subtitle: string;
  icon: string;
  reviewLabel: string;
}

export interface ExamClockVisual {
  type: 'clock';
  hour: number;
  minute: number;
}

export interface ExamPrepVisual {
  type: 'preposition';
  prep: 'in' | 'on' | 'under' | 'next_to' | 'behind' | 'between';
}

export type ExamVisual = ExamClockVisual | ExamPrepVisual;

export interface ExamQuestion {
  id: string;
  topicId: ExamTopicId;
  prompt: string;
  context?: string;
  options: string[];
  answer: string;
  explanationIdn: string;
  speechText?: string;
  visual?: ExamVisual;
}

export const EXAM_TOPICS: ExamTopicMeta[] = [
  {
    id: 'daily_activities',
    title: 'Daily Activities',
    subtitle: 'Simple Present Tense',
    icon: '☀️',
    reviewLabel: 'Aturan -s/-es, don’t/doesn’t, dan Do/Does',
  },
  {
    id: 'present_continuous',
    title: 'Happening Now',
    subtitle: 'Present Continuous',
    icon: '⚡',
    reviewLabel: 'Pasangan am/is/are + Verb-ing',
  },
  {
    id: 'verb_adventure',
    title: 'Verb Adventure',
    subtitle: 'V1 & V2 Past Forms',
    icon: '🕰️',
    reviewLabel: 'Regular (-ed) dan Irregular Verbs',
  },
  {
    id: 'past_story',
    title: 'Past Story',
    subtitle: 'Simple Past Sentences',
    icon: '📖',
    reviewLabel: 'Kalimat positif (V2), didn’t + V1, dan Did ... + V1?',
  },
  {
    id: 'preposition_park',
    title: 'Preposition Park',
    subtitle: 'Positions (In, On, Under)',
    icon: '📦',
    reviewLabel: 'Posisi benda: in, on, under, next to, behind, between',
  },
  {
    id: 'telling_time',
    title: 'Time & Clock',
    subtitle: 'Telling Time',
    icon: '⏰',
    reviewLabel: 'o’clock, half past, quarter past, dan quarter to',
  },
  {
    id: 'comparison_kingdom',
    title: 'Comparison Kingdom',
    subtitle: 'Comparative & Superlative',
    icon: '⚖️',
    reviewLabel: 'Akhiran -er/-est dan kata more/the most',
  },
  {
    id: 'can_hero',
    title: 'Can & Can’t Hero',
    subtitle: 'Ability & Permission',
    icon: '🦸',
    reviewLabel: 'can/can’t + V1 dan izin sopan Can I ...?',
  },
  {
    id: 'listening_lagoon',
    title: 'Listening Lagoon',
    subtitle: 'Song Lyrics & Verbs',
    icon: '🎧',
    reviewLabel: 'Pemahaman lirik lagu anak & kata had/has',
  },
  {
    id: 'hello_hero',
    title: 'Hello Hero',
    subtitle: 'Self Introduction',
    icon: '🙋',
    reviewLabel: 'Memperkenalkan nama, hobi, tempat tinggal & lahir',
  },
  {
    id: 'wisdom_island',
    title: 'Wisdom Island',
    subtitle: 'Islamic Terms in English',
    icon: '🕌',
    reviewLabel: 'Kosakata ibadah dan kalimat dzikir dalam bahasa Inggris',
  },
  {
    id: 'vocab_grammar',
    title: 'Grammar & Vocab',
    subtitle: 'Reading & Daily Words',
    icon: '📚',
    reviewLabel: 'Membaca teks pendek & kosakata sehari-hari',
  },
];

export const EXAM_QUESTION_BANK: ExamQuestion[] = [
  // 1. Daily Activities (Simple Present Tense)
  {
    id: 'da_1',
    topicId: 'daily_activities',
    prompt: 'She ___ milk every morning before school.',
    options: ['drink', 'drinks', 'drinking', 'drank'],
    answer: 'drinks',
    explanationIdn: 'Subjek "She" pada Simple Present Tense memerlukan tambahan -s pada kata kerja → drinks.',
    speechText: 'She drinks milk every morning before school.',
  },
  {
    id: 'da_2',
    topicId: 'daily_activities',
    prompt: 'He ___ like eating spicy food.',
    options: ["don't", "doesn't", "isn't", "didn't"],
    answer: "doesn't",
    explanationIdn: 'Untuk subjek He/She/It pada kalimat negatif kebiasaan, gunakan "doesn’t" + V1.',
    speechText: "He doesn't like eating spicy food.",
  },
  {
    id: 'da_3',
    topicId: 'daily_activities',
    prompt: '___ your friends play football every Sunday?',
    options: ['Do', 'Does', 'Is', 'Are'],
    answer: 'Do',
    explanationIdn: '"Your friends" bersifat jamak (they), jadi pertanyaan kebiasaan diawali dengan "Do".',
    speechText: 'Do your friends play football every Sunday?',
  },

  // 2. Happening Now (Present Continuous)
  {
    id: 'pc_1',
    topicId: 'present_continuous',
    prompt: 'Look! The children ___ football in the yard right now.',
    options: ['play', 'plays', 'are playing', 'is playing'],
    answer: 'are playing',
    explanationIdn: 'Ada penanda "Look!" dan "right now". Subjek jamak "The children" memakai "are" + V-ing.',
    speechText: 'Look! The children are playing football in the yard right now.',
  },
  {
    id: 'pc_2',
    topicId: 'present_continuous',
    prompt: 'Listen! My sister is ___ a beautiful song in her room.',
    options: ['sing', 'sings', 'singing', 'sang'],
    answer: 'singing',
    explanationIdn: 'Setelah to be "is", kata kerja harus berbentuk V-ing → singing.',
    speechText: 'Listen! My sister is singing a beautiful song in her room.',
  },
  {
    id: 'pc_3',
    topicId: 'present_continuous',
    prompt: 'I ___ reading a comic book at the moment.',
    options: ['am', 'is', 'are', 'do'],
    answer: 'am',
    explanationIdn: 'Pasangan to be khusus untuk subjek "I" adalah "am".',
    speechText: 'I am reading a comic book at the moment.',
  },

  // 3. Verb Adventure (V1 & V2)
  {
    id: 'va_1',
    topicId: 'verb_adventure',
    prompt: 'What is the V2 (past form) of "EAT"?',
    options: ['Eats', 'Eated', 'Ate', 'Eating'],
    answer: 'Ate',
    explanationIdn: '"Eat" adalah irregular verb (kata kerja tidak beraturan), bentuk V2-nya adalah "Ate".',
    speechText: 'What is the verb two of eat?',
  },
  {
    id: 'va_2',
    topicId: 'verb_adventure',
    prompt: 'Which one is a regular verb pair (V1 – V2)?',
    options: ['Go – Went', 'Play – Played', 'Drink – Drank', 'See – Saw'],
    answer: 'Play – Played',
    explanationIdn: 'Regular verb membentuk V2 dengan tambahan -ed, seperti Play → Played.',
    speechText: 'Which one is a regular verb pair?',
  },
  {
    id: 'va_3',
    topicId: 'verb_adventure',
    prompt: 'What is the V1 (base form) of "WENT"?',
    options: ['Go', 'Walk', 'Went', 'Gone'],
    answer: 'Go',
    explanationIdn: 'Bentuk dasar (V1) dari "Went" adalah "Go" (pergi).',
    speechText: 'What is the verb one of went?',
  },

  // 4. Past Story (Full Simple Past)
  {
    id: 'ps_1',
    topicId: 'past_story',
    prompt: 'I did not ___ TV last night because I had homework.',
    options: ['watched', 'watch', 'watching', 'watches'],
    answer: 'watch',
    explanationIdn: 'Setelah "did not" (didn’t), kata kerja wajib kembali ke bentuk dasar (V1) → watch.',
    speechText: 'I did not watch TV last night because I had homework.',
  },
  {
    id: 'ps_2',
    topicId: 'past_story',
    prompt: '___ you visit your grandma last Sunday?',
    options: ['Do', 'Does', 'Did', 'Are'],
    answer: 'Did',
    explanationIdn: 'Ada penanda waktu lampau "last Sunday", jadi kalimat tanya memakai "Did".',
    speechText: 'Did you visit your grandma last Sunday?',
  },
  {
    id: 'ps_3',
    topicId: 'past_story',
    prompt: 'Yesterday, we ___ to the zoo and saw two elephants.',
    options: ['go', 'went', 'going', 'goes'],
    answer: 'went',
    explanationIdn: 'Kalimat positif masa lalu (Yesterday) menggunakan V2 → went.',
    speechText: 'Yesterday, we went to the zoo and saw two elephants.',
  },

  // 5. Preposition Park (with visual SVG!)
  {
    id: 'pp_1',
    topicId: 'preposition_park',
    prompt: 'Look at the picture. Where is the cat?',
    visual: { type: 'preposition', prep: 'under' },
    options: ['On the table', 'Under the table', 'In the box', 'Behind the box'],
    answer: 'Under the table',
    explanationIdn: 'Pada gambar, kucing berada tepat di bawah meja → "Under the table".',
    speechText: 'Where is the cat? Under the table.',
  },
  {
    id: 'pp_2',
    topicId: 'preposition_park',
    prompt: 'Look at the picture. Where is the cat?',
    visual: { type: 'preposition', prep: 'in' },
    options: ['Next to the box', 'Under the box', 'In the box', 'On the box'],
    answer: 'In the box',
    explanationIdn: 'Kucing berada di dalam kotak kardus → "In the box".',
    speechText: 'Where is the cat? In the box.',
  },
  {
    id: 'pp_3',
    topicId: 'preposition_park',
    prompt: 'Look at the picture. Where is the cat?',
    visual: { type: 'preposition', prep: 'between' },
    options: ['Behind the box', 'Between the boxes', 'On the table', 'Under the table'],
    answer: 'Between the boxes',
    explanationIdn: 'Kucing berada di tengah-tengah antara dua kotak → "Between the boxes".',
    speechText: 'Where is the cat? Between the boxes.',
  },

  // 6. Telling Time (with visual analog clock!)
  {
    id: 'tt_1',
    topicId: 'telling_time',
    prompt: 'What time is shown on the clock?',
    visual: { type: 'clock', hour: 7, minute: 30 },
    options: [
      "Seven o'clock",
      'Half past seven',
      'Quarter past seven',
      'Quarter to seven',
    ],
    answer: 'Half past seven',
    explanationIdn: 'Jarum panjang di angka 6 (:30) berarti "half past". Jam 07:30 = Half past seven.',
    speechText: 'What time is shown on the clock? Half past seven.',
  },
  {
    id: 'tt_2',
    topicId: 'telling_time',
    prompt: 'What time is shown on the clock?',
    visual: { type: 'clock', hour: 3, minute: 15 },
    options: [
      'Quarter past three',
      'Quarter to three',
      'Half past three',
      "Three o'clock",
    ],
    answer: 'Quarter past three',
    explanationIdn: 'Jarum panjang di angka 3 (:15) berarti lewat 15 menit ("quarter past") → Quarter past three.',
    speechText: 'What time is shown on the clock? Quarter past three.',
  },
  {
    id: 'tt_3',
    topicId: 'telling_time',
    prompt: 'What time is shown on the clock?',
    visual: { type: 'clock', hour: 8, minute: 45 },
    options: [
      'Quarter past eight',
      'Half past eight',
      'Quarter to nine',
      "Nine o'clock",
    ],
    answer: 'Quarter to nine',
    explanationIdn: 'Jam 08:45 berarti 15 menit lagi menuju jam 9 → "Quarter to nine".',
    speechText: 'What time is shown on the clock? Quarter to nine.',
  },

  // 7. Comparison Kingdom
  {
    id: 'ck_1',
    topicId: 'comparison_kingdom',
    prompt: 'A giraffe is ___ than a rabbit.',
    options: ['tall', 'taller', 'tallest', 'more tall'],
    answer: 'taller',
    explanationIdn: 'Membandingkan 2 hewan dengan kata "than" memakai Comparative: tall → taller.',
    speechText: 'A giraffe is taller than a rabbit.',
  },
  {
    id: 'ck_2',
    topicId: 'comparison_kingdom',
    prompt: 'The cheetah is ___ land animal in the world.',
    options: ['fast', 'faster', 'the fastest', 'more fast'],
    answer: 'the fastest',
    explanationIdn: 'Membandingkan dengan semua hewan ("in the world") memakai Superlative → the fastest.',
    speechText: 'The cheetah is the fastest land animal in the world.',
  },
  {
    id: 'ck_3',
    topicId: 'comparison_kingdom',
    prompt: 'This storybook is ___ interesting than that magazine.',
    options: ['more', 'most', 'very', '-er'],
    answer: 'more',
    explanationIdn: '"Interesting" kata sifat panjang (3+ suku kata), jadi memakai "more interesting than".',
    speechText: 'This storybook is more interesting than that magazine.',
  },

  // 8. Can & Can't Hero
  {
    id: 'ch_1',
    topicId: 'can_hero',
    prompt: 'A fish ___ swim in the river, but it ___ fly.',
    options: ["can / can't", "can't / can", 'cans / cannot', 'is / can'],
    answer: "can / can't",
    explanationIdn: 'Ikan bisa berenang (can swim), tetapi tidak bisa terbang (can’t fly).',
    speechText: "A fish can swim in the river, but it can't fly.",
  },
  {
    id: 'ch_2',
    topicId: 'can_hero',
    prompt: 'You want to borrow your friend’s pencil politely. What do you say?',
    options: [
      'Can I borrow your pencil?',
      'Can I borrowing pencil?',
      'You give me pencil now.',
      'Do I can borrow pencil?',
    ],
    answer: 'Can I borrow your pencil?',
    explanationIdn: 'Rumus meminta izin yang sopan dan benar adalah "Can I + V1 ...?".',
    speechText: 'Can I borrow your pencil?',
  },
  {
    id: 'ch_3',
    topicId: 'can_hero',
    prompt: 'Teacher: "Can you swim?" — Budi: "Yes, ___."',
    options: ['I do', 'I can', 'I am', 'I have'],
    answer: 'I can',
    explanationIdn: 'Pertanyaan yang diawali "Can you...?" dijawab positif dengan "Yes, I can."',
    speechText: 'Can you swim? Yes, I can.',
  },

  // 9. Listening Lagoon (Song Lyrics)
  {
    id: 'll_1',
    topicId: 'listening_lagoon',
    prompt: 'Complete the song lyric: "Old MacDonald ___ a farm, E-I-E-I-O!"',
    options: ['had', 'has', 'have', 'having'],
    answer: 'had',
    explanationIdn: 'Pada lagu "Old MacDonald Had a Farm", kata yang tepat adalah bentuk lampau "had".',
    speechText: 'Old MacDonald had a farm, E-I-E-I-O!',
  },
  {
    id: 'll_2',
    topicId: 'listening_lagoon',
    prompt: 'On Old MacDonald’s farm, which animal says "moo-moo"?',
    options: ['Duck', 'Cow', 'Sheep', 'Dog'],
    answer: 'Cow',
    explanationIdn: '"Cow" (sapi) bersuara "moo-moo", sedangkan duck bersuara "quack-quack".',
    speechText: 'Which animal says moo moo?',
  },

  // 10. Hello Hero (Self Introduction)
  {
    id: 'hh_1',
    topicId: 'hello_hero',
    prompt: 'Someone asks: "Where do you live?" Which answer is correct?',
    options: [
      'My hobby is swimming.',
      'I live in Palembang.',
      'You can call me Andi.',
      'I am ten years old.',
    ],
    answer: 'I live in Palembang.',
    explanationIdn: '"Where do you live?" menanyakan tempat tinggal, jadi jawabannya "I live in ...".',
    speechText: 'Where do you live? I live in Palembang.',
  },
  {
    id: 'hh_2',
    topicId: 'hello_hero',
    prompt: 'To tell your nickname politely, you can say: "You can ___ me Rani."',
    options: ['name', 'call', 'say', 'live'],
    answer: 'call',
    explanationIdn: 'Ungkapan umum untuk menyebutkan nama panggilan adalah "You can call me ...".',
    speechText: 'You can call me Rani.',
  },

  // 11. Wisdom Island (Islamic Terms)
  {
    id: 'wi_1',
    topicId: 'wisdom_island',
    prompt: 'What is the English word for "Puasa" (not eating or drinking from dawn to sunset)?',
    options: ['Prayer', 'Charity', 'Fasting', 'Pilgrimage'],
    answer: 'Fasting',
    explanationIdn: '"Fasting" artinya puasa, "Prayer" = shalat, "Charity" = sedekah/zakat, "Pilgrimage" = haji.',
    speechText: 'Fasting means not eating or drinking from dawn until sunset.',
  },
  {
    id: 'wi_2',
    topicId: 'wisdom_island',
    prompt: 'The phrase "Alhamdulillah" means ___ in English.',
    options: [
      'Glory be to Allah',
      'Praise be to Allah',
      'Allah is the Greatest',
      'I seek forgiveness from Allah',
    ],
    answer: 'Praise be to Allah',
    explanationIdn: '"Alhamdulillah" berarti "Segala puji bagi Allah" (Praise be to Allah).',
    speechText: 'Alhamdulillah means Praise be to Allah.',
  },

  // 12. Grammar & Reading / Vocab
  {
    id: 'vg_1',
    topicId: 'vocab_grammar',
    context:
      'Every morning, Sarah wakes up at 6:30 AM. She usually has toast and coffee for breakfast. After eating, she goes to work by bus.',
    prompt: 'Based on the story above, how does Sarah go to work?',
    options: ['By car', 'By bus', 'By bike', 'On foot'],
    answer: 'By bus',
    explanationIdn: 'Di kalimat terakhir tertulis: "she goes to work by bus".',
    speechText: 'How does Sarah go to work? By bus.',
  },
  {
    id: 'vg_2',
    topicId: 'vocab_grammar',
    prompt: 'Which pair of English and Indonesian words is CORRECT?',
    options: [
      'Apple – Jeruk',
      'Library – Kantin',
      'Umbrella – Payung',
      'Butterfly – Kura-kura',
    ],
    answer: 'Umbrella – Payung',
    explanationIdn: '"Umbrella" artinya payung. (Apple = apel, Library = perpustakaan, Butterfly = kupu-kupu).',
    speechText: 'Umbrella means payung.',
  },
];

function shuffle<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export function buildExamQuestions(
  selectedTopics: ExamTopicId[],
  perTopicCount: number
): ExamQuestion[] {
  const chosen: ExamQuestion[] = [];
  for (const topicId of selectedTopics) {
    const pool = EXAM_QUESTION_BANK.filter((q) => q.topicId === topicId);
    const picked = shuffle(pool).slice(0, perTopicCount);
    // Keep question option order shuffled safely while keeping answer matching intact
    picked.forEach((q) => {
      chosen.push({
        ...q,
        options: shuffle(q.options),
      });
    });
  }
  return chosen;
}

export function getGradeInfo(score: number): {
  letter: string;
  label: string;
  toneClass: string;
} {
  if (score >= 90) {
    return { letter: 'A', label: 'Luar Biasa!', toneClass: 'text-emerald-700 bg-emerald-50 border-emerald-200' };
  }
  if (score >= 75) {
    return { letter: 'B', label: 'Bagus Sekali!', toneClass: 'text-sky-700 bg-sky-50 border-sky-200' };
  }
  if (score >= 60) {
    return { letter: 'C', label: 'Cukup Baik, Terus Berlatih!', toneClass: 'text-amber-700 bg-amber-50 border-amber-200' };
  }
  return { letter: 'D', label: 'Yuk Ulangi Materi Lagi!', toneClass: 'text-rose-700 bg-rose-50 border-rose-200' };
}
