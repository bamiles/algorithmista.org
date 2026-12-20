import React, { useEffect, useMemo, useRef, useState } from 'react';
import { EDGE_MODES } from '../../lib/constants';
import { getNodeFillColor } from '../../lib/stanceTheme';
import SegmentedControl from '../../components/SegmentedControl';

const EDGE_MODE_OPTIONS = EDGE_MODES.map((m) => ({ value: m.id, label: m.label }));

export default function NetworkCanvas({
  agents,
  agentMap,
  rounds,
  selectedAgentId,
  onSelectAgent,
  roundNumber,
  maxSocialRounds,
  favorabilityThreshold = 80,
}) {
  const canvasRef = useRef(null);
  const positionsRef = useRef({});
  const [edgeMode, setEdgeMode] = useState('all');
  const [hoveredId, setHoveredId] = useState(null);
  const [drawnEdges, setDrawnEdges] = useState(0);
  const [tooltip, setTooltip] = useState({ visible: false, text: '', x: 0, y: 0 });
  const [sizeTick, setSizeTick] = useState(0);

  const opposeThreshold = 100 - favorabilityThreshold;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(() => setSizeTick((n) => n + 1));
    ro.observe(canvas);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !agents.length) return;
    const rect = canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return;

    const dpr = window.devicePixelRatio || 1;
    const width = rect.width;
    const height = rect.height;
    if (canvas.width !== Math.round(width * dpr) || canvas.height !== Math.round(height * dpr)) {
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
    }

    const ctx = canvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, width, height);

    const padX = Math.max(38, width * 0.08);
    const cx = width / 2;
    const cy = height / 2;
    const radius = Math.max(40, Math.min((width - padX * 2) * 0.34, height * 0.41));

    const positions = {};
    const advA = agentMap['agent_001'];
    const advB = agentMap['agent_002'];
    const neutrals = agents.filter((a) => a.role === 'neutral');
    if (advA) positions[advA.id] = { x: padX, y: cy, r: 12, agent: advA };
    if (advB) positions[advB.id] = { x: width - padX, y: cy, r: 12, agent: advB };
    neutrals.forEach((agent, idx) => {
      const angle = -Math.PI / 2 + (2 * Math.PI * idx) / (neutrals.length || 1);
      positions[agent.id] = {
        x: cx + radius * Math.cos(angle),
        y: cy + radius * Math.sin(angle),
        r: 4,
        agent,
      };
    });
    positionsRef.current = positions;

    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(39, 39, 42, 0.55)';
    ctx.lineWidth = 1;
    ctx.stroke();

    const latestIdx = rounds.length - 1;
    let drawn = 0;

    const strokeEdge = (pair, isLatest) => {
      const pA = positions[pair.agent_a_id];
      const pB = positions[pair.agent_b_id];
      if (!pA || !pB) return;
      const sel = pair.agent_a_id === selectedAgentId || pair.agent_b_id === selectedAgentId;
      const isA = pair.agent_a_id === 'agent_001' || pair.agent_b_id === 'agent_001';
      const isB = pair.agent_a_id === 'agent_002' || pair.agent_b_id === 'agent_002';

      ctx.beginPath();
      ctx.moveTo(pA.x, pA.y);
      ctx.lineTo(pB.x, pB.y);
      if (isLatest) {
        ctx.strokeStyle = sel
          ? '#f4f4f5'
          : isA
          ? 'rgba(56, 189, 248, 0.35)'
          : isB
          ? 'rgba(245, 158, 11, 0.35)'
          : 'rgba(212, 212, 216, 0.32)';
        ctx.lineWidth = sel ? 1.6 : 1;
      } else if (sel) {
        ctx.strokeStyle = isA
          ? 'rgba(56, 189, 248, 0.55)'
          : isB
          ? 'rgba(245, 158, 11, 0.55)'
          : 'rgba(228, 228, 231, 0.45)';
        ctx.lineWidth = 1;
      } else {
        ctx.strokeStyle = isA
          ? 'rgba(56, 189, 248, 0.08)'
          : isB
          ? 'rgba(245, 158, 11, 0.08)'
          : 'rgba(161, 161, 170, 0.07)';
        ctx.lineWidth = 0.75;
      }
      ctx.stroke();
      drawn++;
    };

    if (edgeMode === 'all' || edgeMode === 'selected') {
      rounds.forEach((r, rIdx) => {
        if (rIdx === latestIdx && edgeMode === 'all') return;
        r.matches.forEach((pair) => {
          const sel = pair.agent_a_id === selectedAgentId || pair.agent_b_id === selectedAgentId;
          if (edgeMode === 'selected' && !sel) return;
          strokeEdge(pair, rIdx === latestIdx);
        });
      });
    }
    if (latestIdx >= 0 && (edgeMode === 'all' || edgeMode === 'current')) {
      rounds[latestIdx].matches.forEach((pair) => strokeEdge(pair, true));
    }
    setDrawnEdges(drawn);

    Object.entries(positions).forEach(([id, node]) => {
      const isSel = id === selectedAgentId;
      const isHov = id === hoveredId;
      const isAdv = node.agent.opinion_locked;
      const r = isAdv ? node.r : isSel || isHov ? 6 : node.r;

      ctx.beginPath();
      ctx.arc(node.x, node.y, r, 0, Math.PI * 2);
      ctx.fillStyle = getNodeFillColor(node.agent.favorability, favorabilityThreshold);
      ctx.fill();

      if (isSel || isHov) {
        ctx.lineWidth = isSel ? 2 : 1.25;
        ctx.strokeStyle = '#f4f4f5';
        ctx.stroke();
      } else if (isAdv) {
        ctx.lineWidth = 1.5;
        ctx.strokeStyle = '#09090b';
        ctx.stroke();
      }

      if (isAdv) {
        ctx.fillStyle = '#09090b';
        ctx.font = '600 11px "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(node.agent.role === 'advocate_a' ? 'A' : 'B', node.x, node.y + 0.5);

        ctx.fillStyle = '#a1a1aa';
        ctx.font = '500 10px "JetBrains Mono", monospace';
        ctx.fillText(node.agent.role === 'advocate_a' ? 'ADV A' : 'ADV B', node.x, node.y + 22);
      }
    });
  }, [agents, agentMap, rounds, selectedAgentId, hoveredId, edgeMode, sizeTick, favorabilityThreshold]);

  const findNearestNode = (clientX, clientY) => {
    const rect = canvasRef.current.getBoundingClientRect();
    const x = clientX - rect.left;
    const y = clientY - rect.top;
    let bestId = null;
    let bestDist = Infinity;
    Object.entries(positionsRef.current).forEach(([id, n]) => {
      const dist = Math.hypot(x - n.x, y - n.y);
      if (dist <= (n.agent.opinion_locked ? 18 : 11) && dist < bestDist) {
        bestDist = dist;
        bestId = id;
      }
    });
    return { id: bestId, x, y, rect };
  };

  const handleMouseMove = (e) => {
    const hit = findNearestNode(e.clientX, e.clientY);
    if (hit.id !== hoveredId) setHoveredId(hit.id);
    if (hit.id) {
      const a = agentMap[hit.id];
      if (!a) return;
      setTooltip({
        visible: true,
        text: `${a.name} · ${a.favorability}% favor · ${a.conversation_count} talks`,
        x: Math.min(hit.rect.width - 210, Math.max(8, hit.x + 12)),
        y: Math.max(8, hit.y - 32),
      });
    } else {
      setTooltip((t) => (t.visible ? { ...t, visible: false } : t));
    }
  };

  const handleMouseLeave = () => {
    setHoveredId(null);
    setTooltip((t) => ({ ...t, visible: false }));
  };

  const handleClick = (e) => {
    const hit = findNearestNode(e.clientX, e.clientY);
    if (hit.id) onSelectAgent(hit.id);
  };

  const quickJumpOptions = useMemo(() => {
    const neutrals = agents.filter((a) => a.role === 'neutral');
    const topFlip = neutrals.slice().sort((a, b) => (b.opinion_flips || 0) - (a.opinion_flips || 0))[0];
    const topFavor = neutrals.slice().sort((a, b) => b.favorability - a.favorability)[0];
    const topOppose = neutrals.slice().sort((a, b) => a.favorability - b.favorability)[0];
    return { topFlip, topFavor, topOppose };
  }, [agents]);

  return (
    <div className="rounded-md border border-zinc-800 bg-[#111114] p-4 sm:p-5 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-3">
          <span className="font-mono text-xs uppercase tracking-wider text-zinc-400">
            Conversation Network
          </span>
          <span className="font-mono text-xs text-zinc-500 tabular-nums">
            Round <span className="text-zinc-100">{roundNumber}</span>
            <span className="text-zinc-600">/{maxSocialRounds}</span>
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="Jump to agent"
            value={selectedAgentId || ''}
            onChange={(e) => {
              const raw = e.target.value;
              if (!raw) return;
              onSelectAgent(raw.startsWith('jump:') ? raw.slice(5) : raw);
            }}
            className="rounded border border-zinc-800 bg-[#09090b] px-2 py-1 font-mono text-[10px] text-zinc-300 focus:border-zinc-600 focus:outline-none max-w-[175px]"
          >
            <optgroup label="Quick Access">
              {quickJumpOptions.topFlip && (quickJumpOptions.topFlip.opinion_flips || 0) > 0 && (
                <option value={`jump:${quickJumpOptions.topFlip.id}`}>
                  Most Flips: {quickJumpOptions.topFlip.name} ({quickJumpOptions.topFlip.opinion_flips})
                </option>
              )}
              {quickJumpOptions.topFavor && (
                <option value={`jump:${quickJumpOptions.topFavor.id}`}>
                  Most In Favor: {quickJumpOptions.topFavor.name} ({quickJumpOptions.topFavor.favorability}%)
                </option>
              )}
              {quickJumpOptions.topOppose && (
                <option value={`jump:${quickJumpOptions.topOppose.id}`}>
                  Most Opposed: {quickJumpOptions.topOppose.name} ({quickJumpOptions.topOppose.favorability}%)
                </option>
              )}
            </optgroup>
            <optgroup label="Agents">
              {agents.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.name} · {a.favorability}%
                </option>
              ))}
            </optgroup>
          </select>

          <SegmentedControl
            options={EDGE_MODE_OPTIONS}
            value={edgeMode}
            onChange={setEdgeMode}
          />
        </div>
      </div>

      <div className="relative h-[340px] sm:h-[380px] w-full rounded border border-zinc-800/80 bg-[#09090b] overflow-hidden">
        <canvas
          ref={canvasRef}
          onMouseMove={handleMouseMove}
          onMouseLeave={handleMouseLeave}
          onClick={handleClick}
          className="block w-full h-full cursor-pointer"
        />
        {tooltip.visible && (
          <div
            style={{ left: tooltip.x, top: tooltip.y }}
            className="pointer-events-none absolute z-20 px-2.5 py-1.5 rounded bg-zinc-900/95 border border-zinc-700 font-mono text-[11px] text-zinc-200 shadow-lg whitespace-nowrap"
          >
            {tooltip.text}
          </div>
        )}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-[10px] text-zinc-500">
        <div className="flex flex-wrap items-center gap-3">
          <span className="inline-flex items-center gap-1">
            <span className="w-2 h-2 rounded-full bg-sky-400" />
            In Favor (≥{favorabilityThreshold}%)
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="w-2 h-2 rounded-full bg-sky-700" />
            Lean Favor
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="w-2 h-2 rounded-full bg-zinc-600" />
            Neutral (50%)
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="w-2 h-2 rounded-full bg-amber-700" />
            Lean Opposed
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="w-2 h-2 rounded-full bg-amber-400" />
            Opposed (≤{opposeThreshold}%)
          </span>
        </div>
        <span className="text-zinc-600">
          {drawnEdges} edge{drawnEdges === 1 ? '' : 's'}
        </span>
      </div>
    </div>
  );
}
