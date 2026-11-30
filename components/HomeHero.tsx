'use client';

import React, { useEffect, useRef, useState } from 'react';
import type { ActiveScreen } from '@/lib/types';

interface HomeHeroProps {
  onStartAsking: (screen: ActiveScreen) => void;
  avgLatencyMs: number;
  answerCoveragePct: number;
  helpfulPct: number;
  indexedChunksCount: number;
}

interface StatItem {
  glyph: string;
  target: number;
  suffix: string;
  decimals: number;
  label: string;
  delay: string;
}

function easeOutCubic(t: number): number {
  return 1 - Math.pow(1 - t, 3);
}

export default function HomeHero({
  onStartAsking,
  avgLatencyMs,
  answerCoveragePct,
  helpfulPct,
  indexedChunksCount,
}: HomeHeroProps) {
  const stats: StatItem[] = [
    {
      glyph: '<',
      target: avgLatencyMs > 0 ? avgLatencyMs : 120,
      suffix: 'ms',
      decimals: 0,
      label: 'Avg Retrieval Time',
      delay: '0.5s',
    },
    {
      glyph: '%',
      target: answerCoveragePct,
      suffix: '%',
      decimals: 1,
      label: 'Share Answered',
      delay: '0.58s',
    },
    {
      glyph: '*',
      target: helpfulPct,
      suffix: '%',
      decimals: 0,
      label: 'Helpful Rating',
      delay: '0.66s',
    },
    {
      glyph: '#',
      target: indexedChunksCount,
      suffix: '',
      decimals: 0,
      label: 'Indexed Chunks',
      delay: '0.74s',
    },
  ];

  const statsRef = useRef<HTMLDivElement>(null);
  const [displayValues, setDisplayValues] = useState<number[]>(stats.map(() => 0));
  const animatedOnceRef = useRef(false);

  useEffect(() => {
    const el = statsRef.current;
    if (!el) return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const targets = [
      avgLatencyMs > 0 ? avgLatencyMs : 120,
      answerCoveragePct,
      helpfulPct,
      indexedChunksCount,
    ];

    if (prefersReduced) {
      animatedOnceRef.current = true;
      const rafId = requestAnimationFrame(() => {
        setDisplayValues(targets);
      });
      return () => cancelAnimationFrame(rafId);
    }

    const startAnimation = () => {
      if (animatedOnceRef.current) {
        setDisplayValues(targets);
        return;
      }
      animatedOnceRef.current = true;
      const startEpoch = performance.now();

      const tick = (now: number) => {
        let anyRunning = false;
        const next = targets.map((target, i) => {
          const offset = 480 + i * 90;
          const duration = 1500 + i * 80;
          const elapsed = now - startEpoch - offset;
          if (elapsed <= 0) {
            anyRunning = true;
            return 0;
          }
          const progress = Math.min(1, elapsed / duration);
          if (progress < 1) anyRunning = true;
          return target * easeOutCubic(progress);
        });
        setDisplayValues(next);
        if (anyRunning) {
          requestAnimationFrame(tick);
        }
      };

      requestAnimationFrame(tick);
    };

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          startAnimation();
          observer.disconnect();
        }
      },
      { threshold: 0.25 }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [avgLatencyMs, answerCoveragePct, helpfulPct, indexedChunksCount]);

  return (
    <div className="relative z-10 flex-1 flex flex-col items-center justify-between w-full min-h-0">
      {/* Center Hero */}
      <section className="lh-hero-tight flex-1 flex flex-col items-center justify-center text-center max-w-[900px] w-full px-2">
        {/* Trust Row */}
        <div
          style={{ '--d': '0.05s' } as React.CSSProperties}
          className="lh-anim lh-trust-row inline-flex items-center mb-[clamp(16px,2.5vh,26px)] select-none"
        >
          <div className="lh-trust-avatar lh-trust-a1 relative z-[1]" aria-hidden="true">
            <div className="lh-trust-avatar-inner">
              <i className="fa-brands fa-microsoft" />
            </div>
          </div>
          <div className="lh-trust-avatar lh-trust-a2 relative z-[2]" aria-hidden="true">
            <div className="lh-trust-avatar-inner">
              <i className="fa-brands fa-amazon" />
            </div>
          </div>
          <div className="lh-trust-avatar lh-trust-a3 relative z-[4]" aria-hidden="true">
            <div className="lh-trust-avatar-inner">
              <i className="fa-brands fa-google" />
            </div>
          </div>
          <div className="lh-trust-pill relative z-[3]">
            Trusted by 2000+ Enterprises
          </div>
        </div>

        {/* Exact two-line solid white dot-matrix headline */}
        <h1 className="lh-headline mb-[clamp(14px,2.2vh,22px)]">
          <span
            className="lh-headline-line"
            style={{ animationDelay: '0.12s' }}
          >
            Lighthouse
          </span>
          <span
            className="lh-headline-line"
            style={{ animationDelay: '0.3s' }}
          >
            Grounded In Proof
          </span>
        </h1>

        {/* Subhead */}
        <p
          style={{ '--d': '0.28s' } as React.CSSProperties}
          className="lh-anim lh-subhead mb-[clamp(22px,3.2vh,34px)]"
        >
          An enterprise RAG helpdesk where employees query HR, IT, and travel
          policies for cited answers—and admins close every knowledge gap.
        </p>

        {/* Glowing white CTA pill */}
        <div
          style={{ '--d': '0.4s' } as React.CSSProperties}
          className="lh-anim-pulse flex items-center justify-center"
        >
          <button
            type="button"
            onClick={() => onStartAsking('ask')}
            className="lh-cta cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/80"
          >
            Get Started
          </button>
        </div>
      </section>

      {/* Stats Footer (exact 4 metrics, 2x2 on <=720px) */}
      <footer
        ref={statsRef}
        className="w-full max-w-[920px] shrink-0 grid grid-cols-2 min-[721px]:grid-cols-4 gap-y-4 gap-x-6 pt-3 pb-1 text-center"
      >
        {stats.map((stat, i) => {
          const val = displayValues[i] ?? 0;
          const formatted =
            stat.decimals > 0
              ? val.toFixed(stat.decimals)
              : Math.round(val).toString();
          return (
            <div
              key={stat.label}
              style={{ '--d': stat.delay } as React.CSSProperties}
              className="lh-anim flex flex-col items-center justify-center gap-0.5"
            >
              <span
                aria-hidden="true"
                className="font-display text-white text-[clamp(22px,3vw,33px)] leading-none mb-1"
              >
                {stat.glyph}
              </span>
              <span className="text-white font-medium text-[clamp(18px,2.2vw,26px)] tracking-[-0.025em] tabular-nums leading-tight">
                {formatted}
                {stat.suffix}
              </span>
              <span className="text-[#8e8e8e] text-[clamp(11px,1.2vw,12.5px)] font-normal">
                {stat.label}
              </span>
            </div>
          );
        })}
      </footer>
    </div>
  );
}
