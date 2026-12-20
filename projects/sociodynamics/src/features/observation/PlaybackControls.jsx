import React from 'react';
import { Play, Pause, Square, StepBack, StepForward, FastForward } from 'lucide-react';
import { SPEEDS } from '../../lib/constants';
import SegmentedControl from '../../components/SegmentedControl';

const SPEED_OPTIONS = SPEEDS.map((s) => ({ value: s.ms, label: s.label }));

export default function PlaybackControls({
  sim,
  rounds,
  latestRoundIdx,
  displayedRoundNumber,
  isViewingPast,
  isDone,
  isStopped,
  isEnded,
  isPaused,
  hasStarted,
  isStepping,
  canStepBack,
  canStepForward,
  advAName,
  advBName,
  showTestingControls,
  speedMs,
  onChangeSpeed,
  onStart,
  onTogglePause,
  onStepBack,
  onStepForward,
  onStop,
  onManualStep,
  onRunToEnd,
}) {
  const holdRounds = sim?.majority_hold_rounds ?? 20;
  const majorityLeaderName =
    sim?.majority_leader === 'majority_a'
      ? advAName
      : sim?.majority_leader === 'majority_b'
      ? advBName
      : null;

  const statusLine = isViewingPast
    ? `Viewing ${displayedRoundNumber === 0 ? 'Initial Phase' : `Round ${displayedRoundNumber}`} (of ${
        rounds[latestRoundIdx]?.round_number === 0
          ? 'Initial Phase'
          : `Round ${rounds[latestRoundIdx]?.round_number}`
      })`
    : isDone
    ? `Terminated after ${sim.round_number} rounds (${sim.total_conversations} total conversations).`
    : isStopped
    ? `Stopped after ${sim.round_number} rounds (${sim.total_conversations} total conversations).`
    : sim.phase === 'created'
    ? 'The first step is the initial exposure phase, where each of the 98 non-advocates talks to both advocates.'
    : `Round ${sim.round_number} of ${sim.max_social_rounds} complete · 50 conversations per round${
        sim.majority_streak > 0 && majorityLeaderName
          ? ` · ${majorityLeaderName} majority: ${sim.majority_streak}/${holdRounds} rounds`
          : ''
      }`;

  return (
    <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 border-b border-zinc-800/80 pb-4">
      <div className="min-w-0">
        <p className="text-sm sm:text-base font-medium text-zinc-100 truncate">{sim.topic}</p>
        <p className="font-mono text-xs text-zinc-500 mt-0.5">{statusLine}</p>
      </div>

      <div className="flex flex-wrap items-center gap-2 shrink-0">
        <button
          type="button"
          disabled={(hasStarted && !isEnded) || isStepping}
          onClick={onStart}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded text-xs font-mono bg-zinc-100 hover:bg-white text-zinc-950 font-medium transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
        >
          <Play className="w-3 h-3" />
          <span>Start</span>
        </button>

        <button
          type="button"
          disabled={!hasStarted || isEnded}
          onClick={onTogglePause}
          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded text-xs font-mono text-zinc-300 hover:text-zinc-100 bg-zinc-900 border border-zinc-800 hover:border-zinc-700 transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
        >
          {isPaused ? <Play className="w-3 h-3" /> : <Pause className="w-3 h-3" />}
          <span>{isPaused ? 'Resume' : 'Pause'}</span>
        </button>

        <button
          type="button"
          disabled={!canStepBack}
          onClick={onStepBack}
          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded text-xs font-mono text-zinc-300 hover:text-zinc-100 bg-zinc-900 border border-zinc-800 hover:border-zinc-700 transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
        >
          <StepBack className="w-3 h-3" />
          <span>Step Back</span>
        </button>

        <button
          type="button"
          disabled={!canStepForward}
          onClick={onStepForward}
          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded text-xs font-mono text-zinc-300 hover:text-zinc-100 bg-zinc-900 border border-zinc-800 hover:border-zinc-700 transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
        >
          <StepForward className="w-3 h-3" />
          <span>Step Forward</span>
        </button>

        <button
          type="button"
          disabled={!hasStarted || isEnded}
          onClick={onStop}
          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded text-xs font-mono text-rose-300 hover:text-rose-200 bg-zinc-900 border border-zinc-800 hover:border-rose-800/80 transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
        >
          <Square className="w-3 h-3" />
          <span>Stop</span>
        </button>

        {showTestingControls && (
          <>
            <button
              type="button"
              disabled={isEnded || isStepping}
              onClick={onManualStep}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded text-xs font-mono text-zinc-300 hover:text-zinc-100 bg-zinc-900 border border-zinc-800 hover:border-zinc-700 transition-colors cursor-pointer disabled:opacity-40"
            >
              <StepForward className="w-3 h-3" />
              <span>Step</span>
            </button>

            <SegmentedControl
              options={SPEED_OPTIONS}
              value={speedMs}
              onChange={onChangeSpeed}
              size="md"
              variant="elevated"
            />

            <button
              type="button"
              disabled={isEnded || isStepping}
              onClick={onRunToEnd}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded text-xs font-mono text-zinc-300 hover:text-zinc-100 bg-zinc-900 border border-zinc-800 hover:border-zinc-700 transition-colors cursor-pointer disabled:opacity-40"
            >
              <FastForward className="w-3 h-3" />
              <span>Finish</span>
            </button>
          </>
        )}
      </div>
    </div>
  );
}
