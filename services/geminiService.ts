import { Flashcard, ScrambleWord, DailyQuest } from "../types";

async function postJson<T>(url: string, body: Record<string, unknown> = {}): Promise<T> {
  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const message = typeof data?.error === 'string' ? data.error : `Request failed (${response.status})`;
    throw new Error(message);
  }
  return data as T;
}

async function getJson<T>(url: string): Promise<T> {
  const response = await fetch(url);
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const message = typeof data?.error === 'string' ? data.error : `Request failed (${response.status})`;
    throw new Error(message);
  }
  return data as T;
}

function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      const commaIdx = result.indexOf(',');
      resolve(commaIdx >= 0 ? result.slice(commaIdx + 1) : result);
    };
    reader.onerror = () => reject(new Error('Failed to read audio recording'));
    reader.readAsDataURL(blob);
  });
}

export const evaluateIntroduction = async (
  audioBlob: Blob,
  expectedTemplate: string
): Promise<{ score: number; feedback: string; idnFeedback: string; recognizedText: string }> => {
  const audioBase64 = await blobToBase64(audioBlob);
  return postJson('/api/gemini/evaluate-introduction', {
    audioBase64,
    mimeType: audioBlob.type || 'audio/webm',
    expectedTemplate,
  });
};

export const getISpyScene = async (): Promise<{
  prompt: string;
  riddle: string;
  answer: string;
  idnRiddle: string;
}> => {
  return postJson('/api/gemini/i-spy');
};

export const getSimonCommands = async (): Promise<
  { text: string; action: string; simonSays: boolean }[]
> => {
  return postJson('/api/gemini/simon-commands');
};

export const evaluateMimicry = async (
  audioBlob: Blob,
  targetPhrase: string
): Promise<{ score: number; feedback: string; idnFeedback: string }> => {
  const audioBase64 = await blobToBase64(audioBlob);
  return postJson('/api/gemini/evaluate-mimicry', {
    audioBase64,
    mimeType: audioBlob.type || 'audio/webm',
    targetPhrase,
  });
};

export const verifyScavengerHunt = async (
  base64Image: string,
  target: string
): Promise<{ found: boolean; detail: string; englishWord: string }> => {
  return postJson('/api/gemini/verify-scavenger', {
    imageBase64: base64Image,
    mimeType: 'image/jpeg',
    target,
  });
};

export const getVocabulary = async (category: string): Promise<Flashcard[]> => {
  return postJson('/api/gemini/vocabulary', { category });
};

export const generateDailyQuest = async (): Promise<Partial<DailyQuest>> => {
  try {
    return await postJson<Partial<DailyQuest>>('/api/gemini/daily-quest');
  } catch (err) {
    console.error('Failed to generate daily quest:', err);
    return { title: 'Word Explorer', idnTitle: 'Penjelajah Kata', goal: 5, reward: 200, type: 'vocab' };
  }
};

export const getScrambleWords = async (): Promise<ScrambleWord[]> => {
  return postJson('/api/gemini/scramble-words');
};

export const generateQuestImage = async (prompt: string): Promise<string | null> => {
  const data = await postJson<{ imageDataUrl: string | null }>('/api/gemini/quest-image', { prompt });
  return data.imageDataUrl ?? null;
};

export const identifyObject = async (
  base64Image: string
): Promise<{ english: string; indonesian: string; fact: string } | null> => {
  return postJson('/api/gemini/identify-object', {
    imageBase64: base64Image,
    mimeType: 'image/jpeg',
  });
};

export const startChatSession = (systemInstruction: string) => {
  const history: Array<{ role: 'user' | 'model'; parts: Array<{ text: string }> }> = [];
  const fullSystemInstruction =
    systemInstruction +
    ' Always be encouraging and use a mix of English and Indonesian. Keep sentences short for kids.';

  return {
    sendMessage: async ({ message }: { message: string }): Promise<{ text: string }> => {
      const data = await postJson<{ text: string }>('/api/gemini/chat', {
        systemInstruction: fullSystemInstruction,
        history,
        message,
      });
      history.push({ role: 'user', parts: [{ text: message }] });
      history.push({ role: 'model', parts: [{ text: data.text }] });
      return { text: data.text };
    },
  };
};

export const translateToIndonesian = async (text: string): Promise<string> => {
  try {
    const data = await postJson<{ text: string }>('/api/gemini/translate', { text });
    return data.text;
  } catch (err) {
    console.error('Translation failed:', err);
    return 'Maaf, sirkuit penerjemah Toby sedang macet.';
  }
};

export const analyzeSingingAudio = async (
  audioBlob: Blob,
  lyrics: string
): Promise<{ rating: number; feedback: string; idnFeedback: string; tips: string[] }> => {
  const audioBase64 = await blobToBase64(audioBlob);
  return postJson('/api/gemini/analyze-singing', {
    audioBase64,
    mimeType: audioBlob.type || 'audio/webm',
    lyrics,
  });
};

export const startCinemaVideo = async (params: {
  charDetails: string;
  stageName: string;
  script: string;
}): Promise<{ jobId: string }> => {
  return postJson('/api/gemini/generate-video', params);
};

export const getCinemaVideoStatus = async (
  jobId: string
): Promise<{ done: boolean; videoUrl?: string }> => {
  return getJson(`/api/gemini/video-status/${encodeURIComponent(jobId)}`);
};

function decodeBase64(base64: string): Uint8Array {
  const binaryString = atob(base64);
  const len = binaryString.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binaryString.charCodeAt(i);
  }
  return bytes;
}

async function decodeAudioData(
  data: Uint8Array,
  ctx: AudioContext,
  sampleRate: number,
  numChannels: number
): Promise<AudioBuffer> {
  const dataInt16 = new Int16Array(data.buffer, data.byteOffset, Math.floor(data.byteLength / 2));
  const frameCount = dataInt16.length / numChannels;
  const buffer = ctx.createBuffer(numChannels, frameCount, sampleRate);
  for (let channel = 0; channel < numChannels; channel++) {
    const channelData = buffer.getChannelData(channel);
    for (let i = 0; i < frameCount; i++) {
      channelData[i] = dataInt16[i * numChannels + channel] / 32768.0;
    }
  }
  return buffer;
}

export const playPronunciation = async (text: string) => {
  try {
    const data = await postJson<{ audioBase64: string | null; mimeType?: string }>('/api/gemini/tts', {
      text,
    });

    if (data.audioBase64) {
      if (data.mimeType && data.mimeType.includes('wav')) {
        const audio = new Audio(`data:${data.mimeType};base64,${data.audioBase64}`);
        await audio.play();
        return;
      }
      const audioContext = new (window.AudioContext || (window as any).webkitAudioContext)({
        sampleRate: 24000,
      });
      const audioBuffer = await decodeAudioData(
        decodeBase64(data.audioBase64),
        audioContext,
        24000,
        1
      );
      const source = audioContext.createBufferSource();
      source.buffer = audioBuffer;
      source.connect(audioContext.destination);
      source.start();
    }
  } catch (error) {
    console.error('Speech generation failed', error);
  }
};

export interface MagicTranslationResult {
  translatedText: string;
  sourceText: string;
  tone: string;
  keyWords: Array<{
    word: string;
    meaning: string;
    emoji: string;
    partOfSpeech: string;
    example: string;
  }>;
  tobyNote: string;
  funFact: string;
}

export const translateStoryMagic = async (
  text: string,
  tone: string = 'natural',
  direction: 'id-to-en' | 'en-to-id' = 'id-to-en'
): Promise<MagicTranslationResult> => {
  return postJson<MagicTranslationResult>('/api/gemini/translate-story', {
    text,
    tone,
    direction,
  });
};
