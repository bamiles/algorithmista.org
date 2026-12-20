import React from 'react';
import { fmtPct } from '../../lib/formatters';

export default function KpiStrip({
  latestTally,
  tagA,
  tagB,
  majorityThreshold,
  stats,
}) {
  const leadDiff = latestTally.in_favor - latestTally.opposed;
  const leaderTag = leadDiff > 0 ? tagA : leadDiff < 0 ? tagB : 'Tied';
  const leaderCount = Math.max(latestTally.in_favor, latestTally.opposed);
  const gapToMajority = Math.max(0, majorityThreshold - leaderCount);
  const neutralCount = stats.summary.neutralCount;

  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 font-mono tabular-nums">
      <div className="rounded-md border border-zinc-800 bg-[#111114] px-4 py-3.5 space-y-1">
        <div className="text-[10px] uppercase tracking-wider text-zinc-500">
          Race for Majority
        </div>
        <div className="flex items-baseline gap-2 min-w-0">
          <span
            className={`text-base font-medium truncate ${
              leadDiff > 0 ? 'text-sky-400' : leadDiff < 0 ? 'text-amber-400' : 'text-zinc-200'
            }`}
          >
            {leaderTag}
          </span>
          {leadDiff !== 0 && (
            <span className="text-xs text-zinc-400 shrink-0">+{Math.abs(leadDiff)}</span>
          )}
        </div>
        <div className="text-[11px] text-zinc-500">
          {gapToMajority === 0
            ? `Majority reached (${leaderCount}/${majorityThreshold})`
            : `${gapToMajority} away from ${majorityThreshold} (${latestTally.in_favor} Favor · ${latestTally.opposed} Opp)`}
        </div>
      </div>

      <div className="rounded-md border border-zinc-800 bg-[#111114] px-4 py-3.5 space-y-1">
        <div className="text-[10px] uppercase tracking-wider text-zinc-500">
          Mean Favorability Score
        </div>
        <div className="flex items-baseline gap-2">
          <span
            className={`text-base font-medium ${
              (stats.summary.neutralAvgFavorability ?? 50) > 50
                ? 'text-sky-400'
                : (stats.summary.neutralAvgFavorability ?? 50) < 50
                ? 'text-amber-400'
                : 'text-zinc-200'
            }`}
          >
            {fmtPct(stats.summary.neutralAvgFavorability)}
          </span>
        </div>
        <div className="text-[11px] text-zinc-500 truncate">
          Across {neutralCount} non-advocates
        </div>
      </div>

      <div className="rounded-md border border-zinc-800 bg-[#111114] px-4 py-3.5 space-y-1">
        <div className="text-[10px] uppercase tracking-wider text-zinc-500">
          % Matched with Preference
        </div>
        <div className="text-base font-medium text-zinc-100">
          {stats.matchTypeBreakdown.preferenceMatchPct === null
            ? '—'
            : fmtPct(stats.matchTypeBreakdown.preferenceMatchPct)}
        </div>
        <div className="text-[11px] text-zinc-500">
          {stats.matchTypeBreakdown.total > 0
            ? `${stats.matchTypeBreakdown.mutual + stats.matchTypeBreakdown.unilateral} of ${stats.matchTypeBreakdown.total} pairs`
            : 'Awaiting start'}
        </div>
      </div>

      <div className="rounded-md border border-zinc-800 bg-[#111114] px-4 py-3.5 space-y-1">
        <div
          className="text-[10px] uppercase tracking-wider text-zinc-500"
          title="Counted whenever a neutral agent's favorability crosses the 50% midpoint"
        >
          Opinion Flips (Crossed 50%)
        </div>
        <div className="text-base font-medium text-zinc-100">{stats.summary.totalFlips}</div>
        <div className="text-[11px] text-zinc-500">
          Avg: {stats.summary.avgFlipsPerNeutral.toFixed(1)} per non-advocate
        </div>
      </div>
    </div>
  );
}
