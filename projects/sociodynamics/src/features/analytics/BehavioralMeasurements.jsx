import React from 'react';
import { fmtPctDelta, fmtTraitPct } from '../../lib/formatters';

function CohortBarRow({ label, count, value, accentClass, baseline, emptyHint }) {
  const pct = value !== null && value !== undefined ? value * 100 : null;
  const baselinePct = baseline !== null && baseline !== undefined ? baseline * 100 : null;

  return (
    <div className="rounded border border-zinc-800/90 bg-[#09090b] p-3 space-y-2">
      <div className="flex items-center justify-between gap-2 text-[11px]">
        <span className="text-zinc-300 truncate">{label}</span>
        <span className={`shrink-0 ${count === 0 ? 'text-zinc-600' : 'text-zinc-500'}`}>
          n = {count}
        </span>
      </div>
      {count === 0 ? (
        <div className="text-[11px] text-zinc-600 py-1">
          {emptyHint || 'No neutral agents in cohort yet'}
        </div>
      ) : (
        <>
          <div className="flex items-baseline justify-between gap-2">
            <span className="text-sm text-zinc-100 font-medium">{fmtTraitPct(value)}</span>
            {baselinePct !== null && (
              <span className="text-[10px] text-zinc-500">Avg: {baselinePct.toFixed(1)}%</span>
            )}
          </div>
          <div className="relative w-full h-2 rounded-sm bg-zinc-900 overflow-hidden">
            <div
              className={`h-full transition-all duration-300 ${accentClass}`}
              style={{ width: `${pct || 0}%` }}
            />
            {baselinePct !== null && (
              <div
                className="pointer-events-none absolute top-0 bottom-0 w-0.5 bg-white/90"
                style={{ left: `${baselinePct}%` }}
                title={`Neutral population baseline: ${baselinePct.toFixed(1)}% High`}
              />
            )}
          </div>
        </>
      )}
    </div>
  );
}

export default function BehavioralMeasurements({ stats }) {
  const activeSimilarity = stats.quartileComparisons.opennessBySimilarity;
  const activeOpenness = stats.quartileComparisons.opennessByDiversity;
  const activeFlips = stats.quartileComparisons.agreeablenessByFlips;

  const similarityDelta = fmtPctDelta(activeSimilarity.highOpenness, activeSimilarity.lowOpenness);
  const opennessDelta = fmtPctDelta(activeOpenness.highOpenness, activeOpenness.lowOpenness);
  const flipsDelta = fmtPctDelta(activeFlips.highAgree, activeFlips.lowAgree);

  return (
    <div className="space-y-3">
      <div>
        <h3 className="font-mono text-xs uppercase tracking-wider text-zinc-300">
          Behavioral Measurements
        </h3>
        <p className="text-xs text-zinc-500 mt-0.5">
          See how particular traits impact an agent&apos;s behavior
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 font-mono tabular-nums">
        {/* Card 1: Partner Similarity vs Openness */}
        <div className="rounded-md border border-zinc-800 bg-[#111114] p-5 flex flex-col justify-between space-y-4">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h4 className="text-xs uppercase tracking-wider text-zinc-300">
                Partner Similarity &amp; Openness
              </h4>
              <p className="text-xs font-sans text-zinc-500 mt-0.5">
                Measures how openness impacts the similarity of preferred partners
              </p>
            </div>
            {similarityDelta && (
              <span className="shrink-0 px-1.5 py-0.5 rounded border border-emerald-500/40 bg-emerald-500/15 text-[10px] text-emerald-300">
                {similarityDelta}
              </span>
            )}
          </div>

          <div className="space-y-2.5">
            <CohortBarRow
              label={activeSimilarity.highLabel}
              count={activeSimilarity.highCount}
              value={activeSimilarity.highOpenness}
              accentClass="bg-emerald-400"
              baseline={stats.summary.popHighOpenness}
              emptyHint="Awaiting start"
            />
            <CohortBarRow
              label={activeSimilarity.lowLabel}
              count={activeSimilarity.lowCount}
              value={activeSimilarity.lowOpenness}
              accentClass="bg-rose-400/80"
              baseline={stats.summary.popHighOpenness}
              emptyHint="Awaiting start"
            />
          </div>

          <div className="pt-2 border-t border-zinc-800/60 text-[10px] text-zinc-500 flex items-center justify-between gap-2">
            <span>Avg no. shared traits:</span>
            <span className="text-zinc-300">
              {stats.directTraitBehaviors.highOpenAvgSharedTraits === null
                ? '—'
                : `High: ${stats.directTraitBehaviors.highOpenAvgSharedTraits.toFixed(2)} · Low: ${stats.directTraitBehaviors.lowOpenAvgSharedTraits?.toFixed(2) ?? '—'}`}
            </span>
          </div>
        </div>

        {/* Card 2: Social Partner Diversity vs Openness */}
        <div className="rounded-md border border-zinc-800 bg-[#111114] p-5 flex flex-col justify-between space-y-4">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h4 className="text-xs uppercase tracking-wider text-zinc-300">
                Partner Breadth &amp; Openness
              </h4>
              <p className="text-xs font-sans text-zinc-500 mt-0.5">
                Measures how openness impacts number of partners (excluding initial phase)
              </p>
            </div>
            {opennessDelta && (
              <span className="shrink-0 px-1.5 py-0.5 rounded border border-emerald-500/40 bg-emerald-500/15 text-[10px] text-emerald-300">
                {opennessDelta}
              </span>
            )}
          </div>

          <div className="space-y-2.5">
            <CohortBarRow
              label={activeOpenness.highLabel}
              count={activeOpenness.highCount}
              value={activeOpenness.highOpenness}
              accentClass="bg-emerald-400"
              baseline={stats.summary.popHighOpenness}
              emptyHint="Awaiting start"
            />
            <CohortBarRow
              label={activeOpenness.lowLabel}
              count={activeOpenness.lowCount}
              value={activeOpenness.lowOpenness}
              accentClass="bg-rose-400/80"
              baseline={stats.summary.popHighOpenness}
              emptyHint="Awaiting start"
            />
          </div>

          <div className="pt-2 border-t border-zinc-800/60 text-[10px] text-zinc-500 flex items-center justify-between gap-2">
            <span>Average no. partners:</span>
            <span className="text-zinc-300">
              {stats.directTraitBehaviors.highOpenAvgPartners === null
                ? '—'
                : `High: ${stats.directTraitBehaviors.highOpenAvgPartners.toFixed(1)} · Low: ${stats.directTraitBehaviors.lowOpenAvgPartners?.toFixed(1) ?? '—'}`}
            </span>
          </div>
        </div>

        {/* Card 3: Opinion Flips vs Agreeableness */}
        <div className="rounded-md border border-zinc-800 bg-[#111114] p-5 flex flex-col justify-between space-y-4">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h4 className="text-xs uppercase tracking-wider text-zinc-300">
                Flip-Flopping &amp; Agreeableness
              </h4>
              <p className="text-xs font-sans text-zinc-500 mt-0.5">
                Measures how agreeableness impacts number of times an agent flips their opinion
              </p>
            </div>
            {flipsDelta && (
              <span className="shrink-0 px-1.5 py-0.5 rounded border border-emerald-500/40 bg-emerald-500/15 text-[10px] text-emerald-300">
                {flipsDelta}
              </span>
            )}
          </div>

          <div className="space-y-2.5">
            <CohortBarRow
              label={activeFlips.highLabel}
              count={activeFlips.highCount}
              value={activeFlips.highAgree}
              accentClass="bg-emerald-400"
              baseline={stats.summary.popHighAgree}
              emptyHint="No opinion flips yet"
            />
            <CohortBarRow
              label={activeFlips.lowLabel}
              count={activeFlips.lowCount}
              value={activeFlips.lowAgree}
              accentClass="bg-rose-400/80"
              baseline={stats.summary.popHighAgree}
              emptyHint="Awaiting start"
            />
          </div>

          <div className="pt-2 border-t border-zinc-800/60 text-[10px] text-zinc-500 flex items-center justify-between gap-2">
            <span>Avg no. flips:</span>
            <span className="text-zinc-300">
              {stats.directTraitBehaviors.highAgreeAvgFlips === null
                ? '—'
                : `High: ${stats.directTraitBehaviors.highAgreeAvgFlips.toFixed(1)} · Low: ${stats.directTraitBehaviors.lowAgreeAvgFlips?.toFixed(1) ?? '—'}`}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
