import React from 'react';
import { Download, RotateCcw } from 'lucide-react';

function getHeaderStatus({ sim, isDone, isStopped, isPlaying, isStepping, hasStarted }) {
  if (!sim) return { label: 'Ready', dot: 'bg-zinc-400' };
  if (isDone) return { label: 'Completed', dot: 'bg-emerald-400' };
  if (isStopped) return { label: 'Stopped', dot: 'bg-rose-400' };
  if (isPlaying || isStepping) {
    return {
      label: sim.phase === 'created' ? 'Initial Phase' : `Round ${sim.round_number}`,
      dot: 'bg-emerald-400 animate-pulse',
    };
  }
  if (!hasStarted && sim.phase === 'created') return { label: 'Ready', dot: 'bg-zinc-400' };
  return {
    label: sim.phase === 'created' ? 'Paused' : `Round ${sim.round_number} · Paused`,
    dot: 'bg-amber-400',
  };
}

export default function SimulationHeader({
  sim,
  isDone,
  isStopped,
  isPlaying,
  isStepping,
  hasStarted,
  onExportJson,
  onReset,
}) {
  const status = getHeaderStatus({ sim, isDone, isStopped, isPlaying, isStepping, hasStarted });

  return (
    <header className="sticky top-0 z-30 bg-[#09090b]/90 backdrop-blur border-b border-zinc-800/80">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={onReset}
            className="text-sm font-medium tracking-tight text-zinc-100 hover:text-white transition-colors cursor-pointer"
          >
            Agent Sociodynamics
          </button>
          <span className="text-zinc-700">/</span>
          <div className="flex items-center gap-2 min-w-0">
            <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${status.dot}`} />
            <span className="font-mono text-xs uppercase tracking-widest text-zinc-400 truncate">
              {status.label}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onExportJson}
            className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-mono text-zinc-400 hover:text-zinc-100 border border-zinc-800 hover:border-zinc-700 rounded transition-colors cursor-pointer"
          >
            <Download className="w-3 h-3" />
            <span>JSON</span>
          </button>
          <button
            type="button"
            onClick={onReset}
            className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-mono text-zinc-400 hover:text-zinc-100 border border-zinc-800 hover:border-zinc-700 rounded transition-colors cursor-pointer"
          >
            <RotateCcw className="w-3 h-3" />
            <span>Reset</span>
          </button>
        </div>
      </div>
    </header>
  );
}
