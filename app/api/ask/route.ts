import { NextRequest, NextResponse } from 'next/server';
import { Type, ThinkingLevel } from '@google/genai';
import { cosineSimilarity, embedTexts, getGeminiClient } from '@/lib/gemini';
import { runKeywordSearch, tokenize } from '@/lib/chunker';
import type { AskApiResponse, CitationResult, DocumentChunk, RetrievalMode } from '@/lib/types';

interface AskRequestBody {
  question?: string;
  chunks?: DocumentChunk[];
  mode?: RetrievalMode;
}

export async function POST(req: NextRequest) {
  const startedAt = Date.now();

  try {
    const body = (await req.json()) as AskRequestBody;
    const question = (body.question ?? '').trim();
    const chunks = Array.isArray(body.chunks) ? body.chunks : [];
    const mode: RetrievalMode = body.mode === 'keyword' ? 'keyword' : 'embeddings';

    if (!question) {
      return NextResponse.json({ error: 'Please enter a question.' }, { status: 400 });
    }

    if (chunks.length === 0) {
      const emptyRes: AskApiResponse = {
        answered: false,
        answer:
          'No policy documents are currently indexed. Upload a .txt or .md policy file in the Documents tab first.',
        citations: [],
        retrievalMode: mode,
        latencyMs: Date.now() - startedAt,
        topScore: 0,
        modelUsed: mode === 'keyword' ? 'Browser Lexical Index' : 'gemini-embedding-2 + gemini-4-hydrogen',
      };
      return NextResponse.json(emptyRes);
    }

    if (mode === 'keyword') {
      const kw = runKeywordSearch(question, chunks);
      const res: AskApiResponse = {
        answered: kw.answered,
        answer: kw.answer,
        citations: kw.citations,
        retrievalMode: 'keyword',
        latencyMs: Math.max(4, Date.now() - startedAt),
        topScore: kw.topScore,
        modelUsed: 'Lexical Keyword Matcher',
      };
      return NextResponse.json(res);
    }

    // Semantic vector retrieval via gemini-embedding-2
    const chunkTexts = chunks.map(
      (c) => `Document: ${c.docTitle} (${c.category})\nSection: ${c.sectionTitle}\n${c.content}`
    );
    const allVectors = await embedTexts([question, ...chunkTexts]);
    const queryVector = allVectors[0];
    const chunkVectors = allVectors.slice(1);

    const qTokens = new Set(tokenize(question));

    const ranked = chunks
      .map((chunk, idx) => {
        const semanticScore = cosineSimilarity(queryVector, chunkVectors[idx] ?? []);
        // Small lexical tie-breaker boost for exact term hits (e.g., "YubiKey", "Ramp", "March 31")
        const chunkTokens = new Set(tokenize(`${chunk.docTitle} ${chunk.sectionTitle} ${chunk.content}`));
        let lexicalHits = 0;
        qTokens.forEach((t) => {
          if (chunkTokens.has(t)) lexicalHits += 1;
        });
        const lexicalBonus = qTokens.size > 0 ? (lexicalHits / qTokens.size) * 0.08 : 0;
        return {
          chunk,
          semanticScore,
          combinedScore: Math.min(0.99, semanticScore + lexicalBonus),
        };
      })
      .sort((a, b) => b.combinedScore - a.combinedScore);

    const topCandidates = ranked.slice(0, 5);
    const topScore = topCandidates[0]?.semanticScore ?? 0;

    // Hard low-similarity floor to avoid wasting LLM synthesis on completely unrelated questions
    if (topScore < 0.44) {
      const noMatchRes: AskApiResponse = {
        answered: false,
        answer:
          'I could not find any policy document in Lighthouse that answers this question. Rather than guessing, this query has been logged as a knowledge gap for HR and IT admins.',
        citations: [],
        retrievalMode: 'embeddings',
        latencyMs: Date.now() - startedAt,
        topScore: Number(topScore.toFixed(2)),
        modelUsed: 'gemini-embedding-2 + gemini-4-hydrogen',
      };
      return NextResponse.json(noMatchRes);
    }

    // Grounded synthesis with gemini-4-hydrogen + structured JSON schema
    const ai = getGeminiClient();
    const contextBlock = topCandidates
      .map(
        (item) =>
          `[CHUNK_ID: ${item.chunk.id}] | Document: ${item.chunk.docTitle} | Section: ${item.chunk.sectionTitle} | Similarity: ${(item.semanticScore * 100).toFixed(0)}%\n${item.chunk.content}`
      )
      .join('\n\n---\n\n');

    const llmResponse = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: `Employee Question: ${question}\n\nRetrieved Company Policy Chunks:\n${contextBlock}`,
      config: {
        thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        systemInstruction:
          'You are Lighthouse, an internal enterprise RAG helpdesk for HR, IT, Finance, and Workplace policies. ' +
          'Answer ONLY using facts explicitly stated in the provided Retrieved Company Policy Chunks. ' +
          'NEVER guess, extrapolate, or use outside knowledge. ' +
          'If the retrieved chunks do not clearly and directly answer the employee question, set "answered" to false, ' +
          'return an empty "citedChunkIds" array, and write a brief polite refusal explaining that no uploaded company policy covers this topic and it has been logged as a knowledge gap. ' +
          'If the chunks DO answer the question, set "answered" to true, list ONLY the exact CHUNK_ID values you used in "citedChunkIds", ' +
          'and write a clear, concise answer (2-4 sentences or short bullet points in clean Markdown) with concrete numbers, deadlines, or channels from the policy.',
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            answered: {
              type: Type.BOOLEAN,
              description: 'True only if the provided chunks directly answer the question; false otherwise.',
            },
            answer: {
              type: Type.STRING,
              description: 'Concise grounded answer in Markdown, or polite no-answer notice if unsupported.',
            },
            citedChunkIds: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: 'Exact CHUNK_ID strings from the provided chunks that support the answer.',
            },
          },
          required: ['answered', 'answer', 'citedChunkIds'],
        },
      },
    });

    const parsed = JSON.parse((llmResponse.text ?? '{}').trim()) as {
      answered?: boolean;
      answer?: string;
      citedChunkIds?: string[];
    };

    const isAnswered = Boolean(parsed.answered);
    const validCitedIds = new Set(Array.isArray(parsed.citedChunkIds) ? parsed.citedChunkIds : []);

    const citations: CitationResult[] = isAnswered
      ? topCandidates
          .filter((item) => validCitedIds.has(item.chunk.id))
          .map((item) => ({
            chunkId: item.chunk.id,
            docId: item.chunk.docId,
            docTitle: item.chunk.docTitle,
            fileName: item.chunk.fileName,
            sectionTitle: item.chunk.sectionTitle,
            chunkIndex: item.chunk.chunkIndex,
            excerpt:
              item.chunk.content.length > 220
                ? `${item.chunk.content.slice(0, 217)}...`
                : item.chunk.content,
            content: item.chunk.content,
            score: Number(item.semanticScore.toFixed(2)),
          }))
      : [];

    // If model said answered=true but omitted citations, attach the top supporting chunk if similarity >= 0.58
    if (isAnswered && citations.length === 0 && topCandidates[0] && topCandidates[0].semanticScore >= 0.58) {
      const top = topCandidates[0];
      citations.push({
        chunkId: top.chunk.id,
        docId: top.chunk.docId,
        docTitle: top.chunk.docTitle,
        fileName: top.chunk.fileName,
        sectionTitle: top.chunk.sectionTitle,
        chunkIndex: top.chunk.chunkIndex,
        excerpt:
          top.chunk.content.length > 220 ? `${top.chunk.content.slice(0, 217)}...` : top.chunk.content,
        content: top.chunk.content,
        score: Number(top.semanticScore.toFixed(2)),
      });
    }

    const finalResponse: AskApiResponse = {
      answered: isAnswered && citations.length > 0,
      answer:
        parsed.answer?.trim() ||
        'I could not find a policy matching that question in the uploaded documents.',
      citations,
      retrievalMode: 'embeddings',
      latencyMs: Date.now() - startedAt,
      topScore: Number(topScore.toFixed(2)),
      modelUsed: 'gemini-embedding-2 + gemini-4-hydrogen',
    };

    return NextResponse.json(finalResponse);
  } catch (err) {
    console.error('Lighthouse /api/ask error:', err);
    const message =
      err instanceof Error ? err.message : 'Unexpected server error while querying Lighthouse.';
    const status = message.includes('GEMINI_API_KEY') ? 503 : 500;
    return NextResponse.json({ error: message }, { status });
  }
}
