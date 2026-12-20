import React, { useEffect, useState } from 'react';
import { TRAIT_KEYS, TRAIT_SHORT } from '../../lib/constants';
import { compactNetWorth, formatNetWorth, shortEducation } from '../../lib/formatters';
import { getFavorabilityTextClass } from '../../lib/stanceTheme';
import SegmentedControl from '../../components/SegmentedControl';

const INSPECTOR_VIEW_OPTIONS = [
  { value: 'memory', label: 'Impressions' },
  { value: 'prompt', label: 'System Prompt' },
];

export default function AgentInspector({
  sim,
  agent,
  getSystemPrompt,
  fetchCompiledSystemPrompt,
  favorabilityThreshold = 80,
}) {
  const [inspView, setInspView] = useState('memory');
  const [remotePrompt, setRemotePrompt] = useState(null);

  useEffect(() => {
    setRemotePrompt(null);
    if (inspView !== 'prompt' || !agent || !fetchCompiledSystemPrompt) return;
    let cancelled = false;
    fetchCompiledSystemPrompt(agent.id)
      .then((text) => {
        if (!cancelled && text) setRemotePrompt(text);
      })
      .catch(() => {
        // Fall back silently to client-compiled prompt
      });
    return () => {
      cancelled = true;
    };
  }, [inspView, agent, fetchCompiledSystemPrompt]);

  if (!agent) return null;

  const memories = (agent.memory?.recent_impressions || []).slice().reverse();
  const promptText = remotePrompt ?? (getSystemPrompt ? getSystemPrompt(sim, agent) : '');
  const favTextClass = getFavorabilityTextClass(agent.favorability, favorabilityThreshold);

  return (
    <div className="rounded-md border border-zinc-800 bg-[#111114] p-5 space-y-3 lg:sticky lg:top-20">
      <div className="flex items-start justify-between gap-3 border-b border-zinc-800/80 pb-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <h3 className="text-sm font-medium text-zinc-100 truncate">{agent.name}</h3>
            {agent.opinion_locked && (
              <span className="font-mono text-[10px] uppercase px-1.5 py-0.5 rounded bg-zinc-800 text-zinc-400">
                Locked
              </span>
            )}
          </div>
          <p className="font-mono text-[11px] text-zinc-500 mt-0.5">
            {agent.id} · {agent.role.replace('_', ' ')} · {agent.conversation_count} talks
          </p>
        </div>

        <div className="flex items-center gap-2 font-mono text-xs shrink-0">
          <span
            className={`px-2 py-1 rounded bg-[#09090b] border border-zinc-800 tabular-nums ${favTextClass}`}
            title="Favorability (100% = fully in favor, 0% = fully opposed)"
          >
            {agent.favorability}% In Favor
          </span>
        </div>
      </div>

      {/* Demographics, Big Five Personality, Current Stance, & Agent Memory */}
      <div className="space-y-2.5">
        {(agent.age !== undefined || agent.education_level || agent.net_worth !== undefined) && (
          <div className="space-y-1.5">
            <span className="font-mono text-[10px] uppercase tracking-wider text-zinc-500">
              Demographics
            </span>
            <div className="grid grid-cols-3 gap-1.5 font-mono text-[10px]">
              <div className="rounded border border-zinc-800/80 bg-[#09090b] px-2 py-1.5 text-center">
                <div className="text-[9px] text-zinc-500">AGE</div>
                <div className="mt-0.5 text-zinc-200 tabular-nums">{agent.age ?? '—'}</div>
              </div>
              <div
                className="rounded border border-zinc-800/80 bg-[#09090b] px-2 py-1.5 text-center"
                title={agent.education_level || ''}
              >
                <div className="text-[9px] text-zinc-500">EDUCATION</div>
                <div className="mt-0.5 text-zinc-200 truncate">
                  {shortEducation(agent.education_level)}
                </div>
              </div>
              <div
                className="rounded border border-zinc-800/80 bg-[#09090b] px-2 py-1.5 text-center"
                title={formatNetWorth(agent.net_worth)}
              >
                <div className="text-[9px] text-zinc-500">NET WORTH</div>
                <div
                  className={`mt-0.5 tabular-nums ${
                    (agent.net_worth ?? 0) < 0 ? 'text-rose-400' : 'text-zinc-200'
                  }`}
                >
                  {compactNetWorth(agent.net_worth)}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Big Five Trait Grid */}
        <div className="space-y-1.5">
          <span className="font-mono text-[10px] uppercase tracking-wider text-zinc-500">
            Big Five Personality
          </span>
          <div className="grid grid-cols-5 gap-1.5 font-mono text-[10px]">
            {TRAIT_KEYS.map((key) => {
              const isHigh = agent.personality[key] === 'high';
              return (
                <div
                  key={key}
                  className={`rounded border px-1.5 py-1.5 text-center ${
                    isHigh
                      ? 'border-zinc-700 bg-zinc-800/70 text-zinc-100'
                      : 'border-zinc-800/80 bg-[#09090b] text-zinc-500'
                  }`}
                >
                  <div className="text-[9px] text-zinc-500">{TRAIT_SHORT[key]}</div>
                  <div className="mt-0.5 uppercase">{isHigh ? 'High' : 'Low'}</div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Current Stance */}
        <div className="space-y-1.5">
          <span className="font-mono text-[10px] uppercase tracking-wider text-zinc-500">
            Current Stance
          </span>
          <p className="text-xs leading-relaxed text-zinc-300 bg-[#09090b] border border-zinc-800/80 rounded p-3">
            {agent.current_stance}
          </p>
        </div>

        {/* Agent Memory / System Prompt */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="font-mono text-[10px] uppercase tracking-wider text-zinc-500">
              Agent Memory
            </span>
            <SegmentedControl
              options={INSPECTOR_VIEW_OPTIONS}
              value={inspView}
              onChange={setInspView}
            />
          </div>

          {inspView === 'memory' ? (
            <div className="max-h-[240px] overflow-y-auto thin-scroll space-y-2 pr-1">
              {!memories.length && !agent.memory?.consolidated_summary && (
                <p className="font-mono text-xs text-zinc-600">No conversation memories yet.</p>
              )}
              {agent.memory?.consolidated_summary && (
                <div className="rounded border border-zinc-800 bg-[#09090b] p-2.5 text-xs text-zinc-400">
                  <span className="block font-mono text-[10px] uppercase text-zinc-500 mb-1">
                    Consolidated
                  </span>
                  {agent.memory.consolidated_summary}
                </div>
              )}
              {memories.map((m) => (
                <div
                  key={m.conversation_id}
                  className="rounded border border-zinc-800/80 bg-[#09090b] p-2.5 space-y-1"
                >
                  <div className="font-mono text-[10px] text-zinc-500">
                    {m.phase === 'initial' ? 'Initial' : `Round ${m.round_number}`} · {m.partner_name}
                  </div>
                  <p className="text-xs text-zinc-300 leading-relaxed">{m.summary}</p>
                </div>
              ))}
            </div>
          ) : (
            <pre className="max-h-[240px] overflow-y-auto thin-scroll text-[11px] font-mono leading-relaxed text-zinc-400 bg-[#09090b] border border-zinc-800 rounded p-3 whitespace-pre-wrap">
              {promptText}
            </pre>
          )}
        </div>
      </div>
    </div>
  );
}
