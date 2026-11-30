'use client';

import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowUpRight,
  CheckCircle2,
  FilePlus2,
  RotateCcw,
  ThumbsDown,
  ThumbsUp,
} from 'lucide-react';
import type { QueryLogEntry, UserRole } from '@/lib/types';

interface AnalyticsWorkspaceProps {
  logs: QueryLogEntry[];
  role: UserRole;
  onDraftDocForGap: (question: string) => void;
  onResolveGap: (logId: string) => void;
  onTestQuestion: (question: string) => void;
  onResetDemo: () => void;
}

type LogFilter = 'all' | 'answered' | 'unanswered' | 'helpful' | 'unhelpful';

export default function AnalyticsWorkspace({
  logs,
  role,
  onDraftDocForGap,
  onResolveGap,
  onTestQuestion,
  onResetDemo,
}: AnalyticsWorkspaceProps) {
  const [logFilter, setLogFilter] = useState<LogFilter>('all');

  const metrics = useMemo(() => {
    const total = logs.length;
    const answeredCount = logs.filter((l) => l.answered).length;
    const shareAnswered = total > 0 ? (answeredCount / total) * 100 : 0;

    const rated = logs.filter((l) => l.helpful !== null);
    const helpfulYes = rated.filter((l) => l.helpful === 'yes').length;
    const helpfulPct = rated.length > 0 ? (helpfulYes / rated.length) * 100 : 0;

    const openGaps = logs.filter((l) => !l.answered && !l.gapResolved);

    // Aggregate most-asked questions (case-insensitive normalization)
    const grouped = new Map<
      string,
      {
        question: string;
        count: number;
        answeredCount: number;
        yesCount: number;
        ratedCount: number;
      }
    >();

    for (const log of logs) {
      const key = log.question.trim().toLowerCase().replace(/\?+$/, '');
      const existing = grouped.get(key) ?? {
        question: log.question,
        count: 0,
        answeredCount: 0,
        yesCount: 0,
        ratedCount: 0,
      };
      existing.count += 1;
      if (log.answered) existing.answeredCount += 1;
      if (log.helpful !== null) {
        existing.ratedCount += 1;
        if (log.helpful === 'yes') existing.yesCount += 1;
      }
      grouped.set(key, existing);
    }

    const topQuestions = Array.from(grouped.values())
      .sort((a, b) => b.count - a.count)
      .slice(0, 6);

    return {
      total,
      answeredCount,
      shareAnswered,
      ratedCount: rated.length,
      helpfulYes,
      helpfulPct,
      openGaps,
      topQuestions,
    };
  }, [logs]);

  const filteredLogs = useMemo(() => {
    return logs.filter((log) => {
      if (logFilter === 'answered') return log.answered;
      if (logFilter === 'unanswered') return !log.answered;
      if (logFilter === 'helpful') return log.helpful === 'yes';
      if (logFilter === 'unhelpful') return log.helpful === 'no';
      return true;
    });
  }, [logs, logFilter]);

  return (
    <div className="w-full max-w-[1060px] mx-auto flex flex-col gap-5 pb-10">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pt-2">
        <div>
          <h1 className="font-display text-white text-[clamp(26px,3.6vw,44px)] leading-[1.08] tracking-[-0.04em]">
            Helpdesk Analytics
          </h1>
          <p className="text-sm text-[#b8b8bc] mt-2">
            Live query telemetry, helpfulness feedback, and unanswered policy gaps across HR and IT.
          </p>
        </div>

        <button
          type="button"
          onClick={onResetDemo}
          className="h-9 px-3.5 rounded-full bg-white/[0.06] hover:bg-white/[0.12] border border-white/12 text-xs text-white/85 inline-flex items-center gap-1.5 transition-colors cursor-pointer self-start sm:self-auto whitespace-nowrap"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>Reset Demo Data</span>
        </button>
      </div>

      {/* 4 Dot-Matrix KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="lh-surface rounded-2xl p-5 flex flex-col gap-1">
          <span className="font-display text-2xl text-white leading-none mb-1">#</span>
          <span className="text-2xl font-semibold text-white tabular-nums">{metrics.total}</span>
          <span className="text-xs text-[#8e8e8e]">Questions Asked</span>
        </div>

        <div className="lh-surface rounded-2xl p-5 flex flex-col gap-1">
          <span className="font-display text-2xl text-white leading-none mb-1">%</span>
          <span className="text-2xl font-semibold text-white tabular-nums">
            {metrics.shareAnswered.toFixed(1)}%
          </span>
          <span className="text-xs text-[#8e8e8e]">
            Share Answered ({metrics.answeredCount}/{metrics.total})
          </span>
        </div>

        <div className="lh-surface rounded-2xl p-5 flex flex-col gap-1">
          <span className="font-display text-2xl text-white leading-none mb-1">*</span>
          <span className="text-2xl font-semibold text-white tabular-nums">
            {metrics.ratedCount > 0 ? `${Math.round(metrics.helpfulPct)}%` : '—'}
          </span>
          <span className="text-xs text-[#8e8e8e]">
            Helpful Rating ({metrics.helpfulYes}/{metrics.ratedCount} votes)
          </span>
        </div>

        <div className="lh-surface rounded-2xl p-5 flex flex-col gap-1">
          <span className="font-display text-2xl text-white leading-none mb-1">!</span>
          <span className="text-2xl font-semibold text-white tabular-nums">
            {metrics.openGaps.length}
          </span>
          <span className="text-xs text-[#8e8e8e]">Open Knowledge Gaps</span>
        </div>
      </div>

      {/* Two-Column Breakdown: Most-Asked + Knowledge Gaps */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Most-Asked Questions */}
        <section className="lg:col-span-6 lh-surface rounded-2xl p-5 flex flex-col gap-4">
          <div className="border-b border-white/10 pb-3">
            <h2 className="text-sm font-semibold text-white">Most-Asked Questions</h2>
            <p className="text-xs text-[#8e8e8e] mt-0.5">
              Click any question to re-run it live in the Ask workspace
            </p>
          </div>

          <div className="divide-y divide-white/8">
            {metrics.topQuestions.map((item) => {
              const answeredRatio = Math.round((item.answeredCount / item.count) * 100);
              return (
                <button
                  key={item.question}
                  type="button"
                  onClick={() => onTestQuestion(item.question)}
                  className="w-full py-3 first:pt-0 last:pb-0 flex items-center justify-between gap-3 text-left group cursor-pointer"
                >
                  <div className="min-w-0 flex-1">
                    <p className="text-sm text-white/95 group-hover:text-white truncate">
                      {item.question}
                    </p>
                    <div className="flex items-center gap-2 text-xs text-[#8e8e8e] mt-1 tabular-nums">
                      <span>{item.count}× asked</span>
                      <span aria-hidden="true">·</span>
                      <span
                        className={answeredRatio > 0 ? 'text-emerald-300/90' : 'text-amber-300/90'}
                      >
                        {answeredRatio > 0 ? 'Answered' : 'No policy match'}
                      </span>
                      {item.ratedCount > 0 && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span>
                            {Math.round((item.yesCount / item.ratedCount) * 100)}% helpful
                          </span>
                        </>
                      )}
                    </div>
                  </div>
                  <ArrowUpRight className="w-4 h-4 text-[#6e6e77] group-hover:text-white shrink-0 transition-colors" />
                </button>
              );
            })}
          </div>
        </section>

        {/* Knowledge Gaps (Questions with No Answer) */}
        <section className="lg:col-span-6 lh-surface rounded-2xl p-5 flex flex-col gap-4">
          <div className="border-b border-white/10 pb-3">
            <h2 className="text-sm font-semibold text-white">Knowledge Gaps (Unanswered)</h2>
            <p className="text-xs text-[#8e8e8e] mt-0.5">
              Questions where Lighthouse refused to guess — draft new policies to close them
            </p>
          </div>

          {metrics.openGaps.length === 0 ? (
            <div className="py-8 text-center flex flex-col items-center gap-2">
              <CheckCircle2 className="w-6 h-6 text-emerald-400" />
              <p className="text-sm font-medium text-white">All knowledge gaps addressed</p>
              <p className="text-xs text-[#8e8e8e] max-w-xs">
                Every logged unanswered question has been resolved or covered by an uploaded policy.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-white/8">
              {metrics.openGaps.map((gap) => (
                <div
                  key={gap.id}
                  className="py-3.5 first:pt-0 last:pb-0 flex flex-col gap-2.5"
                >
                  <div className="flex items-start gap-2.5">
                    <AlertCircle className="w-4 h-4 text-amber-300 shrink-0 mt-0.5" />
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium text-white leading-snug">{gap.question}</p>
                      <p className="text-xs text-[#8e8e8e] mt-0.5 tabular-nums">
                        Logged {new Date(gap.timestamp).toLocaleDateString()} ·{' '}
                        {gap.retrievalMode === 'embeddings' ? 'Embeddings' : 'Keyword'}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 pl-6">
                    {role === 'admin' && (
                      <button
                        type="button"
                        onClick={() => onDraftDocForGap(gap.question)}
                        className="h-8 px-3 rounded-full bg-white text-black text-xs font-semibold inline-flex items-center gap-1.5 hover:bg-white/90 transition-colors cursor-pointer"
                      >
                        <FilePlus2 className="w-3.5 h-3.5" />
                        <span>Draft Policy Doc</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => onResolveGap(gap.id)}
                      className="h-8 px-3 rounded-full bg-white/[0.06] hover:bg-white/[0.12] border border-white/12 text-xs text-white/85 transition-colors cursor-pointer"
                    >
                      Mark Resolved
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* Query & Feedback Audit Log (DynamoDB / Athena view) */}
      <section className="lh-surface rounded-2xl p-5 flex flex-col gap-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-white/10 pb-3">
          <div>
            <h2 className="text-sm font-semibold text-white">Query & Feedback Log</h2>
            <p className="text-xs text-[#8e8e8e] mt-0.5">
              Mirrors the DynamoDB log stream queried by Amazon Athena
            </p>
          </div>

          <div className="flex items-center gap-1 p-1 rounded-full bg-black/50 border border-white/10 overflow-x-auto">
            {(
              [
                ['all', 'All'],
                ['answered', 'Answered'],
                ['unanswered', 'Gaps'],
                ['helpful', 'Helpful'],
                ['unhelpful', 'Not Helpful'],
              ] as [LogFilter, string][]
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setLogFilter(key)}
                className={`px-3 py-1 rounded-full text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                  logFilter === key
                    ? 'bg-white text-black'
                    : 'text-[#9c9ca3] hover:text-white'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-white/10 text-[#8e8e8e]">
                <th className="py-2.5 pr-4 font-medium">Question</th>
                <th className="py-2.5 px-3 font-medium whitespace-nowrap">Outcome</th>
                <th className="py-2.5 px-3 font-medium whitespace-nowrap">Sources</th>
                <th className="py-2.5 px-3 font-medium whitespace-nowrap">Rating</th>
                <th className="py-2.5 pl-3 font-medium text-right whitespace-nowrap">Latency</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/8">
              {filteredLogs.map((log) => (
                <tr key={log.id} className="hover:bg-white/[0.03] transition-colors">
                  <td className="py-3 pr-4 text-white/95 max-w-[380px] truncate">
                    {log.question}
                  </td>
                  <td className="py-3 px-3 whitespace-nowrap">
                    {log.answered ? (
                      <span className="text-emerald-300">Answered</span>
                    ) : (
                      <span className="text-amber-300">
                        {log.gapResolved ? 'Gap resolved' : 'Knowledge gap'}
                      </span>
                    )}
                  </td>
                  <td className="py-3 px-3 text-[#a1a1aa] tabular-nums whitespace-nowrap">
                    {log.citations.length > 0
                      ? `${log.citations[0].docTitle}${
                          log.citations.length > 1 ? ` +${log.citations.length - 1}` : ''
                        }`
                      : 'None'}
                  </td>
                  <td className="py-3 px-3 whitespace-nowrap">
                    {log.helpful === 'yes' ? (
                      <span className="inline-flex items-center gap-1 text-emerald-300">
                        <ThumbsUp className="w-3 h-3" /> Yes
                      </span>
                    ) : log.helpful === 'no' ? (
                      <span className="inline-flex items-center gap-1 text-red-300">
                        <ThumbsDown className="w-3 h-3" /> No
                      </span>
                    ) : (
                      <span className="text-[#6e6e77]">Unrated</span>
                    )}
                  </td>
                  <td className="py-3 pl-3 text-right text-[#a1a1aa] tabular-nums whitespace-nowrap">
                    {log.latencyMs}ms
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
