import React, { useState } from 'react';
import { PRESETS } from './lib/constants';
import { validateSimulationConfig } from './lib/validation';
import { useToasts } from './hooks/useToasts';
import { useSimulation } from './hooks/useSimulation';
import ToastStack from './components/ToastStack';
import SetupView from './features/setup/SetupView';
import RestartModal from './features/setup/RestartModal';
import SimulationHeader from './features/observation/SimulationHeader';
import PlaybackControls from './features/observation/PlaybackControls';
import TerminationBanner from './features/observation/TerminationBanner';
import ConsensusBar from './features/observation/ConsensusBar';
import NetworkCanvas from './features/observation/NetworkCanvas';
import TranscriptCard from './features/observation/TranscriptCard';
import AgentInspector from './features/observation/AgentInspector';
import AnalyticsView from './features/analytics/AnalyticsView';

const SHOW_TESTING_CONTROLS = import.meta.env.VITE_SHOW_TESTING_CONTROLS === 'true';

export default function App() {
  const { toasts, showToast } = useToasts();
  const simulation = useSimulation({ showToast });

  const {
    backend,
    snapshot: { sim, agents, agentMap, rounds, conversations, tallyHistory },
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
  } = simulation;

  const [form, setForm] = useState({
    topic: '',
    favorabilityThreshold: 80,
    seed: '',
  });
  const [setupError, setSetupError] = useState('');

  const [showRestartModal, setShowRestartModal] = useState(false);
  const [restartThreshold, setRestartThreshold] = useState(80);
  const [restartSeed, setRestartSeed] = useState('');
  const [restartError, setRestartError] = useState('');

  const applyPreset = (key) => {
    const p = PRESETS[key];
    if (!p) return;
    setForm((f) => ({ ...f, topic: p.topic }));
    setSetupError('');
    showToast(`Preset: ${p.label}`);
  };

  const handleLaunchSubmit = async (e) => {
    e.preventDefault();
    const validated = validateSimulationConfig({
      topic: form.topic,
      requireTopic: true,
      favorabilityThreshold: form.favorabilityThreshold,
      seed: form.seed,
    });
    if (validated.error) {
      setSetupError(validated.error);
      return;
    }

    setSetupError('');
    setShowRestartModal(false);
    try {
      await initializeSimulation({
        topic: validated.topic,
        favorabilityThreshold: validated.favorabilityThreshold,
        seed: validated.seed,
        autoStart: false,
      });
    } catch (err) {
      setSetupError(err instanceof Error ? err.message : 'Failed to initialize simulation.');
    }
  };

  const handleStartClick = () => {
    if (isStepping) return;
    if (isEnded) {
      setRestartThreshold(sim?.favorability_threshold ?? form.favorabilityThreshold ?? 80);
      setRestartSeed('');
      setRestartError('');
      setShowRestartModal(true);
      return;
    }
    startPlayback();
  };

  const handleRestartSubmit = async (e) => {
    e.preventDefault();
    if (!sim || isStepping) return;

    const validated = validateSimulationConfig({
      favorabilityThreshold: restartThreshold,
      seed: restartSeed,
    });
    if (validated.error) {
      setRestartError(validated.error);
      return;
    }

    setRestartError('');
    try {
      await initializeSimulation({
        topic: sim.topic,
        favorabilityThreshold: validated.favorabilityThreshold,
        seed: validated.seed,
        autoStart: true,
      });
      setForm((prev) => ({
        ...prev,
        favorabilityThreshold: validated.favorabilityThreshold,
        seed: validated.rawSeed,
      }));
      setShowRestartModal(false);
    } catch (err) {
      setRestartError(err instanceof Error ? err.message : 'Failed to initialize simulation.');
    }
  };

  const handleReset = () => {
    setShowRestartModal(false);
    resetToSetup();
  };

  const tabs = [
    { id: 'population', label: 'Real-Time Observation' },
    { id: 'analytics', label: 'Analytics', badge: rounds.length > 0 ? `R${sim?.round_number}` : null },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-[#09090b] text-zinc-200 antialiased selection:bg-zinc-700 selection:text-zinc-100">
      {stage > 0 && (
        <SimulationHeader
          sim={sim}
          isDone={isDone}
          isStopped={isStopped}
          isPlaying={isPlaying}
          isStepping={isStepping}
          hasStarted={hasStarted}
          onExportJson={exportJson}
          onReset={handleReset}
        />
      )}

      <ToastStack toasts={toasts} />

      <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 py-8 sm:py-10">
        {stage === 0 && (
          <SetupView
            form={form}
            onChangeForm={setForm}
            onApplyPreset={applyPreset}
            onSubmit={handleLaunchSubmit}
            setupError={setupError}
            isSubmitting={isStepping}
          />
        )}

        {stage === 1 && sim && (
          <section className="space-y-6">
            <PlaybackControls
              sim={sim}
              rounds={rounds}
              latestRoundIdx={latestRoundIdx}
              displayedRoundNumber={displayedRoundNumber}
              isViewingPast={isViewingPast}
              isDone={isDone}
              isStopped={isStopped}
              isEnded={isEnded}
              isPaused={isPaused}
              hasStarted={hasStarted}
              isStepping={isStepping}
              canStepBack={canStepBack}
              canStepForward={canStepForward}
              advAName={advAName}
              advBName={advBName}
              showTestingControls={SHOW_TESTING_CONTROLS}
              speedMs={speedMs}
              onChangeSpeed={setSpeedMs}
              onStart={handleStartClick}
              onTogglePause={togglePause}
              onStepBack={stepBack}
              onStepForward={stepForward}
              onStop={stopPlayback}
              onManualStep={manualStep}
              onRunToEnd={runToEnd}
            />

            {isEnded && (
              <TerminationBanner
                sim={sim}
                tally={tally}
                advAName={advAName}
                advBName={advBName}
                isDone={isDone}
                isStopped={isStopped}
                onExportJson={exportJson}
              />
            )}

            <ConsensusBar
              displayedTally={displayedTally}
              advAName={advAName}
              advBName={advBName}
              favThreshold={favThreshold}
            />

            {/* Minimal Underline Tabs */}
            <div className="border-b border-zinc-800/80 flex items-center gap-6 overflow-x-auto">
              {tabs.map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`pb-2.5 inline-flex items-center gap-2 text-xs font-mono uppercase tracking-wider border-b-2 transition-colors cursor-pointer shrink-0 ${
                    activeTab === tab.id
                      ? 'text-zinc-100 border-zinc-100'
                      : 'text-zinc-500 hover:text-zinc-300 border-transparent'
                  }`}
                >
                  <span>{tab.label}</span>
                  {tab.badge && (
                    <span className="px-1.5 py-0.5 rounded bg-zinc-900 border border-zinc-800 text-[10px] text-zinc-400">
                      {tab.badge}
                    </span>
                  )}
                </button>
              ))}
            </div>

            {activeTab === 'population' && (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                <div className="lg:col-span-7 space-y-5">
                  <NetworkCanvas
                    agents={agents}
                    agentMap={agentMap}
                    rounds={displayedRounds}
                    selectedAgentId={selectedAgentId}
                    onSelectAgent={selectAgent}
                    roundNumber={displayedRoundNumber}
                    maxSocialRounds={sim.max_social_rounds}
                    favorabilityThreshold={favThreshold}
                  />
                  <TranscriptCard
                    agent={selectedAgent}
                    agentMap={agentMap}
                    conversations={selectedAgentConversations}
                    conversationMap={conversations}
                    selectedConvId={selectedConvId}
                    onSelectConv={setSelectedConvId}
                    favorabilityThreshold={favThreshold}
                  />
                </div>
                <aside className="lg:col-span-5">
                  <AgentInspector
                    sim={sim}
                    agent={selectedAgent}
                    getSystemPrompt={backend.getSystemPrompt}
                    fetchCompiledSystemPrompt={backend.fetchCompiledSystemPrompt}
                    favorabilityThreshold={favThreshold}
                  />
                </aside>
              </div>
            )}

            {activeTab === 'analytics' && (
              <AnalyticsView
                agents={agents}
                agentMap={agentMap}
                rounds={rounds}
                tallyHistory={tallyHistory}
                advAName={advAName}
                advBName={advBName}
                opinionA={sim.opinion_a}
                opinionB={sim.opinion_b}
                majorityThreshold={sim.majority_threshold || 51}
                favorabilityThreshold={favThreshold}
              />
            )}
          </section>
        )}
      </main>

      <RestartModal
        isOpen={showRestartModal}
        topic={sim?.topic || ''}
        threshold={restartThreshold}
        seed={restartSeed}
        error={restartError}
        isSubmitting={isStepping}
        onChangeThreshold={setRestartThreshold}
        onChangeSeed={setRestartSeed}
        onClose={() => setShowRestartModal(false)}
        onSubmit={handleRestartSubmit}
      />
    </div>
  );
}
