import React, { useMemo } from 'react';
import { computeSimulationAnalytics } from './analytics';
import KpiStrip from './KpiStrip';
import TrajectoryChart from './TrajectoryChart';
import ScoreDistributionChart from './ScoreDistributionChart';
import MatchBreakdownCard from './MatchBreakdownCard';
import PersonalityTable from './PersonalityTable';
import HomophilyTable from './HomophilyTable';
import BehavioralMeasurements from './BehavioralMeasurements';

export default function AnalyticsView({
  agents,
  agentMap,
  rounds,
  tallyHistory,
  advAName = 'In Favor',
  advBName = 'Opposed',
  opinionA = '',
  opinionB = '',
  majorityThreshold = 51,
  favorabilityThreshold = 80,
}) {
  const tagA = advAName === 'In Favor' ? 'In Favor' : `${advAName}`;
  const tagB = advBName === 'Opposed' ? 'Opposed' : `${advBName}`;

  const history = useMemo(
    () =>
      tallyHistory.map((h) => ({
        ...h,
        mean_favorability: h.neutral_avg_favorability ?? h.avg_favorability ?? null,
      })),
    [tallyHistory]
  );

  const stats = useMemo(
    () => computeSimulationAnalytics({ agents, agentMap, rounds, favorabilityThreshold }),
    [agents, agentMap, rounds, favorabilityThreshold]
  );

  const latestTally = history[history.length - 1] || { in_favor: 1, opposed: 1, undecided: 98 };
  const neutralCount = stats.summary.neutralCount;

  return (
    <div className="space-y-5">
      {/* Compact Side A / Side B Thesis & Mechanics Reference */}
      <div className="rounded-md border border-zinc-800 bg-[#111114] px-4 py-3 space-y-2.5">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <div className="flex items-start gap-2.5 min-w-0">
            <span className="shrink-0 mt-0.5 px-1.5 py-0.5 rounded bg-sky-500/15 border border-sky-500/30 font-mono text-[10px] font-medium text-sky-300">
              A
            </span>
            <div className="min-w-0">
              <div className="font-mono text-xs text-sky-400 font-medium truncate">{advAName}</div>
              {opinionA && <p className="text-xs text-zinc-400 line-clamp-2 mt-0.5">{opinionA}</p>}
            </div>
          </div>
          <div className="flex items-start gap-2.5 min-w-0">
            <span className="shrink-0 mt-0.5 px-1.5 py-0.5 rounded bg-amber-500/15 border border-amber-500/30 font-mono text-[10px] font-medium text-amber-300">
              B
            </span>
            <div className="min-w-0">
              <div className="font-mono text-xs text-amber-400 font-medium truncate">{advBName}</div>
              {opinionB && <p className="text-xs text-zinc-400 line-clamp-2 mt-0.5">{opinionB}</p>}
            </div>
          </div>
        </div>
      </div>

      <KpiStrip
        latestTally={latestTally}
        tagA={tagA}
        tagB={tagB}
        majorityThreshold={majorityThreshold}
        stats={stats}
      />

      <TrajectoryChart
        history={history}
        tagA={tagA}
        tagB={tagB}
        majorityThreshold={majorityThreshold}
        favorabilityThreshold={favorabilityThreshold}
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <ScoreDistributionChart
          distribution={stats.favorabilityDistribution}
          stanceBreakdown={stats.stanceBreakdown}
          neutralCount={neutralCount}
          favorabilityThreshold={favorabilityThreshold}
        />
        <MatchBreakdownCard breakdown={stats.matchTypeBreakdown} />
      </div>

      <PersonalityTable traitScores={stats.traitScores} neutralCount={neutralCount} />

      <HomophilyTable
        traitPairings={stats.traitPairings}
        nonRandomNeutralChoices={stats.nonRandomNeutralChoices}
      />

      <BehavioralMeasurements stats={stats} />
    </div>
  );
}
