import React, { useEffect } from 'react';
import { AlertCircle, ArrowRight, X } from 'lucide-react';
import SimulationConfigFields from './SimulationConfigFields';

export default function RestartModal({
  isOpen,
  topic,
  threshold,
  seed,
  error,
  isSubmitting,
  onChangeThreshold,
  onChangeSeed,
  onClose,
  onSubmit,
}) {
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && !isSubmitting) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, isSubmitting, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4"
      onClick={() => {
        if (!isSubmitting) onClose();
      }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="restart-modal-title"
    >
      <div
        className="w-full max-w-2xl rounded-lg border border-zinc-800 bg-[#111114] p-5 sm:p-6 space-y-5 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="space-y-1 min-w-0">
            <h2
              id="restart-modal-title"
              className="text-base font-medium text-zinc-100 tracking-tight"
            >
              Start New Simulation
            </h2>
            <p className="text-xs text-zinc-400 truncate" title={topic}>
              {topic}
            </p>
          </div>
          <button
            type="button"
            disabled={isSubmitting}
            onClick={onClose}
            className="p-1 rounded text-zinc-500 hover:text-zinc-200 hover:bg-zinc-800/80 transition-colors cursor-pointer disabled:opacity-40"
            aria-label="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={onSubmit} className="space-y-5" noValidate>
          <SimulationConfigFields
            idPrefix="restart"
            threshold={threshold}
            seed={seed}
            onChangeThreshold={onChangeThreshold}
            onChangeSeed={onChangeSeed}
          />

          {error && (
            <div className="rounded border border-rose-900/80 bg-rose-950/40 px-3.5 py-2.5 text-xs text-rose-300 flex items-center gap-2">
              <AlertCircle className="w-3.5 h-3.5 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div className="flex items-center justify-end gap-2 pt-2 border-t border-zinc-800/80">
            <button
              type="button"
              disabled={isSubmitting}
              onClick={onClose}
              className="px-3.5 py-2 rounded text-xs font-mono text-zinc-400 hover:text-zinc-100 bg-zinc-900 border border-zinc-800 hover:border-zinc-700 transition-colors cursor-pointer disabled:opacity-40"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded bg-zinc-100 hover:bg-white text-zinc-950 text-xs font-mono font-medium transition-colors cursor-pointer disabled:opacity-50"
            >
              <span>{isSubmitting ? 'Initializing...' : 'Start Simulation'}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
