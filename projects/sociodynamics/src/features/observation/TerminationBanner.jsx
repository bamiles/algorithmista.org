import React from 'react';
import { Download } from 'lucide-react';

export default function TerminationBanner({
  sim,
  tally,
  advAName,
  advBName,
  isDone,
  isStopped,
  onExportJson,
}) {
  const holdRounds = sim?.majority_hold_rounds ?? 20;

  const terminationDetail =
    sim?.termination_reason === 'majority_a'
      ? `${advAName} (In Favor) maintained a majority for ${sim?.majority_streak || holdRounds} consecutive rounds (${tally.in_favor}/100 agents).`
      : sim?.termination_reason === 'majority_b'
      ? `${advBName} (Opposed) maintained a majority for ${sim?.majority_streak || holdRounds} consecutive rounds (${tally.opposed}/100 agents).`
      : `Reached the cap of ${sim?.max_social_rounds} rounds without either side maintaining a majority for ${holdRounds} consecutive rounds.`;

  return (
    <div className="rounded-md border border-zinc-700 bg-[#111114] px-4 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
      <div className="space-y-0.5">
        <span
          className={`font-mono text-xs uppercase tracking-wider ${
            isStopped && !isDone
              ? 'text-rose-400'
              : sim.termination_reason === 'max_social_rounds'
              ? 'text-amber-400'
              : 'text-emerald-400'
          }`}
        >
          {isStopped && !isDone
            ? 'Simulation Stopped'
            : sim.termination_reason === 'max_social_rounds'
            ? 'Max Rounds Reached'
            : 'Majority Achieved'}
        </span>
        <p className="text-sm text-zinc-300">
          {isStopped && !isDone
            ? `Stopped after ${sim.round_number} rounds (${sim.total_conversations} total conversations). Press Start to begin a new simulation.`
            : terminationDetail}
        </p>
      </div>
      <button
        type="button"
        onClick={onExportJson}
        className="self-start sm:self-center inline-flex items-center gap-1.5 px-3 py-1.5 rounded text-xs font-mono text-zinc-200 bg-zinc-900 border border-zinc-700 hover:border-zinc-500 transition-colors cursor-pointer"
      >
        <Download className="w-3 h-3" />
        <span>Export JSON</span>
      </button>
    </div>
  );
}
