import { GoogleGenAI } from '@google/genai';
import crypto from 'crypto';

let cachedClient: GoogleGenAI | null = null;

export function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    throw new Error('GEMINI_API_KEY is not configured on the server.');
  }
  if (!cachedClient) {
    cachedClient = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });
  }
  return cachedClient;
}

// In-memory vector cache keyed by content hash to keep repeated RAG queries fast
const embeddingCache = new Map<string, number[]>();

function hashText(text: string): string {
  return crypto.createHash('sha256').update(text).digest('hex');
}

export async function embedTexts(texts: string[]): Promise<number[][]> {
  const ai = getGeminiClient();
  const results: (number[] | null)[] = new Array(texts.length).fill(null);
  const missingIndices: number[] = [];
  const missingTexts: string[] = [];

  texts.forEach((text, i) => {
    const key = hashText(text);
    const hit = embeddingCache.get(key);
    if (hit) {
      results[i] = hit;
    } else {
      missingIndices.push(i);
      missingTexts.push(text);
    }
  });

  if (missingTexts.length > 0) {
    // Batch up to 32 items per embedContent request
    const BATCH_SIZE = 32;
    for (let start = 0; start < missingTexts.length; start += BATCH_SIZE) {
      const sliceTexts = missingTexts.slice(start, start + BATCH_SIZE);
      const sliceIndices = missingIndices.slice(start, start + BATCH_SIZE);

      const response = await ai.models.embedContent({
        model: 'gemini-embedding-2',
        contents: sliceTexts,
      });

      const vectors = response.embeddings ?? [];
      sliceIndices.forEach((origIdx, j) => {
        const values = vectors[j]?.values;
        if (values && values.length > 0) {
          embeddingCache.set(hashText(sliceTexts[j]), values);
          results[origIdx] = values;
        }
      });
    }
  }

  return results.map((vec) => vec ?? []);
}

export function cosineSimilarity(a: number[], b: number[]): number {
  if (a.length === 0 || b.length === 0 || a.length !== b.length) return 0;
  let dot = 0;
  let normA = 0;
  let normB = 0;
  for (let i = 0; i < a.length; i += 1) {
    dot += a[i] * b[i];
    normA += a[i] * a[i];
    normB += b[i] * b[i];
  }
  const denom = Math.sqrt(normA) * Math.sqrt(normB);
  return denom === 0 ? 0 : dot / denom;
}
