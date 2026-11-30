'use client';

import React, { useState } from 'react';
import {
  ArrowRight,
  Check,
  Cloud,
  Code2,
  Copy,
  Database,
  Layers,
  Lock,
  Terminal,
} from 'lucide-react';
import {
  AWS_ARCHITECTURE_NODES,
  DEPLOYMENT_STEPS,
  PRODUCTION_CODE_SNIPPETS,
  SIX_WEEK_PLAN,
  TECH_STACK_ROWS,
  type AwsNodeSpec,
} from '@/lib/sample-data';

type CodeTab = 'cdk' | 'ingest' | 'query' | 'cicd';

export default function AwsBlueprintWorkspace() {
  const [selectedNode, setSelectedNode] = useState<AwsNodeSpec>(AWS_ARCHITECTURE_NODES[0]);
  const [activeCodeTab, setActiveCodeTab] = useState<CodeTab>('cdk');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const ingestionNodes = AWS_ARCHITECTURE_NODES.filter((n) => n.flow === 'ingestion');
  const queryNodes = AWS_ARCHITECTURE_NODES.filter((n) => n.flow !== 'ingestion');

  const handleCopy = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 1800);
    } catch {
      // ignore clipboard restrictions
    }
  };

  const activeSnippet = PRODUCTION_CODE_SNIPPETS[activeCodeTab];

  return (
    <div className="w-full max-w-[1060px] mx-auto flex flex-col gap-6 pb-12">
      {/* Header */}
      <div className="pt-2">
        <h1 className="font-display text-white text-[clamp(26px,3.6vw,44px)] leading-[1.08] tracking-[-0.04em]">
          How It Runs On AWS
        </h1>
        <p className="text-sm text-[#b8b8bc] mt-2 max-w-[68ch]">
          Complete production blueprint for Lighthouse: serverless S3-to-pgvector ingestion,
          Cognito-protected RAG retrieval via Amazon Bedrock, DynamoDB + Athena analytics, and AWS
          CDK TypeScript infrastructure.
        </p>
      </div>

      {/* Interactive Architecture Pipeline + Detail Inspector */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <div className="lg:col-span-8 lh-surface rounded-2xl p-5 flex flex-col gap-5">
          {/* Ingestion Flow */}
          <div>
            <div className="flex items-center gap-2 text-xs font-medium text-[#a1a1aa] mb-3">
              <Database className="w-3.5 h-3.5 text-white" />
              <span>01. Document Ingestion Pipeline (Admin Upload → Vector Index)</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
              {ingestionNodes.map((node, idx) => {
                const isSelected = selectedNode.id === node.id;
                return (
                  <button
                    key={node.id}
                    type="button"
                    onClick={() => setSelectedNode(node)}
                    className={`relative text-left p-3.5 rounded-xl border transition-all cursor-pointer flex flex-col justify-between gap-2 ${
                      isSelected
                        ? 'bg-white text-black border-white'
                        : 'bg-white/[0.04] text-white border-white/10 hover:border-white/30'
                    }`}
                  >
                    <div className="flex items-center justify-between text-[11px] tabular-nums opacity-65">
                      <span>Step {node.step}</span>
                      {idx < ingestionNodes.length - 1 && (
                        <ArrowRight className="w-3 h-3 hidden lg:block" />
                      )}
                    </div>
                    <div>
                      <p className="text-xs font-semibold leading-snug">{node.service}</p>
                      <p
                        className={`text-[11px] mt-1 leading-snug ${
                          isSelected ? 'text-black/70' : 'text-[#9c9ca3]'
                        }`}
                      >
                        {node.role}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="border-t border-white/10" />

          {/* Query & Analytics Flow */}
          <div>
            <div className="flex items-center gap-2 text-xs font-medium text-[#a1a1aa] mb-3">
              <Cloud className="w-3.5 h-3.5 text-white" />
              <span>02. Employee Query, Grounded LLM & Analytics Pipeline</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
              {queryNodes.map((node, idx) => {
                const isSelected = selectedNode.id === node.id;
                return (
                  <button
                    key={node.id}
                    type="button"
                    onClick={() => setSelectedNode(node)}
                    className={`relative text-left p-3.5 rounded-xl border transition-all cursor-pointer flex flex-col justify-between gap-2 ${
                      isSelected
                        ? 'bg-white text-black border-white'
                        : 'bg-white/[0.04] text-white border-white/10 hover:border-white/30'
                    }`}
                  >
                    <div className="flex items-center justify-between text-[11px] tabular-nums opacity-65">
                      <span>Step {node.step}</span>
                      {idx < queryNodes.length - 1 && (
                        <ArrowRight className="w-3 h-3 hidden lg:block" />
                      )}
                    </div>
                    <div>
                      <p className="text-xs font-semibold leading-snug">{node.service}</p>
                      <p
                        className={`text-[11px] mt-1 leading-snug ${
                          isSelected ? 'text-black/70' : 'text-[#9c9ca3]'
                        }`}
                      >
                        {node.role}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Selected Node Inspector */}
        <aside className="lg:col-span-4 lh-surface rounded-2xl p-5 flex flex-col gap-4">
          <div className="border-b border-white/10 pb-3">
            <span className="text-xs text-[#8e8e8e] tabular-nums">
              {selectedNode.flow === 'ingestion' ? 'Ingestion Layer' : 'Query & Analytics Layer'} ·
              Step {selectedNode.step}
            </span>
            <h2 className="text-base font-semibold text-white mt-1">{selectedNode.service}</h2>
            <p className="text-xs text-[#a1a1aa] mt-0.5">{selectedNode.role}</p>
          </div>

          <p className="text-sm text-[#dcdce0] leading-relaxed">{selectedNode.detail}</p>

          <div className="rounded-xl bg-black/50 border border-white/10 p-3.5 flex items-start gap-2.5">
            <Lock className="w-4 h-4 text-white/75 shrink-0 mt-0.5" />
            <div>
              <p className="text-xs font-medium text-white">Security & Governance</p>
              <p className="text-xs text-[#a1a1aa] mt-1 leading-relaxed">
                {selectedNode.securityNote}
              </p>
            </div>
          </div>
        </aside>
      </div>

      {/* Production Code Blueprints (CDK, Ingest Lambda, Query Lambda, CI/CD) */}
      <section className="lh-surface rounded-2xl overflow-hidden">
        <div className="px-5 py-4 border-b border-white/10 flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <Code2 className="w-4 h-4 text-white" />
            <div>
              <h2 className="text-sm font-semibold text-white">
                Production CDK, Lambda & CI/CD Blueprints
              </h2>
              <p className="text-xs text-[#8e8e8e] mt-0.5">{activeSnippet.subtitle}</p>
            </div>
          </div>

          <div className="flex items-center gap-1 p-1 rounded-full bg-black/55 border border-white/10 overflow-x-auto">
            {(
              [
                ['cdk', 'AWS CDK Stack'],
                ['ingest', 'Ingest Lambda'],
                ['query', 'Query Lambda'],
                ['cicd', 'GitHub Actions'],
              ] as [CodeTab, string][]
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setActiveCodeTab(key)}
                className={`px-3 py-1.5 rounded-full text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                  activeCodeTab === key
                    ? 'bg-white text-black'
                    : 'text-[#9c9ca3] hover:text-white'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className="bg-black/65 px-5 py-3 border-b border-white/8 flex items-center justify-between gap-3">
          <span className="font-mono-code text-xs text-[#c4c4cc]">{activeSnippet.filename}</span>
          <button
            type="button"
            onClick={() => void handleCopy(activeCodeTab, activeSnippet.code)}
            className="h-8 px-3 rounded-full bg-white/[0.08] hover:bg-white/[0.16] text-xs text-white inline-flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            {copiedId === activeCodeTab ? (
              <>
                <Check className="w-3.5 h-3.5 text-emerald-300" />
                <span>Copied</span>
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5" />
                <span>Copy Code</span>
              </>
            )}
          </button>
        </div>

        <pre className="p-5 overflow-x-auto text-xs leading-relaxed text-[#e4e4e7] font-mono-code max-h-[420px]">
          <code>{activeSnippet.code}</code>
        </pre>
      </section>

      {/* Tech Stack Matrix + 6-Week Delivery Plan */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <section className="lg:col-span-6 lh-surface rounded-2xl p-5 flex flex-col gap-3">
          <div className="flex items-center gap-2 border-b border-white/10 pb-3">
            <Layers className="w-4 h-4 text-white" />
            <h2 className="text-sm font-semibold text-white">10-Layer AWS Tech Stack</h2>
          </div>

          <div className="divide-y divide-white/8">
            {TECH_STACK_ROWS.map((row) => (
              <div
                key={row.layer}
                className="py-2.5 flex flex-col sm:flex-row sm:items-baseline justify-between gap-1 sm:gap-4 text-xs"
              >
                <span className="font-medium text-white shrink-0">{row.layer}</span>
                <span className="text-[#b0b0b6] sm:text-right">{row.choice}</span>
              </div>
            ))}
          </div>
        </section>

        <section className="lg:col-span-6 lh-surface rounded-2xl p-5 flex flex-col gap-3">
          <div className="border-b border-white/10 pb-3">
            <h2 className="text-sm font-semibold text-white">6-Week Delivery Roadmap</h2>
            <p className="text-xs text-[#8e8e8e] mt-0.5">
              Incremental production rollout with a 40-question evaluation gate
            </p>
          </div>

          <div className="divide-y divide-white/8">
            {SIX_WEEK_PLAN.map((item) => (
              <div key={item.week} className="py-2.5 first:pt-0 last:pb-0">
                <div className="flex items-center gap-2 text-xs">
                  <span className="font-mono-code text-white/60 tabular-nums">{item.week}</span>
                  <span aria-hidden="true" className="text-white/30">
                    ·
                  </span>
                  <span className="font-medium text-white">{item.title}</span>
                </div>
                <p className="text-xs text-[#a1a1aa] mt-1 leading-relaxed">{item.detail}</p>
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* 4-Step Deployment Runbook */}
      <section className="lh-surface rounded-2xl p-5 flex flex-col gap-4">
        <div className="flex items-center gap-2 border-b border-white/10 pb-3">
          <Terminal className="w-4 h-4 text-white" />
          <h2 className="text-sm font-semibold text-white">Deployment Runbook</h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {DEPLOYMENT_STEPS.map((item) => (
            <div
              key={item.step}
              className="rounded-xl bg-black/45 border border-white/10 p-4 flex flex-col justify-between gap-3"
            >
              <div>
                <div className="text-xs text-white/60 font-mono-code tabular-nums">
                  Step {item.step}
                </div>
                <h3 className="text-sm font-medium text-white mt-0.5">{item.title}</h3>
                <p className="text-xs text-[#9c9ca3] mt-1 leading-relaxed">{item.summary}</p>
              </div>

              <div className="rounded-lg bg-black/70 border border-white/8 px-3 py-2 flex items-center justify-between gap-2">
                <code className="font-mono-code text-[11px] text-[#d4d4d8] truncate">
                  {item.command}
                </code>
                <button
                  type="button"
                  onClick={() => void handleCopy(`dep-${item.step}`, item.command)}
                  aria-label={`Copy command for ${item.title}`}
                  className="text-[#8e8e8e] hover:text-white shrink-0 cursor-pointer"
                >
                  {copiedId === `dep-${item.step}` ? (
                    <Check className="w-3.5 h-3.5 text-emerald-300" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" />
                  )}
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
