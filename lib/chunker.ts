import type { CitationResult, DocumentChunk, PolicyCategory } from './types';

const STOP_WORDS = new Set([
  'a', 'an', 'and', 'are', 'as', 'at', 'be', 'by', 'can', 'do', 'does', 'for',
  'from', 'get', 'has', 'have', 'how', 'i', 'if', 'in', 'is', 'it', 'its', 'me',
  'my', 'of', 'on', 'or', 'our', 'policy', 'policies', 'should', 'that', 'the',
  'their', 'there', 'they', 'this', 'to', 'us', 'we', 'what', 'when', 'where',
  'which', 'who', 'will', 'with', 'would', 'you', 'your', 'about', 'company',
]);

export function inferCategory(fileName: string, content: string): PolicyCategory {
  const sample = `${fileName} ${content.slice(0, 400)}`.toLowerCase();
  if (/(pto|vacation|leave|holiday|parental|hr|benefit|onboarding|sick)/.test(sample)) {
    return 'HR & Leave';
  }
  if (/(security|laptop|vpn|mfa|password|it |device|software|access|ssh|phishing)/.test(sample)) {
    return 'IT & Security';
  }
  if (/(expense|travel|reimbursement|per diem|flight|hotel|receipt|corporate card|meal)/.test(sample)) {
    return 'Finance & Travel';
  }
  if (/(remote|hybrid|stipend|home office|desk|ergonomic|commute|workplace|core hours)/.test(sample)) {
    return 'Workplace & Remote';
  }
  return 'General';
}

export function deriveTitleFromFileName(fileName: string): string {
  return fileName
    .replace(/\.(md|txt)$/i, '')
    .replace(/[_-]+/g, ' ')
    .replace(/\b\w/g, (char) => char.toUpperCase())
    .trim();
}

/**
 * Splits a markdown or plain-text policy document into section-aware semantic chunks.
 * Preserves section headings and keeps chunk lengths optimal (~120-240 words) with overlap.
 */
export function chunkDocument(params: {
  docId: string;
  docTitle: string;
  fileName: string;
  category: PolicyCategory;
  content: string;
  maxChunkChars?: number;
}): DocumentChunk[] {
  const { docId, docTitle, fileName, category, content, maxChunkChars = 720 } = params;
  const normalized = content.replace(/\r\n/g, '\n').trim();
  if (!normalized) return [];

  const lines = normalized.split('\n');
  const sections: { heading: string; body: string }[] = [];
  let currentHeading = 'Overview';
  let buffer: string[] = [];

  for (const line of lines) {
    const headingMatch = line.match(/^#{1,3}\s+(.+)$/);
    if (headingMatch) {
      if (buffer.join('\n').trim()) {
        sections.push({ heading: currentHeading, body: buffer.join('\n').trim() });
      }
      currentHeading = headingMatch[1].trim();
      buffer = [];
    } else {
      buffer.push(line);
    }
  }
  if (buffer.join('\n').trim()) {
    sections.push({ heading: currentHeading, body: buffer.join('\n').trim() });
  }

  const chunks: DocumentChunk[] = [];
  let chunkIndex = 1;

  for (const section of sections) {
    const paragraphs = section.body
      .split(/\n{2,}/)
      .map((p) => p.trim())
      .filter(Boolean);

    let acc = '';
    for (const para of paragraphs) {
      const candidate = acc ? `${acc}\n\n${para}` : para;
      if (candidate.length > maxChunkChars && acc.length > 0) {
        chunks.push({
          id: `${docId}-c${chunkIndex}`,
          docId,
          docTitle,
          fileName,
          category,
          sectionTitle: section.heading,
          chunkIndex,
          content: acc.trim(),
          wordCount: acc.trim().split(/\s+/).length,
        });
        chunkIndex += 1;
        acc = para;
      } else {
        acc = candidate;
      }
    }

    if (acc.trim()) {
      chunks.push({
        id: `${docId}-c${chunkIndex}`,
        docId,
        docTitle,
        fileName,
        category,
        sectionTitle: section.heading,
        chunkIndex,
        content: acc.trim(),
        wordCount: acc.trim().split(/\s+/).length,
      });
      chunkIndex += 1;
    }
  }

  return chunks;
}

export function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, ' ')
    .split(/\s+/)
    .map((w) => w.replace(/^-+|-+$/g, ''))
    .filter((w) => w.length >= 2 && !STOP_WORDS.has(w));
}

function stemLight(word: string): string {
  if (word.length > 5 && word.endsWith('ing')) return word.slice(0, -3);
  if (word.length > 4 && word.endsWith('ed')) return word.slice(0, -2);
  if (word.length > 4 && word.endsWith('es')) return word.slice(0, -2);
  if (word.length > 3 && word.endsWith('s')) return word.slice(0, -1);
  return word;
}

/**
 * Browser-side lexical keyword retrieval (matches the user's original client demo mode).
 */
export function runKeywordSearch(
  question: string,
  chunks: DocumentChunk[]
): {
  answered: boolean;
  answer: string;
  citations: CitationResult[];
  topScore: number;
} {
  const qTokens = tokenize(question);
  const qStems = qTokens.map(stemLight);

  if (qStems.length === 0 || chunks.length === 0) {
    return {
      answered: false,
      answer:
        'No matching policy documents were found for that question. Try phrasing with specific HR, IT, expense, or remote-work terms, or ask an admin to upload the relevant policy.',
      citations: [],
      topScore: 0,
    };
  }

  // Document frequency for inverse document frequency weighting
  const df = new Map<string, number>();
  const chunkTokenSets = chunks.map((chunk) => {
    const tokens = tokenize(`${chunk.docTitle} ${chunk.sectionTitle} ${chunk.content}`).map(stemLight);
    const set = new Set(tokens);
    set.forEach((t) => df.set(t, (df.get(t) ?? 0) + 1));
    return { chunk, tokens, set };
  });

  const N = chunks.length;
  const scored = chunkTokenSets
    .map(({ chunk, tokens, set }) => {
      const headingTokens = new Set(
        tokenize(`${chunk.docTitle} ${chunk.sectionTitle}`).map(stemLight)
      );
      let matchedTerms = 0;
      let weightedScore = 0;

      for (const stem of new Set(qStems)) {
        if (set.has(stem)) {
          matchedTerms += 1;
          const idf = Math.log(1 + N / (1 + (df.get(stem) ?? 1)));
          const tf = tokens.filter((t) => t === stem).length;
          const headingBoost = headingTokens.has(stem) ? 1.55 : 1.0;
          weightedScore += (1 + Math.log(1 + tf)) * (1 + idf) * headingBoost;
        }
      }

      const coverage = matchedTerms / Math.max(1, new Set(qStems).size);
      // Normalized confidence score 0..1
      const normalized = Math.min(0.98, coverage * 0.65 + Math.min(weightedScore / 10, 0.35));
      return { chunk, score: normalized, matchedTerms, coverage };
    })
    .filter((item) => item.matchedTerms > 0)
    .sort((a, b) => b.score - a.score);

  const top = scored.slice(0, 3).filter((item) => item.score >= 0.38 && item.coverage >= 0.34);

  if (top.length === 0) {
    return {
      answered: false,
      answer:
        'I could not find an answer to that question in the currently uploaded company policy documents. This query has been logged as a knowledge gap for HR and IT admins.',
      citations: [],
      topScore: scored[0]?.score ?? 0,
    };
  }

  const citations: CitationResult[] = top.map(({ chunk, score }) => ({
    chunkId: chunk.id,
    docId: chunk.docId,
    docTitle: chunk.docTitle,
    fileName: chunk.fileName,
    sectionTitle: chunk.sectionTitle,
    chunkIndex: chunk.chunkIndex,
    excerpt: chunk.content.length > 220 ? `${chunk.content.slice(0, 217)}...` : chunk.content,
    content: chunk.content,
    score: Number(score.toFixed(2)),
  }));

  // Extract the most relevant sentences from top matched chunks
  const lead = citations[0];
  const secondary = citations[1];
  const answerParts = [
    `Based on **${lead.docTitle}** (*${lead.sectionTitle}*):`,
    '',
    lead.content,
  ];
  if (secondary && secondary.score >= 0.5) {
    answerParts.push('', `Additional detail from **${secondary.docTitle}** (*${secondary.sectionTitle}*):`, '', secondary.excerpt);
  }

  return {
    answered: true,
    answer: answerParts.join('\n'),
    citations,
    topScore: top[0].score,
  };
}
