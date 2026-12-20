import React from 'react';
import { fmtPct } from '../../lib/formatters';

export default function HomophilyTable({ traitPairings, nonRandomNeutralChoices }) {
  return (
    <div className="rounded-md border border-zinc-800 bg-[#111114] p-5 space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h3 className="font-mono text-xs uppercase tracking-wider text-zinc-300">
            Who They Chose
          </h3>
          <p className="text-xs text-zinc-500 mt-0.5">
            Measures whether agents prefer agents with shared traits
          </p>
        </div>
        <span className="font-mono text-[10px] text-zinc-500">
          Baseline: Percentage of same-trait partners if partners were chosen at random
        </span>
      </div>

      {nonRandomNeutralChoices === 0 ? (
        <div className="rounded border border-zinc-800/80 bg-[#09090b] px-4 py-6 text-center font-mono text-xs text-zinc-500">
          Populates once the simulation advances past the initial phase.
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse font-mono text-xs tabular-nums">
            <thead>
              <tr className="border-b border-zinc-800 text-[10px] uppercase tracking-wider text-zinc-500">
                <th className="py-2 pr-3 font-normal">Trait</th>
                <th className="py-2 px-3 font-normal">Same-Trait vs. Different-Trait Partner</th>
                <th className="py-2 pl-3 font-normal text-right">Same-Trait Bias (vs Base)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-800/60">
              {traitPairings.map((r) => {
                const bias = r.sameTraitBias;
                return (
                  <tr key={r.key} className="hover:bg-zinc-900/40 transition-colors">
                    <td className="py-2.5 pr-3 align-middle whitespace-nowrap">
                      <div className="capitalize text-zinc-200">{r.key}</div>
                      <div className="text-[10px] text-zinc-500">
                        Base: {r.expectedSamePct.toFixed(1)}% same
                      </div>
                    </td>
                    <td className="py-2.5 px-3 align-middle w-full min-w-[240px]">
                      {r.totalChoices === 0 ? (
                        <span className="text-zinc-600">—</span>
                      ) : (
                        <div className="space-y-1">
                          <div className="flex items-center justify-between text-[11px]">
                            <span className="text-emerald-300">Same {fmtPct(r.samePct)}</span>
                            <span className="text-rose-300">Different {fmtPct(r.diffPct)}</span>
                          </div>
                          <div className="relative w-full h-2.5 rounded-sm bg-zinc-900 overflow-hidden flex">
                            <div className="h-full bg-emerald-400" style={{ width: `${r.samePct}%` }} />
                            <div className="h-full bg-rose-400/80" style={{ width: `${r.diffPct}%` }} />
                            <div
                              className="pointer-events-none absolute top-0 bottom-0 w-0.5 bg-white"
                              style={{ left: `${r.expectedSamePct}%` }}
                              title={`Random baseline: ${r.expectedSamePct.toFixed(1)}% Same / ${(100 - r.expectedSamePct).toFixed(1)}% Different`}
                            />
                          </div>
                        </div>
                      )}
                    </td>
                    <td className="py-2.5 pl-3 text-right align-middle whitespace-nowrap">
                      {bias === null ? (
                        <span className="text-zinc-600">—</span>
                      ) : Math.abs(bias) < 2 ? (
                        <span className="text-zinc-500 text-[11px]">Balanced (±2 pp)</span>
                      ) : (
                        <span
                          className={`inline-block px-1.5 py-0.5 rounded border text-[11px] ${
                            bias > 0
                              ? 'text-emerald-300 bg-emerald-500/15 border-emerald-500/40'
                              : 'text-rose-300 bg-rose-500/15 border-rose-500/40'
                          }`}
                        >
                          {bias > 0 ? `+${bias.toFixed(1)} pp same` : `${bias.toFixed(1)} pp diff`}
                        </span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
