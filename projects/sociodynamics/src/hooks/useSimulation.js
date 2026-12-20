import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createBackend } from '../features/engine';
import { buildExportAnalytics } from '../features/analytics/analytics';

export function useSimulation({ showToast }) {
  const backendRef = useRef(null);
  if (!backendRef.current) {
    backendRef.current = createBackend();
  }
  const backend = backendRef.current;

  const [snapshot, setSnapshot] = useState(() => backend.getSnapshot());
  const [stage, setStage] = useState(0); // 0: cover/setup, 1: simulation
  const [activeTab, setActiveTab] = useState('population');
  const [selectedAgentId, setSelectedAgentId] = useState('agent_001');
  const [selectedConvId, setSelectedConvId] = useState(null);
  const [viewRoundIndex, setViewRoundIndex] = useState(null); // null = follow latest round
  const [isPlaying, setIsPlaying] = useState(false);
  const [hasStarted, setHasStarted] = useState(false);
  const [isStopped, setIsStopped] = useState(false);
  const [isStepping, setIsStepping] = useState(false);
  const [speedMs, setSpeedMs] = useState(650);

  const refreshSnapshot = useCallback(() => {
    setSnapshot(backend.getSnapshot());
  }, [backend]);

  const { sim, agents, agentMap, rounds, conversations, tallyHistory } = snapshot;
  const isDone = sim?.status === 'completed';
  const isEnded = isDone || isStopped;
  const isPaused = hasStarted && !isPlaying && !isEnded;
  const tally = sim?.tally || { in_favor: 1, opposed: 1, undecided: 98 };
  const favThreshold = sim?.favorability_threshold ?? 80;
  const advAName = agentMap['agent_001']?.name || 'In Favor';
  const advBName = agentMap['agent_002']?.name || 'Opposed';
  const selectedAgent = agentMap[selectedAgentId] || agents[0] || null;

  const latestRoundIdx = rounds.length - 1;
  const effectiveRoundIdx =
    rounds.length === 0
      ? -1
      : viewRoundIndex === null
      ? latestRoundIdx
      : Math.max(0, Math.min(viewRoundIndex, latestRoundIdx));
  const isViewingPast = effectiveRoundIdx >= 0 && effectiveRoundIdx < latestRoundIdx;
  const canStepBack = effectiveRoundIdx > 0;
  const canStepForward = effectiveRoundIdx >= 0 && effectiveRoundIdx < latestRoundIdx;

  const displayedRounds = useMemo(
    () => (effectiveRoundIdx >= 0 ? rounds.slice(0, effectiveRoundIdx + 1) : []),
    [rounds, effectiveRoundIdx]
  );
  const displayedRound = effectiveRoundIdx >= 0 ? rounds[effectiveRoundIdx] : null;
  const displayedRoundNumber = displayedRound
    ? displayedRound.round_number
    : sim?.round_number ?? 0;
  const displayedTally = isViewingPast && displayedRound?.tally ? displayedRound.tally : tally;

  const selectedAgentConversations = useMemo(() => {
    if (!selectedAgent) return [];
    const list = [];
    displayedRounds.forEach((r) => {
      r.matches.forEach((m) => {
        if (m.agent_a_id === selectedAgent.id || m.agent_b_id === selectedAgent.id) {
          const conv = conversations[m.conversation_id];
          if (conv) {
            const partner =
              conv.agent_a_id === selectedAgent.id ? conv.agent_b_name : conv.agent_a_name;
            const tag = conv.phase === 'initial' ? 'Initial' : `Round ${conv.round_number}`;
            list.push({ id: conv.id, label: `${tag} · ${partner}` });
          }
        }
      });
    });
    return list.reverse();
  }, [displayedRounds, conversations, selectedAgent]);

  const stepOnce = useCallback(async () => {
    if (isStepping) return;
    setIsStepping(true);
    try {
      const res = await backend.step();
      setSelectedConvId(null);
      const nextSnapshot = backend.getSnapshot();
      setSnapshot(nextSnapshot);
      const currentSim = res.snapshot?.sim ?? nextSnapshot.sim;
      if (currentSim?.status === 'completed') {
        setIsPlaying(false);
        showToast('Simulation complete');
      }
    } catch (err) {
      setIsPlaying(false);
      if (typeof backend.sync === 'function') {
        try {
          await backend.sync();
          refreshSnapshot();
        } catch {
          // ignore secondary sync failure
        }
      }
      showToast(err instanceof Error ? err.message : 'Step failed');
    } finally {
      setIsStepping(false);
    }
  }, [backend, isStepping, refreshSnapshot, showToast]);

  // Periodically sync completed conversations, edges, and agent states from FastAPI while a step is in progress
  useEffect(() => {
    if (stage !== 1 || !isStepping || typeof backend.sync !== 'function') return;
    let cancelled = false;
    const poll = async () => {
      try {
        await backend.sync();
        if (!cancelled) refreshSnapshot();
      } catch {
        // transient polling error; next tick will retry
      }
    };
    const id = setInterval(poll, 2000);
    return () => {
      cancelled = true;
      clearInterval(id);
    };
  }, [stage, isStepping, backend, refreshSnapshot]);

  // Auto-advance timer when playing
  useEffect(() => {
    if (!isPlaying || isEnded || isStepping) return;
    const id = setTimeout(() => {
      stepOnce();
    }, speedMs);
    return () => clearTimeout(id);
  }, [isPlaying, isEnded, isStepping, speedMs, snapshot, stepOnce]);

  const initializeSimulation = useCallback(
    async ({ topic, favorabilityThreshold, seed, autoStart = false }) => {
      setIsPlaying(false);
      if (!autoStart) {
        setHasStarted(false);
      }
      setIsStopped(false);
      setIsStepping(true);
      try {
        await backend.createSimulation({ topic, favorabilityThreshold, seed });
        setSelectedAgentId('agent_001');
        setSelectedConvId(null);
        setViewRoundIndex(null);
        if (!autoStart) {
          setActiveTab('population');
          setStage(1);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        } else {
          setHasStarted(true);
          setIsPlaying(true);
        }
        refreshSnapshot();
      } finally {
        setIsStepping(false);
      }
    },
    [backend, refreshSnapshot]
  );

  const resetToSetup = useCallback(() => {
    setIsPlaying(false);
    setHasStarted(false);
    setIsStopped(false);
    setViewRoundIndex(null);
    setStage(0);
  }, []);

  const selectAgent = useCallback((id) => {
    setSelectedAgentId(id);
    setSelectedConvId(null);
  }, []);

  const startPlayback = useCallback(() => {
    if (isStepping) return;
    setHasStarted(true);
    setIsPlaying(true);
  }, [isStepping]);

  const togglePause = useCallback(() => {
    if (!hasStarted || isEnded) return;
    setIsPlaying((p) => !p);
  }, [hasStarted, isEnded]);

  const stepBack = useCallback(() => {
    if (!canStepBack) return;
    setViewRoundIndex(effectiveRoundIdx - 1);
    setSelectedConvId(null);
  }, [canStepBack, effectiveRoundIdx]);

  const stepForward = useCallback(() => {
    if (!canStepForward) return;
    const nextIdx = effectiveRoundIdx + 1;
    setViewRoundIndex(nextIdx >= latestRoundIdx ? null : nextIdx);
    setSelectedConvId(null);
  }, [canStepForward, effectiveRoundIdx, latestRoundIdx]);

  const stopPlayback = useCallback(() => {
    if (!hasStarted || isEnded) return;
    setIsPlaying(false);
    setIsStopped(true);
    showToast('Simulation stopped');
  }, [hasStarted, isEnded, showToast]);

  const manualStep = useCallback(() => {
    setIsPlaying(false);
    setHasStarted(true);
    stepOnce();
  }, [stepOnce]);

  const runToEnd = useCallback(async () => {
    if (isStepping) return;
    setIsPlaying(false);
    setIsStepping(true);
    try {
      while (backend.getSnapshot().sim && backend.getSnapshot().sim.status !== 'completed') {
        await backend.step();
      }
      setSelectedConvId(null);
      refreshSnapshot();
      showToast('Simulation finished');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Run failed');
    } finally {
      setIsStepping(false);
    }
  }, [backend, isStepping, refreshSnapshot, showToast]);

  const exportJson = useCallback(() => {
    if (!sim) return;
    const payload = {
      simulation: sim,
      tallyHistory,
      analytics: buildExportAnalytics({
        agents,
        agentMap,
        rounds,
        favorabilityThreshold: favThreshold,
      }),
      agents,
      rounds,
      conversations,
    };
    const url = URL.createObjectURL(
      new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' })
    );
    const a = document.createElement('a');
    a.href = url;
    a.download = `${sim.id}_results.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    showToast('Exported JSON');
  }, [sim, tallyHistory, agents, agentMap, rounds, favThreshold, conversations, showToast]);

  return {
    backend,
    snapshot,
    stage,
    activeTab,
    setActiveTab,
    selectedAgentId,
    selectedAgent,
    selectAgent,
    selectedConvId,
    setSelectedConvId,
    selectedAgentConversations,
    isPlaying,
    hasStarted,
    isStopped,
    isStepping,
    isDone,
    isEnded,
    isPaused,
    speedMs,
    setSpeedMs,
    favThreshold,
    advAName,
    advBName,
    tally,
    displayedTally,
    displayedRounds,
    displayedRoundNumber,
    latestRoundIdx,
    isViewingPast,
    canStepBack,
    canStepForward,
    initializeSimulation,
    resetToSetup,
    startPlayback,
    togglePause,
    stepBack,
    stepForward,
    stopPlayback,
    manualStep,
    runToEnd,
    exportJson,
  };
}
