import React, { useMemo } from 'react';
import { getSpeakerTone } from '../../lib/stanceTheme';

export default function TranscriptCard({
  agent,
  agentMap = {},
  conversations,
  conversationMap,
  selectedConvId,
  onSelectConv,
  favorabilityThreshold = 80,
}) {
  const activeConv = useMemo(() => {
    if (!conversations.length) return null;
    const chosen = conversations.some((c) => c.id === selectedConvId)
      ? selectedConvId
      : conversations[0].id;
    return conversationMap[chosen] || null;
  }, [conversations, conversationMap, selectedConvId]);

  return (
    <div className="rounded-md border border-zinc-800 bg-[#111114] overflow-hidden">
      <div className="px-4 py-3 border-b border-zinc-800/80 bg-[#0d0d10] flex flex-wrap items-center justify-between gap-2">
        <div className="min-w-0">
          <span className="text-xs font-medium text-zinc-200 truncate block">
            {activeConv
              ? `${activeConv.agent_a_name} ↔ ${activeConv.agent_b_name}`
              : `${agent?.name || 'Agent'} · Conversation`}
          </span>
          <span className="font-mono text-[10px] text-zinc-500">
            {activeConv
              ? activeConv.phase === 'initial'
                ? 'Initial Exposure'
                : `Social Round ${activeConv.round_number}`
              : 'No conversations yet'}
          </span>
        </div>

        <select
          aria-label="Select agent conversation"
          value={activeConv?.id || ''}
          onChange={(e) => onSelectConv(e.target.value)}
          className="rounded border border-zinc-800 bg-[#09090b] px-2.5 py-1 font-mono text-[11px] text-zinc-300 focus:border-zinc-600 focus:outline-none max-w-[220px]"
        >
          {!conversations.length ? (
            <option value="">No conversations</option>
          ) : (
            conversations.map((c) => (
              <option key={c.id} value={c.id}>
                {c.label}
              </option>
            ))
          )}
        </select>
      </div>

      <div className="p-4 sm:p-5 space-y-4 max-h-[340px] overflow-y-auto thin-scroll">
        {!activeConv ? (
          <p className="font-mono text-xs text-zinc-500">
            No conversations yet for {agent?.name || 'this agent'}. Begin the simulation first.
          </p>
        ) : (
          <>
            {activeConv.turns.map((t) => {
              const isSelectedSpeaker = t.speaker_id === agent?.id;
              const speakerAgent = agentMap[t.speaker_id];
              const tone = getSpeakerTone(speakerAgent, favorabilityThreshold);
              return (
                <div key={t.turn_index} className={`pl-3.5 border-l-2 ${tone.border}`}>
                  <div className="flex items-center justify-between gap-2 mb-0.5">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className={`text-xs font-medium truncate ${tone.name}`}>
                        {t.speaker_name}
                      </span>
                      {isSelectedSpeaker && (
                        <span className="font-mono text-[9px] uppercase tracking-wider px-1.5 py-0.5 rounded bg-zinc-800 text-zinc-400">
                          Selected
                        </span>
                      )}
                      {speakerAgent && (
                        <span className="font-mono text-[10px] text-zinc-500 tabular-nums">
                          {speakerAgent.favorability}%
                        </span>
                      )}
                    </div>
                    <span className="font-mono text-[10px] text-zinc-600 shrink-0">
                      Turn {t.turn_index}
                    </span>
                  </div>
                  <p className="text-xs sm:text-sm text-zinc-300 leading-relaxed">{t.content}</p>
                </div>
              );
            })}

            {agent && activeConv.summaries?.[agent.id] && (
              <div className="pt-3 mt-3 border-t border-zinc-800/80">
                <span className="block font-mono text-[10px] uppercase tracking-wider text-zinc-500 mb-1">
                  {agent.name} Memory Impression
                </span>
                <p className="text-xs text-zinc-400 leading-relaxed">
                  {activeConv.summaries[agent.id]}
                </p>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
