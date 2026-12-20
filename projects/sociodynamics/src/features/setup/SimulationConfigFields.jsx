import React from 'react';

export default function SimulationConfigFields({
  idPrefix = 'sim',
  threshold,
  seed,
  onChangeThreshold,
  onChangeSeed,
  className = '',
}) {
  const numericThreshold = Number(threshold) || 80;
  const opposeThreshold = 100 - numericThreshold;
  const thresholdId = `${idPrefix}InputThreshold`;
  const seedId = `${idPrefix}InputSeed`;

  return (
    <div className={`grid grid-cols-1 sm:grid-cols-12 gap-4 ${className}`.trim()}>
      <div className="sm:col-span-7 rounded-md border border-zinc-800/90 bg-[#09090b] px-3.5 py-3 space-y-2">
        <div className="flex items-center justify-between gap-2">
          <label
            htmlFor={thresholdId}
            className="font-mono text-[10px] uppercase tracking-wider text-zinc-500"
          >
            Score Threshold
          </label>
          <span className="font-mono text-xs text-zinc-100 tabular-nums">
            {numericThreshold}%
          </span>
        </div>
        <input
          id={thresholdId}
          type="range"
          min={60}
          max={100}
          step={1}
          value={numericThreshold}
          onChange={(e) => onChangeThreshold(Number(e.target.value))}
          className="w-full accent-zinc-100 cursor-pointer h-1.5 bg-zinc-800 rounded-lg"
        />
        <div className="flex items-center justify-between font-mono text-[10px] text-zinc-500 tabular-nums">
          <span className="text-sky-400/90">In favor &ge; {numericThreshold}%</span>
          <span className="text-amber-400/90">Opposed &le; {opposeThreshold}%</span>
        </div>
      </div>

      <div className="sm:col-span-5 rounded-md border border-zinc-800/90 bg-[#09090b] px-3.5 py-3 flex flex-col justify-between space-y-1.5">
        <div className="flex items-center justify-between gap-2">
          <label
            htmlFor={seedId}
            className="font-mono text-[10px] uppercase tracking-wider text-zinc-500"
          >
            Seed
          </label>
          <span className="font-mono text-[10px] text-zinc-600">Optional</span>
        </div>
        <input
          id={seedId}
          type="number"
          inputMode="numeric"
          value={seed}
          onChange={(e) => onChangeSeed(e.target.value)}
          placeholder="Click here to enter"
          className="w-full bg-transparent font-mono text-sm text-zinc-100 placeholder:text-zinc-600 focus:outline-none py-0.5"
        />
        <span className="font-mono text-[10px] text-zinc-600">
          Leave blank to auto-generate
        </span>
      </div>
    </div>
  );
}
