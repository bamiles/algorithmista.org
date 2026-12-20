import React from 'react';

export default function ConsensusBar({
  displayedTally,
  advAName,
  advBName,
  favThreshold,
}) {
  const opposeThreshold = 100 - favThreshold;
  const barTotal =
    displayedTally.in_favor + displayedTally.undecided + displayedTally.opposed || 1;
  const barPctA = (displayedTally.in_favor / barTotal) * 100;
  const barPctU = (displayedTally.undecided / barTotal) * 100;
  const barPctB = (displayedTally.opposed / barTotal) * 100;

  return (
    <div className="rounded-md border border-zinc-800 bg-[#111114] px-4 py-3 space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-xs tabular-nums">
        <span className="text-sky-400">
          {advAName} (≥{favThreshold}%):{' '}
          <span className="font-medium">{displayedTally.in_favor}</span>
        </span>
        <span className="text-zinc-400">
          Undecided:{' '}
          <span className="text-zinc-200 font-medium">{displayedTally.undecided}</span>
        </span>
        <span className="text-amber-400">
          {advBName} (≤{opposeThreshold}%):{' '}
          <span className="font-medium">{displayedTally.opposed}</span>
        </span>
      </div>
      <div className="relative w-full h-2.5 rounded-sm bg-zinc-900 overflow-hidden flex">
        <div
          className="h-full bg-sky-400 transition-all duration-300"
          style={{ width: `${barPctA}%` }}
        />
        <div
          className="h-full bg-zinc-700/80 transition-all duration-300"
          style={{ width: `${barPctU}%` }}
        />
        <div
          className="h-full bg-amber-400 transition-all duration-300"
          style={{ width: `${barPctB}%` }}
        />
        <div
          className="pointer-events-none absolute top-0 bottom-0 left-1/2 w-px bg-zinc-100/40"
          title="Majority threshold (51)"
        />
      </div>
    </div>
  );
}
