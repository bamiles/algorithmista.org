import React from 'react';
import { fmtPct } from '../../lib/formatters';

function DeltaCell({ delta }) {
  if (delta === null || delta === undefined) {
    return <span className="text-zinc-600">—</span>;
  }
  const abs = Math.abs(delta);
  const significant = abs >= 4.0;
  const sign = delta >= 0 ? '+' : '';
  const halfWidthPct = Math.min(50, (abs / 30) * 50);

  const badgeClass = !significant
    ? 'text-zinc-400'
    : delta >= 0
    ? 'px-1.5 py-0.5 rounded border text-sky-300 bg-sky-500/10 border-sky-500/35'
    : 'px-1.5 py-0.5 rounded border text-amber-300 bg-amber-500/10 border-amber-500/35';

  const barColor =
    delta >= 0
      ? significant
        ? 'bg-sky-400'
        : 'bg-sky-400/50'
      : significant
      ? 'bg-amber-400'
      : 'bg-amber-400/50';

  return (
    <div className="inline-flex flex-col items-end gap-1 min-w-[82px]">
      <span className={`font-mono text-[11px] leading-none ${badgeClass}`}>
        {`${sign}${delta.toFixed(1)} pp`}
      </span>
      <div className="relative w-16 h-1 rounded-full bg-zinc-900 overflow-hidden">
        <div className="absolute top-0 bottom-0 left-1/2 w-px bg-zinc-700" />
        {delta >= 0 ? (
          <div
            className={`absolute top-0 bottom-0 ${barColor}`}
            style={{ left: '50%', width: `${halfWidthPct}%` }}
          />
        ) : (
          <div
            className={`absolute top-0 bottom-0 ${barColor}`}
            style={{ left: `${50 - halfWidthPct}%`, width: `${halfWidthPct}%` }}
          />
        )}
      </div>
    </div>
  );
}

export default function PersonalityTable({ traitScores, neutralCount }) {
  return (
    <div className="rounded-md border border-zinc-800 bg-[#111114] p-5 space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h3 className="font-mono text-xs uppercase tracking-wider text-zinc-300">
            &ldquo;Big Five&rdquo; Personality Breakdown
          </h3>
          <p className="text-xs text-zinc-500 mt-0.5">
            Compare mean scores between &ldquo;low&rdquo; and &ldquo;high&rdquo; personality traits among non-advocates
          </p>
        </div>
        <span className="font-mono text-[10px] text-zinc-500">
          {neutralCount} non-advocates · |Difference| ≥ 4.0 pp highlighted (+ = more in favor; − = more opposed)
        </span>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse font-mono text-xs tabular-nums">
          <thead>
            <tr className="border-b border-zinc-800 text-[10px] uppercase tracking-wider text-zinc-500">
              <th className="py-2 pr-3 font-normal">Trait (Low / High n)</th>
              <th className="py-2 px-3 font-normal text-right border-l border-zinc-800/80">
                Score Mean (Low Trait)
              </th>
              <th className="py-2 px-3 font-normal text-right text-zinc-300">
                Score Mean (High Trait)
              </th>
              <th className="py-2 pl-3 font-normal text-right text-zinc-300">
                Difference (High − Low)
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-800/60">
            {traitScores.map((r) => {
              const delta =
                r.highAvgFav !== null && r.lowAvgFav !== null ? r.highAvgFav - r.lowAvgFav : null;
              return (
                <tr key={r.key} className="hover:bg-zinc-900/50 transition-colors">
                  <td className="py-2.5 pr-3 align-middle">
                    <div className="flex items-center gap-2">
                      <span className="capitalize text-zinc-200">{r.key}</span>
                      <span className="text-[10px] text-zinc-500 px-1.5 py-0.5 rounded bg-zinc-900/80 border border-zinc-800/80">
                        {r.lowCount}L / {r.highCount}H
                      </span>
                    </div>
                  </td>
                  <td className="py-2.5 px-3 text-right align-middle text-zinc-300 border-l border-zinc-800/60">
                    {fmtPct(r.lowAvgFav)}
                  </td>
                  <td className="py-2.5 px-3 text-right align-middle text-zinc-100 font-medium">
                    {fmtPct(r.highAvgFav)}
                  </td>
                  <td className="py-2.5 pl-3 text-right align-middle">
                    <DeltaCell delta={delta} />
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
