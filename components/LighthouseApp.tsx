'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import Header from './Header';
import HomeHero from './HomeHero';
import AskWorkspace from './AskWorkspace';
import DocumentsWorkspace from './DocumentsWorkspace';
import AnalyticsWorkspace from './AnalyticsWorkspace';
import AwsBlueprintWorkspace from './AwsBlueprintWorkspace';
import { createInitialDocuments, createInitialLogs } from '@/lib/sample-data';
import type { ActiveScreen, PolicyDocument, QueryLogEntry, UserRole } from '@/lib/types';

const STORAGE_DOCS_KEY = 'lighthouse_docs_v1';
const STORAGE_LOGS_KEY = 'lighthouse_logs_v1';
const BG_VIDEO_URL =
  'https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20260809_012548_ef22562c-c0ae-4816-ad9d-f8922af4e6a7.mp4';

export default function LighthouseApp() {
  const [activeScreen, setActiveScreen] = useState<ActiveScreen>('home');
  const [role, setRole] = useState<UserRole>('admin');

  const [documents, setDocuments] = useState<PolicyDocument[]>(() => createInitialDocuments());
  const [logs, setLogs] = useState<QueryLogEntry[]>(() =>
    createInitialLogs(createInitialDocuments())
  );
  const [hydrated, setHydrated] = useState(false);

  const [prefillQuestion, setPrefillQuestion] = useState<string | null>(null);
  const [draftGapTopic, setDraftGapTopic] = useState<string | null>(null);

  // Hydrate persisted workspace documents and analytics logs on mount
  useEffect(() => {
    let cancelled = false;
    void Promise.resolve().then(() => {
      if (cancelled) return;
      try {
        const savedDocs = window.localStorage.getItem(STORAGE_DOCS_KEY);
        const savedLogs = window.localStorage.getItem(STORAGE_LOGS_KEY);
        if (savedDocs) {
          const parsedDocs = JSON.parse(savedDocs) as PolicyDocument[];
          if (Array.isArray(parsedDocs) && parsedDocs.length > 0) {
            setDocuments(parsedDocs);
          }
        }
        if (savedLogs) {
          const parsedLogs = JSON.parse(savedLogs) as QueryLogEntry[];
          if (Array.isArray(parsedLogs)) {
            setLogs(parsedLogs);
          }
        }
      } catch {
        // ignore storage access issues
      } finally {
        setHydrated(true);
      }
    });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(STORAGE_DOCS_KEY, JSON.stringify(documents));
    } catch {
      // ignore quota issues
    }
  }, [documents, hydrated]);

  useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(STORAGE_LOGS_KEY, JSON.stringify(logs));
    } catch {
      // ignore quota issues
    }
  }, [logs, hydrated]);

  const allChunks = useMemo(
    () => documents.flatMap((doc) => doc.chunks),
    [documents]
  );

  // Live metrics fed directly into Home hero stats footer
  const liveHeroStats = useMemo(() => {
    const total = logs.length;
    const answered = logs.filter((l) => l.answered).length;
    const answerCoveragePct = total > 0 ? (answered / total) * 100 : 100;

    const rated = logs.filter((l) => l.helpful !== null);
    const helpfulYes = rated.filter((l) => l.helpful === 'yes').length;
    const helpfulPct = rated.length > 0 ? Math.round((helpfulYes / rated.length) * 100) : 95;

    const avgLatencyMs =
      total > 0
        ? Math.round(logs.reduce((acc, item) => acc + item.latencyMs, 0) / total)
        : 120;

    return {
      avgLatencyMs,
      answerCoveragePct,
      helpfulPct,
      indexedChunksCount: allChunks.length,
    };
  }, [logs, allChunks.length]);

  const handleLogQuery = (entry: QueryLogEntry) => {
    setLogs((prev) => [entry, ...prev]);
  };

  const handleRateQuery = (logId: string, rating: 'yes' | 'no') => {
    setLogs((prev) =>
      prev.map((item) => (item.id === logId ? { ...item, helpful: rating } : item))
    );
  };

  const handleAddDocument = (doc: PolicyDocument) => {
    setDocuments((prev) => [doc, ...prev]);
  };

  const handleRemoveDocument = (docId: string) => {
    setDocuments((prev) => prev.filter((doc) => doc.id !== docId));
  };

  const handleResolveGap = (logId: string) => {
    setLogs((prev) =>
      prev.map((item) => (item.id === logId ? { ...item, gapResolved: true } : item))
    );
  };

  const handleDraftDocForGap = (question: string) => {
    setRole('admin');
    setDraftGapTopic(question);
    setActiveScreen('documents');
  };

  const handleTestQuestion = (question: string) => {
    setPrefillQuestion(question);
    setActiveScreen('ask');
  };

  const handleResetDemo = () => {
    const freshDocs = createInitialDocuments();
    const freshLogs = createInitialLogs(freshDocs);
    setDocuments(freshDocs);
    setLogs(freshLogs);
    try {
      window.localStorage.removeItem(STORAGE_DOCS_KEY);
      window.localStorage.removeItem(STORAGE_LOGS_KEY);
    } catch {
      // ignore
    }
  };

  const isHome = activeScreen === 'home';

  return (
    <div
      className={`relative w-full bg-black text-white ${
        isHome ? 'h-[100dvh] overflow-hidden' : 'min-h-[100dvh]'
      }`}
    >
      {/* Exact full-bleed looping CloudFront background video */}
      <div className="fixed inset-0 z-0 bg-black overflow-hidden pointer-events-none">
        <video
          className="absolute inset-0 w-full h-full object-cover pointer-events-none"
          autoPlay
          muted
          loop
          playsInline
        >
          <source src={BG_VIDEO_URL} type="video/mp4" />
        </video>
        {/* Subtle scrim on workspace screens for guaranteed WCAG AA reading contrast; pure video feel on Home */}
        <div
          className={`absolute inset-0 transition-opacity duration-500 ${
            isHome
              ? 'bg-gradient-to-b from-black/20 via-black/15 to-black/45 opacity-100'
              : 'bg-black/72 opacity-100'
          }`}
        />
      </div>

      {/* Main page container matching exact clamp padding */}
      <div
        className={`relative z-10 w-full flex flex-col items-center px-[clamp(14px,3vw,32px)] py-[clamp(16px,2.4vh,28px)] ${
          isHome ? 'h-[100dvh] overflow-hidden' : 'min-h-[100dvh] gap-6'
        }`}
      >
        <Header
          activeScreen={activeScreen}
          onNavigate={setActiveScreen}
          role={role}
          onRoleChange={setRole}
        />

        <main
          className={`w-full flex-1 flex flex-col ${
            isHome ? 'min-h-0 items-center justify-between' : 'pt-2'
          }`}
        >
          <AnimatePresence mode="wait">
            {activeScreen === 'home' && (
              <motion.div
                key="home"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.2 }}
                className="w-full flex-1 flex flex-col min-h-0"
              >
                <HomeHero
                  onStartAsking={setActiveScreen}
                  avgLatencyMs={liveHeroStats.avgLatencyMs}
                  answerCoveragePct={liveHeroStats.answerCoveragePct}
                  helpfulPct={liveHeroStats.helpfulPct}
                  indexedChunksCount={liveHeroStats.indexedChunksCount}
                />
              </motion.div>
            )}

            {activeScreen === 'ask' && (
              <motion.div
                key="ask"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
                className="w-full"
              >
                <AskWorkspace
                  chunks={allChunks}
                  documentCount={documents.length}
                  role={role}
                  logs={logs}
                  prefillQuestion={prefillQuestion}
                  onClearPrefill={() => setPrefillQuestion(null)}
                  onLogQuery={handleLogQuery}
                  onRateQuery={handleRateQuery}
                  onNavigate={setActiveScreen}
                />
              </motion.div>
            )}

            {activeScreen === 'documents' && (
              <motion.div
                key="documents"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
                className="w-full"
              >
                <DocumentsWorkspace
                  documents={documents}
                  role={role}
                  draftGapTopic={draftGapTopic}
                  onClearDraftGap={() => setDraftGapTopic(null)}
                  onAddDocument={handleAddDocument}
                  onRemoveDocument={handleRemoveDocument}
                  onSwitchToAdmin={() => setRole('admin')}
                />
              </motion.div>
            )}

            {activeScreen === 'analytics' && (
              <motion.div
                key="analytics"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
                className="w-full"
              >
                <AnalyticsWorkspace
                  logs={logs}
                  role={role}
                  onDraftDocForGap={handleDraftDocForGap}
                  onResolveGap={handleResolveGap}
                  onTestQuestion={handleTestQuestion}
                  onResetDemo={handleResetDemo}
                />
              </motion.div>
            )}

            {activeScreen === 'aws' && (
              <motion.div
                key="aws"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
                className="w-full"
              >
                <AwsBlueprintWorkspace />
              </motion.div>
            )}
          </AnimatePresence>
        </main>
      </div>
    </div>
  );
}
