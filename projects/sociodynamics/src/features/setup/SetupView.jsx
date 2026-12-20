import React from 'react';
import { AlertCircle, ArrowRight } from 'lucide-react';
import { PRESETS } from '../../lib/constants';
import SimulationConfigFields from './SimulationConfigFields';

export default function SetupView({
  form,
  onChangeForm,
  onApplyPreset,
  onSubmit,
  setupError,
  isSubmitting,
}) {
  return (
    <section className="min-h-[calc(100vh-5rem)] flex flex-col items-center justify-center py-6">
      <div className="w-full max-w-xl mx-auto space-y-8">
        {/* Introductory Cover Header */}
        <div className="text-center flex flex-col items-center space-y-4">
          <div className="inline-flex items-center justify-center gap-2 font-mono text-[11px] uppercase tracking-widest text-zinc-500">
            <span className="w-2 h-2 rounded-full bg-sky-400/80" />
            <span className="w-2 h-2 rounded-full bg-amber-400/80" />
            <span className="ml-1">Agent Sociodynamics</span>
          </div>

          <h1 className="text-3xl sm:text-4xl font-medium tracking-tight text-zinc-100 leading-[1.15]">
            Watch as two opposing agents compete for a majority.
          </h1>

          <p className="text-sm text-zinc-400 leading-relaxed max-w-lg">
            Enter a topic and two opposing agents (&ldquo;advocates&rdquo;) will be generated automatically to
            compete for a majority among 98 other agents (who are initially neutral). Then watch in
            real time as conversations happen and dynamics shift.
          </p>
        </div>

        {/* Minimal Configuration Form */}
        <form
          onSubmit={onSubmit}
          className="rounded-lg border border-zinc-800/90 bg-[#111114] p-5 sm:p-6 space-y-5"
          noValidate
        >
          {/* Discussion Topic */}
          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label
                htmlFor="inputTopic"
                className="font-mono text-xs uppercase tracking-wider text-zinc-400"
              >
                Discussion Topic
              </label>
              <div className="flex flex-wrap items-center gap-1.5">
                {Object.entries(PRESETS).map(([key, p]) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => onApplyPreset(key)}
                    className="px-2 py-0.5 text-[11px] font-mono text-zinc-500 hover:text-zinc-200 bg-[#09090b] border border-zinc-800 hover:border-zinc-600 rounded transition-colors cursor-pointer"
                  >
                    {p.label}
                  </button>
                ))}
              </div>
            </div>
            <textarea
              id="inputTopic"
              rows={2}
              required
              value={form.topic}
              onChange={(e) => onChangeForm({ ...form, topic: e.target.value })}
              placeholder="Enter a question here or select one of the presets above. Questions should be debateable with two possible opposing positions."
              className="w-full rounded-md border border-zinc-800 bg-[#09090b] px-3.5 py-2.5 text-sm text-zinc-100 placeholder:text-zinc-600 focus:border-zinc-500 focus:outline-none transition-colors resize-y leading-relaxed"
            />
          </div>

          <SimulationConfigFields
            idPrefix="setup"
            threshold={form.favorabilityThreshold}
            seed={form.seed}
            onChangeThreshold={(val) => onChangeForm({ ...form, favorabilityThreshold: val })}
            onChangeSeed={(val) => onChangeForm({ ...form, seed: val })}
            className="pt-1"
          />

          {setupError && (
            <div className="rounded border border-rose-900/80 bg-rose-950/40 px-3.5 py-2.5 text-xs text-rose-300 flex items-center gap-2">
              <AlertCircle className="w-3.5 h-3.5 shrink-0" />
              <span>{setupError}</span>
            </div>
          )}

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2 border-t border-zinc-800/80">
            <span />

            <button
              type="submit"
              disabled={isSubmitting}
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded bg-zinc-100 hover:bg-white text-zinc-950 text-sm font-medium transition-colors cursor-pointer disabled:opacity-50"
            >
              <span>{isSubmitting ? 'Initializing...' : 'Start Simulation'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </form>
      </div>
    </section>
  );
}
