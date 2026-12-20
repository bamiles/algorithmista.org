import React from 'react';
import { fmtPct } from '../../lib/formatters';

export default function MatchBreakdownCard({ breakdown }) {
  return (
    <div className="lg:col-span-5 rounded-md border border-zinc-800 bg-[#111114] p-5 flex flex-col justify-between space-y-4">
      <div>
        <h3 className="font-mono text-xs uppercase tracking-wider text-zinc-300">How They Matched</h3>
        <p className="text-xs text-zinc-500 mt-0.5">
          A match can be formed via a mutual preference, a one-way preference, or a random assignment.
        </p>
      </div>

      {breakdown.total === 0 ? (
        <div className="rounded border border-zinc-800/80 bg-[#09090b] px-4 py-8 text-center font-mono text-xs text-zinc-500">
          No matches yet. Advance past the initial phase to begin viewing stats.
        </div>
      ) : (
        <div className="space-y-4 font-mono tabular-nums">
          <div className="w-full h-3 rounded-sm bg-zinc-900 overflow-hidden flex">
            <div
              className="h-full bg-teal-400/90 transition-all duration-300"
              style={{ width: `${breakdown.mutualPct}%` }}
              title={`Mutual top-5 preference: ${fmtPct(breakdown.mutualPct)}`}
            />
            <div
              className="h-full bg-violet-400/85 transition-all duration-300"
              style={{ width: `${breakdown.unilateralPct}%` }}
              title={`One-sided top-5 preference: ${fmtPct(breakdown.unilateralPct)}`}
            />
            <div
              className="h-full bg-zinc-600 transition-all duration-300"
              style={{ width: `${breakdown.randomPct}%` }}
              title={`Random fallback: ${fmtPct(breakdown.randomPct)}`}
            />
          </div>

          <div className="space-y-2 text-xs">
            <div className="flex items-center justify-between rounded border border-zinc-800/80 bg-[#09090b] px-3 py-2">
              <div>
                <span className="inline-flex items-center gap-2 text-zinc-200">
                  <span className="w-2 h-2 rounded-full bg-teal-400" />
                  Mutual Preference
                </span>
                <div className="text-[10px] font-sans text-zinc-500 pl-4">
                  Both ranked each other in their top 5
                </div>
              </div>
              <span className="text-zinc-200">
                {breakdown.mutual}{' '}
                <span className="text-zinc-500">({fmtPct(breakdown.mutualPct)})</span>
              </span>
            </div>

            <div className="flex items-center justify-between rounded border border-zinc-800/80 bg-[#09090b] px-3 py-2">
              <div>
                <span className="inline-flex items-center gap-2 text-zinc-200">
                  <span className="w-2 h-2 rounded-full bg-violet-400" />
                  One-Way Preference
                </span>
                <div className="text-[10px] font-sans text-zinc-500 pl-4">
                  One ranked another in their top 5
                </div>
              </div>
              <span className="text-zinc-200">
                {breakdown.unilateral}{' '}
                <span className="text-zinc-500">({fmtPct(breakdown.unilateralPct)})</span>
              </span>
            </div>

            <div className="flex items-center justify-between rounded border border-zinc-800/80 bg-[#09090b] px-3 py-2">
              <div>
                <span className="inline-flex items-center gap-2 text-zinc-200">
                  <span className="w-2 h-2 rounded-full bg-zinc-500" />
                  Random Assignment
                </span>
                <div className="text-[10px] font-sans text-zinc-500 pl-4">
                  Neither could get their preferences
                </div>
              </div>
              <span className="text-zinc-200">
                {breakdown.random}{' '}
                <span className="text-zinc-500">({fmtPct(breakdown.randomPct)})</span>
              </span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
