import React, { useMemo, useState } from 'react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ReferenceLine,
} from 'recharts';
import SegmentedControl from '../../components/SegmentedControl';

const CHART_MODE_OPTIONS = [
  { value: 'majority', label: 'Tally' },
  { value: 'mean', label: 'Mean Score' },
];

function TrajectoryTooltip({ active, payload, label, mode, tagA, tagB, history, favThreshold }) {
  if (!active || !payload?.length) return null;
  const row = payload[0]?.payload;
  if (!row) return null;
  const idx = history.findIndex((h) => h.label === row.label);
  const prev = idx > 0 ? history[idx - 1] : null;
  const opposeThresh = 100 - favThreshold;

  const formatStepDelta = (curr, prior, decimals = 0, suffix = '') => {
    if (prior === null || prior === undefined || curr === null || curr === undefined) return null;
    const d = curr - prior;
    if (Math.abs(d) < (decimals ? 0.05 : 0.5)) {
      return <span className="text-zinc-600 ml-1.5">±0</span>;
    }
    const txt = `${d > 0 ? '+' : ''}${decimals ? d.toFixed(decimals) : Math.round(d)}${suffix}`;
    return <span className={`ml-1.5 ${d > 0 ? 'text-zinc-300' : 'text-zinc-500'}`}>{txt}</span>;
  };

  return (
    <div className="rounded border border-zinc-700 bg-zinc-950/95 px-3 py-2.5 shadow-xl font-mono text-[11px] space-y-1.5 min-w-[215px]">
      <div className="flex items-center justify-between gap-3 text-zinc-400 border-b border-zinc-800 pb-1">
        <span>{label}</span>
        <span className="text-[10px] text-zinc-500">
          {mode === 'majority' ? `≥${favThreshold}% / ≤${opposeThresh}%` : 'Mean Score %'}
        </span>
      </div>
      {mode === 'majority' ? (
        <>
          <div className="flex items-center justify-between gap-4">
            <span className="inline-flex items-center gap-1.5 text-sky-400 truncate max-w-[135px]">
              <span className="w-2 h-2 rounded-full bg-sky-400 shrink-0" />
              {tagA}
            </span>
            <span className="text-zinc-100 tabular-nums">
              {row.in_favor}
              {formatStepDelta(row.in_favor, prev?.in_favor)}
            </span>
          </div>
          <div className="flex items-center justify-between gap-4">
            <span className="inline-flex items-center gap-1.5 text-amber-400 truncate max-w-[135px]">
              <span className="w-2 h-2 rounded-full bg-amber-400 shrink-0" />
              {tagB}
            </span>
            <span className="text-zinc-100 tabular-nums">
              {row.opposed}
              {formatStepDelta(row.opposed, prev?.opposed)}
            </span>
          </div>
          <div className="flex items-center justify-between gap-4 pt-1 border-t border-zinc-800/80 text-zinc-400">
            <span>Undecided ({opposeThresh + 1}–{favThreshold - 1}%)</span>
            <span className="tabular-nums">
              {row.undecided}
              {formatStepDelta(row.undecided, prev?.undecided)}
            </span>
          </div>
        </>
      ) : (
        <div className="flex items-center justify-between gap-4">
          <span className="inline-flex items-center gap-1.5 text-sky-400">
            <span className="w-2 h-2 rounded-full bg-sky-400 shrink-0" />
            Mean Favorability
          </span>
          <span className="text-zinc-100 tabular-nums">
            {row.mean_favorability !== null && row.mean_favorability !== undefined
              ? `${row.mean_favorability.toFixed(1)}%`
              : '—'}
            {formatStepDelta(row.mean_favorability, prev?.mean_favorability, 1, ' pp')}
          </span>
        </div>
      )}
    </div>
  );
}

export default function TrajectoryChart({
  history,
  tagA,
  tagB,
  majorityThreshold,
  favorabilityThreshold,
}) {
  const [chartMode, setChartMode] = useState('majority'); // 'majority' | 'mean'
  const [showUndecided, setShowUndecided] = useState(false);

  const opposeThreshold = 100 - favorabilityThreshold;
  const hasMeanSeries = useMemo(
    () => history.some((h) => h.mean_favorability !== undefined && h.mean_favorability !== null),
    [history]
  );
  const effectiveChartMode = chartMode === 'mean' && hasMeanSeries ? 'mean' : 'majority';

  return (
    <div className="rounded-md border border-zinc-800 bg-[#111114] p-5 space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="font-mono text-xs uppercase tracking-wider text-zinc-300">
            {effectiveChartMode === 'majority' ? 'Tally History' : 'Mean Score History'}
          </h3>
          <p className="text-xs text-zinc-500 mt-0.5">
            {effectiveChartMode === 'majority'
              ? `Keeps track of the number of agents with score ≥${favorabilityThreshold}% (favoring ${tagA}) vs. score ≤${opposeThreshold}% (favoring ${tagB})`
              : 'Keeps track of mean favorability score across all 98 non-advocates'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {effectiveChartMode === 'majority' && (
            <button
              type="button"
              onClick={() => setShowUndecided((v) => !v)}
              className={`px-2 py-1 rounded border font-mono text-[10px] transition-colors cursor-pointer ${
                showUndecided
                  ? 'border-zinc-600 bg-zinc-800 text-zinc-200'
                  : 'border-zinc-800 bg-[#09090b] text-zinc-500 hover:text-zinc-300'
              }`}
            >
              {showUndecided ? 'Hide Undecided' : '+ Undecided'}
            </button>
          )}

          {hasMeanSeries && (
            <SegmentedControl
              options={CHART_MODE_OPTIONS}
              value={effectiveChartMode}
              onChange={setChartMode}
            />
          )}
        </div>
      </div>

      <div className="relative h-64 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={history} margin={{ top: 10, right: 14, left: -18, bottom: 0 }}>
            <defs>
              <linearGradient id="gradAdvA" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#38bdf8" stopOpacity={0.22} />
                <stop offset="100%" stopColor="#38bdf8" stopOpacity={0} />
              </linearGradient>
              <linearGradient id="gradAdvB" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#f59e0b" stopOpacity={0.22} />
                <stop offset="100%" stopColor="#f59e0b" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid stroke="#1f1f23" vertical={false} />
            <XAxis
              dataKey="label"
              minTickGap={22}
              tick={{ fill: '#71717a', fontSize: 10, fontFamily: 'monospace' }}
              stroke="#27272a"
            />
            <YAxis
              domain={[0, 100]}
              ticks={[0, 20, 50, 80, 100]}
              tickFormatter={(v) => (effectiveChartMode === 'mean' ? `${v}%` : v)}
              tick={{ fill: '#71717a', fontSize: 10, fontFamily: 'monospace' }}
              stroke="#27272a"
            />
            <Tooltip
              content={
                <TrajectoryTooltip
                  mode={effectiveChartMode}
                  tagA={tagA}
                  tagB={tagB}
                  history={history}
                  favThreshold={favorabilityThreshold}
                />
              }
            />
            {effectiveChartMode === 'majority' ? (
              <>
                <ReferenceLine
                  y={majorityThreshold}
                  stroke="#52525b"
                  strokeDasharray="5 5"
                  label={{
                    value: `Majority · ${majorityThreshold}`,
                    position: 'insideTopRight',
                    fill: '#a1a1aa',
                    fontSize: 10,
                    fontFamily: 'monospace',
                  }}
                />
                {showUndecided && (
                  <Area
                    type="monotone"
                    dataKey="undecided"
                    name="Undecided"
                    stroke="#71717a"
                    strokeWidth={1.5}
                    strokeDasharray="4 4"
                    fill="none"
                    dot={false}
                    isAnimationActive={false}
                  />
                )}
                <Area
                  type="monotone"
                  dataKey="in_favor"
                  name={tagA}
                  stroke="#38bdf8"
                  strokeWidth={2}
                  fill="url(#gradAdvA)"
                  dot={history.length <= 25 ? { r: 2.5, fill: '#38bdf8' } : false}
                  isAnimationActive={false}
                />
                <Area
                  type="monotone"
                  dataKey="opposed"
                  name={tagB}
                  stroke="#f59e0b"
                  strokeWidth={2}
                  fill="url(#gradAdvB)"
                  dot={history.length <= 25 ? { r: 2.5, fill: '#f59e0b' } : false}
                  isAnimationActive={false}
                />
              </>
            ) : (
              <>
                <ReferenceLine
                  y={favorabilityThreshold}
                  stroke="#0284c7"
                  strokeDasharray="4 4"
                  label={{
                    value: `In Favor (${favorabilityThreshold}%)`,
                    position: 'insideTopRight',
                    fill: '#38bdf8',
                    fontSize: 10,
                    fontFamily: 'monospace',
                  }}
                />
                <ReferenceLine y={50} stroke="#52525b" strokeDasharray="3 3" />
                <ReferenceLine
                  y={opposeThreshold}
                  stroke="#b45309"
                  strokeDasharray="4 4"
                  label={{
                    value: `Opposed (${opposeThreshold}%)`,
                    position: 'insideBottomRight',
                    fill: '#f59e0b',
                    fontSize: 10,
                    fontFamily: 'monospace',
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="mean_favorability"
                  name="Neutral Mean Favorability"
                  stroke="#38bdf8"
                  strokeWidth={2}
                  fill="url(#gradAdvA)"
                  dot={history.length <= 25 ? { r: 2.5, fill: '#38bdf8' } : false}
                  isAnimationActive={false}
                />
              </>
            )}
          </AreaChart>
        </ResponsiveContainer>

        {history.length <= 1 && (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
            <span className="rounded border border-zinc-800 bg-zinc-950/90 px-3 py-1.5 font-mono text-[11px] text-zinc-400">
              Begin simulation to plot round-by-round tally count
            </span>
          </div>
        )}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-zinc-800/60 font-mono text-[11px] text-zinc-400">
        <div className="flex flex-wrap items-center gap-4">
          {effectiveChartMode === 'majority' ? (
            <>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-0.5 bg-sky-400 rounded-full" />
                <span className="text-sky-400">{tagA} (≥{favorabilityThreshold}%)</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-0.5 bg-amber-400 rounded-full" />
                <span className="text-amber-400">{tagB} (≤{opposeThreshold}%)</span>
              </span>
              {showUndecided && (
                <span className="inline-flex items-center gap-1.5 text-zinc-500">
                  <span className="w-2.5 h-0.5 border-t border-dashed border-zinc-500" />
                  <span>Undecided ({opposeThreshold + 1}–{favorabilityThreshold - 1}%)</span>
                </span>
              )}
            </>
          ) : (
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-0.5 bg-sky-400 rounded-full" />
              <span className="text-sky-400">Mean Favorability (0–100%)</span>
            </span>
          )}
        </div>
        <span className="text-[10px] text-zinc-500">
          {history.length} snapshot{history.length === 1 ? '' : 's'}
        </span>
      </div>
    </div>
  );
}
