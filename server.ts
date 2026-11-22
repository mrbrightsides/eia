import dotenv from 'dotenv';
import express from 'express';
import type { Request, Response } from 'express';
import path from 'node:path';
import crypto from 'node:crypto';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { GoogleGenAI, Type, Modality } from '@google/genai';

dotenv.config();
dotenv.config({ path: '.env.local' });

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PORT = Number(process.env.PORT) || 3000;

type HttpError = Error & { statusCode?: number; status?: number };

function createHttpError(message: string, statusCode: number): HttpError {
  const err = new Error(message) as HttpError;
  err.statusCode = statusCode;
  return err;
}

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'PLACEHOLDER_API_KEY') {
    throw createHttpError(
      'GEMINI_API_KEY is not configured on the server. Please set it in Settings > Secrets.',
      500
    );
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

async function callAiWithRetry<T>(fn: (ai: GoogleGenAI) => Promise<T>, retries = 2): Promise<T> {
  try {
    const ai = getGeminiClient();
    return await fn(ai);
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : String(err);
    const shouldRetry =
      retries > 0 &&
      (message.includes('internal error') ||
        message.includes('mC') ||
        message.includes('Canceled'));
    if (shouldRetry) {
      await new Promise((resolve) => setTimeout(resolve, 1000 * (3 - retries)));
      return callAiWithRetry(fn, retries - 1);
    }
    throw err;
  }
}

function getStatusCode(err: unknown): number {
  if (typeof err === 'object' && err !== null) {
    const candidate = (err as { statusCode?: number; status?: number }).statusCode
      ?? (err as { status?: number }).status;
    if (typeof candidate === 'number' && candidate >= 400 && candidate < 600) {
      return candidate;
    }
  }
  const msg = err instanceof Error ? err.message : '';
  if (msg.includes('API_KEY_INVALID') || msg.includes('INVALID_ARGUMENT')) return 400;
  if (msg.includes('PERMISSION_DENIED')) return 403;
  if (msg.includes('NOT_FOUND')) return 404;
  if (msg.includes('RESOURCE_EXHAUSTED')) return 429;
  return 500;
}

function sendApiError(res: Response, err: unknown): void {
  const statusCode = getStatusCode(err);
  const message = err instanceof Error ? err.message : 'Unexpected server error';
  console.error('[Gemini API Error]', message);
  if (!res.headersSent) {
    res.status(statusCode).json({ error: message });
  }
}

function requireNonEmptyString(value: unknown, fieldName: string, maxLength = 20000): string {
  if (typeof value !== 'string' || !value.trim()) {
    throw createHttpError(`Invalid or missing "${fieldName}"`, 400);
  }
  if (value.length > maxLength) {
    throw createHttpError(`"${fieldName}" exceeds maximum allowed length`, 400);
  }
  return value.trim();
}

function extractBase64Payload(dataOrUrl: string): string {
  const commaIdx = dataOrUrl.indexOf(',');
  return commaIdx >= 0 ? dataOrUrl.slice(commaIdx + 1) : dataOrUrl;
}

function parseJsonResponse<T>(rawText: string | undefined, fallback: string): T {
  const text = (rawText ?? fallback).trim();
  return JSON.parse(text) as T;
}

interface VideoJobEntry {
  operation: unknown;
  downloadUri?: string;
  createdAt: number;
}

const videoJobs = new Map<string, VideoJobEntry>();
const VIDEO_JOB_TTL_MS = 30 * 60 * 1000;

function cleanupExpiredVideoJobs(): void {
  const now = Date.now();
  for (const [jobId, entry] of videoJobs.entries()) {
    if (now - entry.createdAt > VIDEO_JOB_TTL_MS) {
      videoJobs.delete(jobId);
    }
  }
}

const app = express();
app.use(express.json({ limit: '25mb' }));

// 1. Evaluate self-introduction audio
app.post('/api/gemini/evaluate-introduction', async (req: Request, res: Response) => {
  try {
    const audioBase64 = extractBase64Payload(
      requireNonEmptyString(req.body?.audioBase64, 'audioBase64', 20_000_000)
    );
    const mimeType =
      typeof req.body?.mimeType === 'string' && req.body.mimeType.trim()
        ? req.body.mimeType.trim()
        : 'audio/webm';
    const expectedTemplate = requireNonEmptyString(req.body?.expectedTemplate, 'expectedTemplate', 1000);

    const result = await callAiWithRetry(async (ai) => {
      const response = await ai.models.generateContent({
        model: 'gemini-3-flash-preview',
        contents: [
          { inlineData: { mimeType, data: audioBase64 } },
          {
            text: `The child is practicing a self-introduction phrase following this template: "${expectedTemplate}". Check their pronunciation and energy. Return JSON: { "score": 1-100, "feedback": "string", "idnFeedback": "string", "recognizedText": "string" }`,
          },
        ],
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              score: { type: Type.NUMBER },
              feedback: { type: Type.STRING },
              idnFeedback: { type: Type.STRING },
              recognizedText: { type: Type.STRING },
            },
            required: ['score', 'feedback', 'idnFeedback', 'recognizedText'],
          },
        },
      });
      return parseJsonResponse(response.text, '{}');
    });

    res.json(result);
  } catch (err) {
    sendApiError(res, err);
  }
});

// 2. I Spy scene generation
app.post('/api/gemini/i-spy', async (_req: Request, res: Response) => {
  try {
    const result = await callAiWithRetry(async (ai) => {
      const response = await ai.models.generateContent({
        model: 'gemini-3-flash-preview',
        contents:
          'Generate an \'I Spy\' riddle for kids. Provide: 1. A visual prompt for an image (busy scene). 2. An English riddle about one object. 3. The English name of that object. 4. An Indonesian translation of the riddle. Return JSON: { "prompt": "string", "riddle": "string", "answer": "string", "idnRiddle": "string" }',
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              prompt: { type: Type.STRING },
              riddle: { type: Type.STRING },
              answer: { type: Type.STRING },
              idnRiddle: { type: Type.STRING },
            },
            required: ['prompt', 'riddle', 'answer', 'idnRiddle'],
          },
        },
      });
      return parseJsonResponse(response.text, '{}');
    });

    res.json(result);
  } catch (err) {
    sendApiError(res, err);
  }
});

// 3. Simon Says commands
app.post('/api/gemini/simon-commands', async (_req: Request, res: Response) => {
  try {
    const result = await callAiWithRetry(async (ai) => {
      const response = await ai.models.generateContent({
        model: 'gemini-3-flash-preview',
        contents:
          'Generate 5 \'Simon Says\' commands for kids. Some should start with \'Simon says\' and some should not. Actions should be simple: \'CLAP\', \'JUMP\', \'WAVE\', \'TOUCH NOSE\', \'SMILE\'. Return JSON array: [{ "text": "string", "action": "string", "simonSays": boolean }]',
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                text: { type: Type.STRING },
                action: { type: Type.STRING },
                simonSays: { type: Type.BOOLEAN },
              },
              required: ['text', 'action', 'simonSays'],
            },
          },
        },
      });
      return parseJsonResponse(response.text, '[]');
    });

    res.json(result);
  } catch (err) {
    sendApiError(res, err);
  }
});

// 4. Evaluate mimicry audio
app.post('/api/gemini/evaluate-mimicry', async (req: Request, res: Response) => {
  try {
    const audioBase64 = extractBase64Payload(
      requireNonEmptyString(req.body?.audioBase64, 'audioBase64', 20_000_000)
    );
    const mimeType =
      typeof req.body?.mimeType === 'string' && req.body.mimeType.trim()
        ? req.body.mimeType.trim()
        : 'audio/webm';
    const targetPhrase = requireNonEmptyString(req.body?.targetPhrase, 'targetPhrase', 1000);

    const result = await callAiWithRetry(async (ai) => {
      const response = await ai.models.generateContent({
        model: 'gemini-3-flash-preview',
        contents: [
          { inlineData: { mimeType, data: audioBase64 } },
          {
            text: `The user is trying to mimic this English phrase: "${targetPhrase}". Evaluate their pronunciation and energy for a child. Return JSON: { "score": 1-100, "feedback": "string", "idnFeedback": "string" }`,
          },
        ],
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              score: { type: Type.NUMBER },
              feedback: { type: Type.STRING },
              idnFeedback: { type: Type.STRING },
            },
            required: ['score', 'feedback', 'idnFeedback'],
          },
        },
      });
      return parseJsonResponse(response.text, '{}');
    });

    res.json(result);
  } catch (err) {
    sendApiError(res, err);
  }
});

// 5. Verify scavenger hunt photo
app.post('/api/gemini/verify-scavenger', async (req: Request, res: Response) => {
  try {
    const imageBase64 = extractBase64Payload(
      requireNonEmptyString(req.body?.imageBase64, 'imageBase64', 20_000_000)
    );
    const mimeType =
      typeof req.body?.mimeType === 'string' && req.body.mimeType.trim()
        ? req.body.mimeType.trim()
        : 'image/jpeg';
    const target = requireNonEmptyString(req.body?.target, 'target', 500);

    const result = await callAiWithRetry(async (ai) => {
      const response = await ai.models.generateContent({
        model: 'gemini-3-flash-preview',
        contents: [
          { inlineData: { mimeType, data: imageBase64 } },
          {
            text: `Verify if this image contains a: ${target}. If yes, confirm and give a fun fact. Return JSON: { "found": boolean, "detail": "string", "englishWord": "string" }`,
          },
        ],
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              found: { type: Type.BOOLEAN },
              detail: { type: Type.STRING },
              englishWord: { type: Type.STRING },
            },
            required: ['found', 'detail', 'englishWord'],
          },
        },
      });
      return parseJsonResponse(response.text, '{}');
    });

    res.json(result);
  } catch (err) {
    sendApiError(res, err);
  }
});

// 6. Vocabulary flashcards
app.post('/api/gemini/vocabulary', async (req: Request, res: Response) => {
  try {
    const category = requireNonEmptyString(req.body?.category, 'category', 200);

    const result = await callAiWithRetry(async (ai) => {
      const response = await ai.models.generateContent({
        model: 'gemini-3-flash-preview',
        contents: `Generate 5 English vocabulary flashcards for elementary kids in the category "${category}". 
      Provide the English word, its Indonesian translation, and a simple English example sentence. 
      Also include a valid image URL from loremflickr.com using keywords related to the word (e.g., https://loremflickr.com/400/300/cartoon,dog). 
      Format as JSON array of objects.`,
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                english: { type: Type.STRING },
                indonesian: { type: Type.STRING },
                example: { type: Type.STRING },
                imageUrl: { type: Type.STRING },
              },
              required: ['english', 'indonesian', 'example', 'imageUrl'],
            },
          },
        },
      });
      return parseJsonResponse(response.text, '[]');
    });

    res.json(result);
  } catch (err) {
    sendApiError(res, err);
  }
});

// 7. Daily quest
app.post('/api/gemini/daily-quest', async (_req: Request, res: Response) => {
  try {
    const result = await callAiWithRetry(async (ai) => {
      const response = await ai.models.generateContent({
        model: 'gemini-3-flash-preview',
        contents:
          "Generate a simple English learning mission for a child. Types: 'vocab', 'chat', 'scramble', 'scavenger'. Return a JSON with title (English), idnTitle (Indonesian), goal (number between 1-5), type, and reward (usually 200).",
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              title: { type: Type.STRING },
              idnTitle: { type: Type.STRING },
              goal: { type: Type.NUMBER },
              reward: { type: Type.NUMBER },
              type: { type: Type.STRING },
            },
            required: ['title', 'idnTitle', 'goal', 'reward', 'type'],
          },
        },
      });
      return parseJsonResponse(response.text, '{}');
    });

    res.json(result);
  } catch (err) {
    sendApiError(res, err);
  }
});

// 8. Scramble words
app.post('/api/gemini/scramble-words', async (_req: Request, res: Response) => {
  try {
    const result = await callAiWithRetry(async (ai) => {
      const response = await ai.models.generateContent({
        model: 'gemini-3-flash-preview',
        contents: `Generate 5 simple English words (4-7 letters) for elementary kids to unscramble. 
      Provide the English word and its Indonesian translation as a hint. 
      Format as JSON array of objects.`,
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                word: { type: Type.STRING },
                hint: { type: Type.STRING },
              },
              required: ['word', 'hint'],
            },
          },
        },
      });
      return parseJsonResponse(response.text, '[]');
    });

    res.json(result);
  } catch (err) {
    sendApiError(res, err);
  }
});

// 9. Quest image generation
app.post('/api/gemini/quest-image', async (req: Request, res: Response) => {
  try {
    const prompt = requireNonEmptyString(req.body?.prompt, 'prompt', 2000);

    const imageDataUrl = await callAiWithRetry(async (ai) => {
      const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash-image',
        contents: {
          parts: [
            {
              text: `A vibrant, cute, cartoon-style illustration for kids of: ${prompt}. Bright colors, high quality.`,
            },
          ],
        },
        config: {
          imageConfig: { aspectRatio: '1:1' },
        },
      });
      for (const part of response.candidates?.[0]?.content?.parts ?? []) {
        if (part.inlineData?.data) {
          const mime = part.inlineData.mimeType || 'image/png';
          return `data:${mime};base64,${part.inlineData.data}`;
        }
      }
      return null;
    });

    res.json({ imageDataUrl });
  } catch (err) {
    sendApiError(res, err);
  }
});

// 10. Identify object from camera photo
app.post('/api/gemini/identify-object', async (req: Request, res: Response) => {
  try {
    const imageBase64 = extractBase64Payload(
      requireNonEmptyString(req.body?.imageBase64, 'imageBase64', 20_000_000)
    );
    const mimeType =
      typeof req.body?.mimeType === 'string' && req.body.mimeType.trim()
        ? req.body.mimeType.trim()
        : 'image/jpeg';

    const result = await callAiWithRetry(async (ai) => {
      const response = await ai.models.generateContent({
        model: 'gemini-3-flash-preview',
        contents: {
          parts: [
            { inlineData: { mimeType, data: imageBase64 } },
            {
              text: 'Identify the main object in this image for a child. Return the English name, the Indonesian name, and a very short fun fact in English. Format as JSON.',
            },
          ],
        },
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              english: { type: Type.STRING },
              indonesian: { type: Type.STRING },
              fact: { type: Type.STRING },
            },
            required: ['english', 'indonesian', 'fact'],
          },
        },
      });
      return parseJsonResponse(response.text, 'null');
    });

    res.json(result);
  } catch (err) {
    sendApiError(res, err);
  }
});

// 11. Chat turn (unary)
app.post('/api/gemini/chat', async (req: Request, res: Response) => {
  try {
    const message = requireNonEmptyString(req.body?.message, 'message', 10_000);
    const systemInstruction =
      typeof req.body?.systemInstruction === 'string'
        ? req.body.systemInstruction.slice(0, 10_000)
        : '';

    const rawHistory = Array.isArray(req.body?.history) ? req.body.history : [];
    const history = rawHistory
      .filter(
        (item: unknown): item is { role: 'user' | 'model'; parts: Array<{ text: string }> } =>
          typeof item === 'object' &&
          item !== null &&
          ((item as { role?: unknown }).role === 'user' ||
            (item as { role?: unknown }).role === 'model') &&
          Array.isArray((item as { parts?: unknown }).parts)
      )
      .slice(-40)
      .map((item) => ({
        role: item.role,
        parts: item.parts
          .filter(
            (p): p is { text: string } =>
              typeof p === 'object' && p !== null && typeof p.text === 'string'
          )
          .map((p) => ({ text: p.text.slice(0, 10_000) })),
      }))
      .filter((item) => item.parts.length > 0);

    const text = await callAiWithRetry(async (ai) => {
      const chat = ai.chats.create({
        model: 'gemini-3-flash-preview',
        history,
        config: {
          systemInstruction,
        },
      });
      const response = await chat.sendMessage({ message });
      return response.text || '';
    });

    res.json({ text });
  } catch (err) {
    sendApiError(res, err);
  }
});

// 11b. Chat turn (streaming SSE)
app.post('/api/gemini/chat/stream', async (req: Request, res: Response) => {
  try {
    const message = requireNonEmptyString(req.body?.message, 'message', 10_000);
    const systemInstruction =
      typeof req.body?.systemInstruction === 'string'
        ? req.body.systemInstruction.slice(0, 10_000)
        : '';

    const rawHistory = Array.isArray(req.body?.history) ? req.body.history : [];
    const history = rawHistory
      .filter(
        (item: unknown): item is { role: 'user' | 'model'; parts: Array<{ text: string }> } =>
          typeof item === 'object' &&
          item !== null &&
          ((item as { role?: unknown }).role === 'user' ||
            (item as { role?: unknown }).role === 'model') &&
          Array.isArray((item as { parts?: unknown }).parts)
      )
      .slice(-40)
      .map((item) => ({
        role: item.role,
        parts: item.parts
          .filter(
            (p): p is { text: string } =>
              typeof p === 'object' && p !== null && typeof p.text === 'string'
          )
          .map((p) => ({ text: p.text.slice(0, 10_000) })),
      }))
      .filter((item) => item.parts.length > 0);

    const ai = getGeminiClient();
    const chat = ai.chats.create({
      model: 'gemini-3-flash-preview',
      history,
      config: { systemInstruction },
    });

    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');

    const stream = await chat.sendMessageStream({ message });
    for await (const chunk of stream) {
      if (chunk.text) {
        res.write(`data: ${JSON.stringify({ text: chunk.text })}\n\n`);
      }
    }
    res.write('data: [DONE]\n\n');
    res.end();
  } catch (err) {
    if (res.headersSent) {
      const msg = err instanceof Error ? err.message : 'Streaming failed';
      res.write(`data: ${JSON.stringify({ error: msg })}\n\n`);
      res.end();
    } else {
      sendApiError(res, err);
    }
  }
});

// 12. Translate to Indonesian
app.post('/api/gemini/translate', async (req: Request, res: Response) => {
  try {
    const text = requireNonEmptyString(req.body?.text, 'text', 10_000);

    const translated = await callAiWithRetry(async (ai) => {
      const response = await ai.models.generateContent({
        model: 'gemini-3-flash-preview',
        contents: `Translate this text to simple, child-friendly Indonesian. The translation should be warm and helpful. Only return the translated text: "${text}"`,
      });
      return response.text?.trim() || 'Maaf, aku tidak bisa menerjemahkan itu.';
    });

    res.json({ text: translated });
  } catch (err) {
    sendApiError(res, err);
  }
});

// 13. Text-to-Speech pronunciation
app.post('/api/gemini/tts', async (req: Request, res: Response) => {
  try {
    const text = requireNonEmptyString(req.body?.text, 'text', 2000);

    const audio = await callAiWithRetry(async (ai) => {
      const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash-preview-tts',
        contents: [{ parts: [{ text: `Say clearly: ${text}` }] }],
        config: {
          responseModalities: [Modality.AUDIO],
          speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: { voiceName: 'Kore' },
            },
          },
        },
      });
      const inlineData = response.candidates?.[0]?.content?.parts?.[0]?.inlineData;
      return {
        audioBase64: inlineData?.data || null,
        mimeType: inlineData?.mimeType || 'audio/pcm',
      };
    });

    res.json(audio);
  } catch (err) {
    sendApiError(res, err);
  }
});

// 14. Translate story magic
app.post('/api/gemini/translate-story', async (req: Request, res: Response) => {
  try {
    const text = requireNonEmptyString(req.body?.text, 'text', 15_000);
    const tone =
      typeof req.body?.tone === 'string' && req.body.tone.trim()
        ? req.body.tone.trim().slice(0, 100)
        : 'natural';
    const direction: 'id-to-en' | 'en-to-id' =
      req.body?.direction === 'en-to-id' ? 'en-to-id' : 'id-to-en';

    const prompt =
      direction === 'id-to-en'
        ? `You are Toby the friendly bear teacher for kids on English Island.
TASK: Translate the given student's Indonesian text into vibrant, natural, grammatically correct ENGLISH.

CRITICAL INSTRUCTIONS:
1. "translatedText" MUST ALWAYS BE 100% IN ENGLISH. Do NOT output Indonesian in "translatedText".
2. Story Tone Style: "${tone}" (e.g. natural, fairytale, superhero, funny, adventure).
3. If the input text contains typos, informal Indonesian, or regional slang, understand the intended meaning and output clean, lively English.
4. "keyWords": Pick 3 to 5 key vocabulary words from the resulting ENGLISH translation. For each word, give:
   - "word": The English word
   - "meaning": The Indonesian translation/meaning
   - "emoji": A fitting single emoji
   - "partOfSpeech": noun / verb / adjective / adverb
   - "example": A simple English example sentence
5. "tobyNote": A warm, encouraging 1-sentence note in Indonesian from Toby praising the student's imagination.
6. "funFact": A fun, simple fact or tip in Indonesian about one of the English words.

Indonesian text to translate:
"""
${text}
"""`
        : `You are Toby the friendly bear teacher for kids on English Island.
TASK: Translate the given student's English text into natural, friendly INDONESIAN.

CRITICAL INSTRUCTIONS:
1. "translatedText" MUST BE IN INDONESIAN.
2. "keyWords": Pick 3 to 5 key English vocabulary words from the original English input or translation. For each word, give:
   - "word": The English word
   - "meaning": The Indonesian translation
   - "emoji": A fitting single emoji
   - "partOfSpeech": noun / verb / adjective / adverb
   - "example": A simple English sentence
3. "tobyNote": A warm 1-sentence note in Indonesian from Toby.
4. "funFact": A fun English language fact in Indonesian.

English text to translate:
"""
${text}
"""`;

    const parsed = await callAiWithRetry(async (ai) => {
      const response = await ai.models.generateContent({
        model: 'gemini-3-flash-preview',
        contents: prompt,
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              translatedText: { type: Type.STRING },
              sourceText: { type: Type.STRING },
              tone: { type: Type.STRING },
              keyWords: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    word: { type: Type.STRING },
                    meaning: { type: Type.STRING },
                    emoji: { type: Type.STRING },
                    partOfSpeech: { type: Type.STRING },
                    example: { type: Type.STRING },
                  },
                  required: ['word', 'meaning', 'emoji', 'partOfSpeech', 'example'],
                },
              },
              tobyNote: { type: Type.STRING },
              funFact: { type: Type.STRING },
            },
            required: ['translatedText', 'keyWords', 'tobyNote', 'funFact'],
          },
        },
      });
      return parseJsonResponse<{
        translatedText?: string;
        keyWords?: Array<{
          word: string;
          meaning: string;
          emoji: string;
          partOfSpeech: string;
          example: string;
        }>;
        tobyNote?: string;
        funFact?: string;
      }>(response.text, '{}');
    });

    res.json({
      translatedText: parsed.translatedText || '',
      sourceText: text,
      tone,
      keyWords: parsed.keyWords || [],
      tobyNote: parsed.tobyNote || 'Hebat sekali ceritamu! Teruslah menulis dan berlatih!',
      funFact:
        parsed.funFact || 'Menulis cerita dalam bahasa Inggris melatih imajinasi dan kosa katamu!',
    });
  } catch (err) {
    sendApiError(res, err);
  }
});

// 15. Singing Island analysis
app.post('/api/gemini/analyze-singing', async (req: Request, res: Response) => {
  try {
    const audioBase64 = extractBase64Payload(
      requireNonEmptyString(req.body?.audioBase64, 'audioBase64', 20_000_000)
    );
    const mimeType =
      typeof req.body?.mimeType === 'string' && req.body.mimeType.trim()
        ? req.body.mimeType.trim()
        : 'audio/webm';
    const lyrics = requireNonEmptyString(req.body?.lyrics, 'lyrics', 5000);

    const result = await callAiWithRetry(async (ai) => {
      const response = await ai.models.generateContent({
        model: 'gemini-3-flash-preview',
        contents: [
          { inlineData: { mimeType, data: audioBase64 } },
          {
            text: `You are Toby the Bear. Listen to the child singing: "${lyrics}". 
            Give fun feedback. JSON: { "rating": 1-5, "feedback": "string", "idnFeedback": "string", "tips": ["word1"] }`,
          },
        ],
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              rating: { type: Type.NUMBER },
              feedback: { type: Type.STRING },
              idnFeedback: { type: Type.STRING },
              tips: { type: Type.ARRAY, items: { type: Type.STRING } },
            },
            required: ['rating', 'feedback', 'idnFeedback', 'tips'],
          },
        },
      });
      return parseJsonResponse(response.text, '{}');
    });

    res.json(result);
  } catch (err) {
    sendApiError(res, err);
  }
});

// 16. Cinema Island video generation (start, poll, and proxy download)
app.post('/api/gemini/generate-video', async (req: Request, res: Response) => {
  try {
    cleanupExpiredVideoJobs();
    const charDetails = requireNonEmptyString(req.body?.charDetails, 'charDetails', 500);
    const stageName = requireNonEmptyString(req.body?.stageName, 'stageName', 200);
    const script = requireNonEmptyString(req.body?.script, 'script', 2000);

    const fullPrompt = `A high-quality, adorable 3D puppet theater animation for kids. Scene: ${stageName}. Main characters: ${charDetails}. Action: ${script}. Bright, vibrant colors, soft lighting, cheerful atmosphere, 4k resolution style.`;

    const ai = getGeminiClient();
    const operation = await ai.models.generateVideos({
      model: 'veo-3.1-generate-preview',
      prompt: fullPrompt,
      config: {
        numberOfVideos: 1,
        resolution: '720p',
        aspectRatio: '16:9',
      },
    });

    const jobId = crypto.randomUUID();
    videoJobs.set(jobId, {
      operation,
      createdAt: Date.now(),
    });

    res.json({ jobId });
  } catch (err) {
    sendApiError(res, err);
  }
});

app.get('/api/gemini/video-status/:jobId', async (req: Request, res: Response) => {
  try {
    const jobId = Array.isArray(req.params.jobId) ? req.params.jobId[0] : req.params.jobId;
    const job = jobId ? videoJobs.get(jobId) : undefined;
    if (!job || !jobId) {
      throw createHttpError('Video generation job not found or expired.', 404);
    }

    const ai = getGeminiClient();
    const updatedOperation = await ai.operations.getVideosOperation({
      operation: job.operation as never,
    });
    job.operation = updatedOperation;

    if (updatedOperation.error) {
      videoJobs.delete(jobId);
      const errMessage =
        typeof updatedOperation.error.message === 'string'
          ? updatedOperation.error.message
          : 'Video generation failed.';
      throw createHttpError(errMessage, 502);
    }

    if (updatedOperation.done) {
      const downloadLink = updatedOperation.response?.generatedVideos?.[0]?.video?.uri;
      if (!downloadLink) {
        videoJobs.delete(jobId);
        throw createHttpError('Generated video URI was missing in response.', 502);
      }
      job.downloadUri = downloadLink;
      res.json({
        done: true,
        videoUrl: `/api/gemini/video-download/${encodeURIComponent(jobId)}`,
      });
      return;
    }

    res.json({ done: false });
  } catch (err) {
    sendApiError(res, err);
  }
});

app.get('/api/gemini/video-download/:jobId', async (req: Request, res: Response) => {
  try {
    const jobId = Array.isArray(req.params.jobId) ? req.params.jobId[0] : req.params.jobId;
    const job = jobId ? videoJobs.get(jobId) : undefined;
    if (!job || !job.downloadUri) {
      throw createHttpError('Video is not ready or has expired.', 404);
    }

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey || apiKey === 'PLACEHOLDER_API_KEY') {
      throw createHttpError('GEMINI_API_KEY is not configured on the server.', 500);
    }

    const separator = job.downloadUri.includes('?') ? '&' : '?';
    const upstreamResponse = await fetch(`${job.downloadUri}${separator}key=${encodeURIComponent(apiKey)}`);
    if (!upstreamResponse.ok) {
      throw createHttpError(`Failed to fetch generated video (${upstreamResponse.status})`, 502);
    }

    const contentType = upstreamResponse.headers.get('content-type') || 'video/mp4';
    const arrayBuffer = await upstreamResponse.arrayBuffer();
    res.setHeader('Content-Type', contentType);
    res.send(Buffer.from(arrayBuffer));
  } catch (err) {
    sendApiError(res, err);
  }
});

// Unknown /api routes return JSON 404
app.use('/api', (_req: Request, res: Response) => {
  res.status(404).json({ error: 'API route not found' });
});

async function startServer(): Promise<void> {
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.use((_req: Request, res: Response) => {
      const indexHtmlPath = path.join(distPath, 'index.html');
      if (fs.existsSync(indexHtmlPath)) {
        res.sendFile(indexHtmlPath);
      } else {
        res.status(404).send('Production build not found. Run npm run build first.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://0.0.0.0:${PORT}`);
  });
}

if (!process.env.VERCEL) {
  startServer().catch((err) => {
    console.error('Failed to start server:', err);
    process.exit(1);
  });
}

export default app;
