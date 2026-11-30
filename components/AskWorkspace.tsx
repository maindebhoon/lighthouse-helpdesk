'use client';

import React, { useEffect, useRef, useState } from 'react';
import Markdown from 'react-markdown';
import {
  AlertTriangle,
  ArrowUp,
  BookOpen,
  Check,
  Cpu,
  FileText,
  Search,
  ThumbsDown,
  ThumbsUp,
  X,
} from 'lucide-react';
import { SAMPLE_QUESTIONS } from '@/lib/sample-data';
import type {
  ActiveScreen,
  AskApiResponse,
  CitationResult,
  DocumentChunk,
  QueryLogEntry,
  RetrievalMode,
  UserRole,
} from '@/lib/types';

interface AskWorkspaceProps {
  chunks: DocumentChunk[];
  documentCount: number;
  role: UserRole;
  logs: QueryLogEntry[];
  prefillQuestion: string | null;
  onClearPrefill: () => void;
  onLogQuery: (entry: QueryLogEntry) => void;
  onRateQuery: (logId: string, rating: 'yes' | 'no') => void;
  onNavigate: (screen: ActiveScreen) => void;
}

export default function AskWorkspace({
  chunks,
  documentCount,
  role,
  logs,
  prefillQuestion,
  onClearPrefill,
  onLogQuery,
  onRateQuery,
  onNavigate,
}: AskWorkspaceProps) {
  const [question, setQuestion] = useState('');
  const [mode, setMode] = useState<RetrievalMode>('embeddings');
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [sessionEntryIds, setSessionEntryIds] = useState<string[]>([]);
  const [inspectedCitation, setInspectedCitation] = useState<CitationResult | null>(null);
  const feedEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (prefillQuestion) {
      setQuestion(prefillQuestion);
      onClearPrefill();
      inputRef.current?.focus();
    }
  }, [prefillQuestion, onClearPrefill]);

  const sessionEntries = sessionEntryIds
    .map((id) => logs.find((l) => l.id === id))
    .filter((item): item is QueryLogEntry => Boolean(item));

  useEffect(() => {
    if (sessionEntries.length > 0) {
      feedEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
    }
  }, [sessionEntries.length, isLoading]);

  const handleAsk = async (queryText?: string) => {
    const text = (queryText ?? question).trim();
    if (!text || isLoading) return;

    setIsLoading(true);
    setErrorMsg(null);
    setQuestion('');

    try {
      const response = await fetch('/api/ask', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          question: text,
          chunks,
          mode,
        }),
      });

      const data = (await response.json()) as AskApiResponse & { error?: string };

      if (!response.ok) {
        setErrorMsg(
          data.error ||
            'Unable to reach the retrieval service. You can switch to Browser Keyword mode or check Settings > Secrets.'
        );
        return;
      }

      const newEntry: QueryLogEntry = {
        id: `log-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        question: text,
        answer: data.answer,
        answered: data.answered,
        citations: data.citations ?? [],
        helpful: null,
        retrievalMode: data.retrievalMode ?? mode,
        latencyMs: data.latencyMs ?? 120,
        timestamp: new Date().toISOString(),
        askedByRole: role,
      };

      onLogQuery(newEntry);
      setSessionEntryIds((prev) => [...prev, newEntry.id]);
    } catch {
      setErrorMsg('Network error while contacting /api/ask. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="w-full max-w-[1060px] mx-auto flex flex-col gap-5 pb-10">
      {/* Workspace Header & Retrieval Mode Switcher */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pt-2">
        <div>
          <h1 className="font-display text-white text-[clamp(26px,3.6vw,44px)] leading-[1.08] tracking-[-0.04em]">
            Ask Policy Helpdesk
          </h1>
          <p className="text-sm text-[#b8b8bc] mt-2 max-w-[60ch]">
            Answers are generated strictly from {documentCount} indexed policy documents ({chunks.length}{' '}
            chunks). Unmatched questions refuse cleanly and log as knowledge gaps.
          </p>
        </div>

        {/* Interactive Retrieval Engine Segmented Control */}
        <div
          role="group"
          aria-label="Retrieval mode"
          className="inline-flex items-center p-1 rounded-full bg-[#1a1a1d] border border-white/12 self-start md:self-auto shrink-0"
        >
          <button
            type="button"
            onClick={() => setMode('embeddings')}
            className={`px-3.5 py-1.5 rounded-full text-xs font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
              mode === 'embeddings'
                ? 'bg-white text-black'
                : 'text-[#b0b0b5] hover:text-white'
            }`}
          >
            <Cpu className="w-3.5 h-3.5" />
            <span>Embeddings + LLM</span>
          </button>
          <button
            type="button"
            onClick={() => setMode('keyword')}
            className={`px-3.5 py-1.5 rounded-full text-xs font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
              mode === 'keyword'
                ? 'bg-white text-black'
                : 'text-[#b0b0b5] hover:text-white'
            }`}
          >
            <Search className="w-3.5 h-3.5" />
            <span>Keyword Match</span>
          </button>
        </div>
      </div>

      {/* Main Split: Q&A Stream + Source Evidence Inspector */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <div className="lg:col-span-8 flex flex-col gap-4">
          {/* Prompt Input Bar */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void handleAsk();
            }}
            className="lh-surface rounded-2xl p-2.5 flex items-center gap-2 focus-within:border-white/35 transition-colors"
          >
            <input
              ref={inputRef}
              type="text"
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              placeholder="Ask about PTO rollover, laptop encryption, travel caps, or home office stipend..."
              aria-label="Ask a company policy question"
              className="flex-1 bg-transparent px-3 py-2.5 text-sm text-white placeholder:text-[#78787f] focus:outline-none min-w-0"
            />
            <button
              type="submit"
              disabled={isLoading || !question.trim()}
              aria-label="Submit question"
              className="h-10 px-4 rounded-full bg-white text-black text-xs font-semibold inline-flex items-center gap-1.5 hover:bg-white/90 disabled:opacity-40 disabled:cursor-not-allowed transition-all cursor-pointer shrink-0"
            >
              <span>{isLoading ? 'Searching' : 'Ask'}</span>
              <ArrowUp className="w-3.5 h-3.5" />
            </button>
          </form>

          {/* Sample Prompts Strip */}
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs text-[#8e8e8e] mr-1">Try asking:</span>
            {SAMPLE_QUESTIONS.map((sample) => (
              <button
                key={sample.label}
                type="button"
                disabled={isLoading}
                onClick={() => void handleAsk(sample.question)}
                className="text-xs px-3 py-1.5 rounded-full bg-white/[0.06] hover:bg-white/[0.14] border border-white/10 text-white/85 transition-colors cursor-pointer whitespace-nowrap"
              >
                {sample.label}
              </button>
            ))}
          </div>

          {errorMsg && (
            <div className="rounded-xl border border-red-400/35 bg-red-950/50 px-4 py-3 text-sm text-red-100 flex items-start justify-between gap-3">
              <div className="flex items-start gap-2.5">
                <AlertTriangle className="w-4 h-4 text-red-300 shrink-0 mt-0.5" />
                <div>
                  <p className="font-medium text-red-100">Retrieval request failed</p>
                  <p className="text-xs text-red-200/80 mt-0.5">{errorMsg}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setErrorMsg(null)}
                aria-label="Dismiss error"
                className="text-red-200/70 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          {/* Conversation Feed */}
          {sessionEntries.length === 0 && !isLoading ? (
            <div className="lh-surface rounded-2xl p-8 text-center flex flex-col items-center gap-3">
              <div className="w-11 h-11 rounded-full bg-white/10 border border-white/15 grid place-items-center text-white">
                <BookOpen className="w-5 h-5" />
              </div>
              <h2 className="text-base font-medium text-white">
                Zero hallucinations. Every answer cites its source.
              </h2>
              <p className="text-sm text-[#9c9ca3] max-w-md leading-relaxed">
                Ask any question about HR leave, IT security, business travel, or home office
                stipends—or try an uncovered topic to see Lighthouse refuse and record a knowledge
                gap.
              </p>
              <div className="flex items-center gap-4 text-xs text-[#8e8e8e] pt-1">
                <span>{documentCount} active documents</span>
                <span aria-hidden="true">·</span>
                <span>{chunks.length} searchable chunks</span>
                <span aria-hidden="true">·</span>
                <button
                  type="button"
                  onClick={() => onNavigate('documents')}
                  className="text-white underline underline-offset-4 hover:text-white/80 cursor-pointer"
                >
                  Manage documents
                </button>
              </div>
            </div>
          ) : (
            <div className="flex flex-col gap-4">
              {sessionEntries.map((entry) => (
                <article
                  key={entry.id}
                  className="lh-surface rounded-2xl p-5 flex flex-col gap-4"
                >
                  {/* Question Header */}
                  <div className="flex items-start justify-between gap-3 border-b border-white/10 pb-3">
                    <h3 className="text-[15px] font-medium text-white leading-snug">
                      {entry.question}
                    </h3>
                    <div className="text-xs text-[#8e8e8e] tabular-nums whitespace-nowrap shrink-0 flex items-center gap-1.5">
                      <span>{entry.retrievalMode === 'embeddings' ? 'Embeddings' : 'Keyword'}</span>
                      <span aria-hidden="true">·</span>
                      <span>{entry.latencyMs}ms</span>
                    </div>
                  </div>

                  {/* Grounded Answer OR No-Answer Refusal */}
                  {entry.answered ? (
                    <div className="text-sm text-[#e4e4e7] leading-relaxed prose prose-invert prose-sm max-w-none prose-p:my-1.5 prose-strong:text-white prose-ul:my-1.5">
                      <Markdown>{entry.answer}</Markdown>
                    </div>
                  ) : (
                    <div className="rounded-xl bg-amber-500/[0.08] border border-amber-400/25 p-4 flex items-start gap-3">
                      <AlertTriangle className="w-4 h-4 text-amber-300 shrink-0 mt-0.5" />
                      <div className="space-y-1.5">
                        <p className="text-xs font-medium text-amber-200">
                          No matching policy found — logged as knowledge gap
                        </p>
                        <p className="text-sm text-white/85 leading-relaxed">{entry.answer}</p>
                        <button
                          type="button"
                          onClick={() => onNavigate('analytics')}
                          className="text-xs text-amber-200 underline underline-offset-4 hover:text-white cursor-pointer"
                        >
                          View in Knowledge Gaps Dashboard
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Clickable Source Citations */}
                  {entry.citations.length > 0 && (
                    <div className="flex flex-col gap-2">
                      <span className="text-xs text-[#8e8e8e]">
                        Sources ({entry.citations.length}) — click to inspect chunk
                      </span>
                      <div className="flex flex-wrap gap-2">
                        {entry.citations.map((cit) => {
                          const isSelected = inspectedCitation?.chunkId === cit.chunkId;
                          return (
                            <button
                              key={cit.chunkId}
                              type="button"
                              onClick={() => setInspectedCitation(cit)}
                              className={`text-left text-xs px-3 py-1.5 rounded-lg border transition-colors cursor-pointer inline-flex items-center gap-2 ${
                                isSelected
                                  ? 'bg-white text-black border-white font-medium'
                                  : 'bg-white/[0.06] text-white/90 border-white/12 hover:bg-white/[0.12]'
                              }`}
                            >
                              <FileText className="w-3.5 h-3.5 shrink-0 opacity-75" />
                              <span className="truncate max-w-[200px]">{cit.docTitle}</span>
                              <span className="opacity-50" aria-hidden="true">
                                ·
                              </span>
                              <span className="truncate max-w-[130px] opacity-80">
                                {cit.sectionTitle}
                              </span>
                              <span className="tabular-nums opacity-70">
                                {Math.round(cit.score * 100)}%
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* Helpful Rating (Yes / No) */}
                  <div className="flex items-center justify-between gap-3 pt-2 border-t border-white/10">
                    <span className="text-xs text-[#9c9ca3]">Was this answer helpful?</span>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => onRateQuery(entry.id, 'yes')}
                        className={`h-8 px-3 rounded-full text-xs font-medium inline-flex items-center gap-1.5 border transition-colors cursor-pointer ${
                          entry.helpful === 'yes'
                            ? 'bg-emerald-500/20 border-emerald-400/50 text-emerald-200'
                            : 'bg-white/[0.04] border-white/12 text-white/80 hover:bg-white/[0.1]'
                        }`}
                      >
                        <ThumbsUp className="w-3.5 h-3.5" />
                        <span>Yes</span>
                        {entry.helpful === 'yes' && <Check className="w-3 h-3" />}
                      </button>
                      <button
                        type="button"
                        onClick={() => onRateQuery(entry.id, 'no')}
                        className={`h-8 px-3 rounded-full text-xs font-medium inline-flex items-center gap-1.5 border transition-colors cursor-pointer ${
                          entry.helpful === 'no'
                            ? 'bg-red-500/20 border-red-400/50 text-red-200'
                            : 'bg-white/[0.04] border-white/12 text-white/80 hover:bg-white/[0.1]'
                        }`}
                      >
                        <ThumbsDown className="w-3.5 h-3.5" />
                        <span>No</span>
                        {entry.helpful === 'no' && <Check className="w-3 h-3" />}
                      </button>
                    </div>
                  </div>
                </article>
              ))}

              {isLoading && (
                <div className="lh-surface rounded-2xl p-5 space-y-3 animate-pulse">
                  <div className="h-4 w-2/3 bg-white/15 rounded" />
                  <div className="h-3 w-full bg-white/10 rounded" />
                  <div className="h-3 w-5/6 bg-white/10 rounded" />
                  <div className="flex gap-2 pt-2">
                    <div className="h-7 w-40 bg-white/10 rounded-lg" />
                    <div className="h-7 w-32 bg-white/10 rounded-lg" />
                  </div>
                </div>
              )}
              <div ref={feedEndRef} />
            </div>
          )}
        </div>

        {/* Right Column: Source Chunk Evidence Inspector */}
        <aside className="lg:col-span-4 lh-surface rounded-2xl p-5 flex flex-col gap-4 lg:sticky lg:top-6">
          <div className="flex items-center justify-between border-b border-white/10 pb-3">
            <div>
              <h2 className="text-sm font-semibold text-white">Source Chunk Inspector</h2>
              <p className="text-xs text-[#8e8e8e] mt-0.5">
                Verify exact policy wording behind citations
              </p>
            </div>
            {inspectedCitation && (
              <button
                type="button"
                onClick={() => setInspectedCitation(null)}
                aria-label="Clear inspected source"
                className="text-[#8e8e8e] hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          {inspectedCitation ? (
            <div className="flex flex-col gap-3">
              <div>
                <p className="text-sm font-medium text-white">{inspectedCitation.docTitle}</p>
                <div className="flex flex-wrap items-center gap-1.5 text-xs text-[#9c9ca3] mt-1">
                  <span>{inspectedCitation.sectionTitle}</span>
                  <span aria-hidden="true">·</span>
                  <span className="tabular-nums">Chunk #{inspectedCitation.chunkIndex}</span>
                  <span aria-hidden="true">·</span>
                  <span className="text-white tabular-nums">
                    {Math.round(inspectedCitation.score * 100)}% match
                  </span>
                </div>
              </div>

              <div className="rounded-xl bg-black/55 border border-white/10 p-3.5 text-xs text-[#d8d8dc] leading-relaxed whitespace-pre-wrap">
                {inspectedCitation.content}
              </div>

              <div className="text-[11px] text-[#8e8e8e] font-mono-code truncate">
                {inspectedCitation.fileName}
              </div>
            </div>
          ) : (
            <div className="py-6 text-center flex flex-col items-center gap-2.5">
              <FileText className="w-5 h-5 text-[#6e6e77]" />
              <p className="text-xs text-[#9c9ca3] leading-relaxed max-w-[26ch]">
                Click any source citation chip under an answer to inspect the exact retrieved
                document chunk and similarity score.
              </p>
            </div>
          )}

          <div className="border-t border-white/10 pt-3 flex items-center justify-between text-xs text-[#8e8e8e]">
            <span>Active engine</span>
            <span className="text-white/90 font-medium">
              {mode === 'embeddings' ? 'Gemini Embeddings + LLM' : 'Browser Keyword Match'}
            </span>
          </div>
        </aside>
      </div>
    </div>
  );
}
