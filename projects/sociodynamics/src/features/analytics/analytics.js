import { TRAIT_KEYS } from '../../lib/constants';

const FAVORABILITY_BUCKETS = [
  { key: 'b_0_10', label: '0–10%', detail: '0–10% (Strongly Opposed)', min: 0, max: 10, tone: 'b_strong' },
  { key: 'b_11_20', label: '11–20%', detail: '11–20% (Strongly Opposed)', min: 11, max: 20, tone: 'b_strong' },
  { key: 'b_21_30', label: '21–30%', detail: '21–30% (Moderately Opposed)', min: 21, max: 30, tone: 'b_mod' },
  { key: 'b_31_40', label: '31–40%', detail: '31–40% (Moderately Opposed)', min: 31, max: 40, tone: 'b_mod' },
  { key: 'b_41_49', label: '41–49%', detail: '41–49% (Slightly Opposed)', min: 41, max: 49, tone: 'b_slight' },
  { key: 'b_50', label: '50%', detail: '50% (Neutral)', min: 50, max: 50, tone: 'even' },
  { key: 'b_51_59', label: '51–59%', detail: '51–59% (Slightly In Favor)', min: 51, max: 59, tone: 'a_slight' },
  { key: 'b_60_69', label: '60–69%', detail: '60–69% (Moderately In Favor)', min: 60, max: 69, tone: 'a_mod' },
  { key: 'b_70_79', label: '70–79%', detail: '70–79% (Moderately In Favor)', min: 70, max: 79, tone: 'a_mod' },
  { key: 'b_80_89', label: '80–89%', detail: '80–89% (Strongly In Favor)', min: 80, max: 89, tone: 'a_strong' },
  { key: 'b_90_100', label: '90–100%', detail: '90–100% (Strongly In Favor)', min: 90, max: 100, tone: 'a_strong' },
];

/**
 * Pure analytics computations for all Simulation Analytics views.
 * Restricted consistently to the 98 initially-neutral agents for behavioral,
 * personality, and opinion metrics so the 2 locked advocates do not skew cohorts.
 */
export function computeSimulationAnalytics({ agents, agentMap, rounds, favorabilityThreshold = 80 }) {
  const neutrals = agents.filter((a) => a.role === 'neutral');
  const opposeThreshold = 100 - favorabilityThreshold;

  const avgFavorability = (arr) =>
    arr.length ? arr.reduce((s, x) => s + x.favorability, 0) / arr.length : null;
  const avgTrait = (arr, key) =>
    arr.length ? arr.reduce((s, x) => s + (x.personality[key] === 'high' ? 1 : 0), 0) / arr.length : null;
  const avgMetric = (arr, getter) =>
    arr.length ? arr.reduce((s, x) => s + getter(x), 0) / arr.length : null;

  // 1. Big Five: Low vs High average favorability (98 initially-neutral agents)
  const traitBaseRates = {};
  const traitScores = TRAIT_KEYS.map((key) => {
    const lows = neutrals.filter((a) => a.personality[key] === 'low');
    const highs = neutrals.filter((a) => a.personality[key] === 'high');
    const baseHighPct = neutrals.length ? (highs.length / neutrals.length) * 100 : 50;
    const baseLowPct = 100 - baseHighPct;
    traitBaseRates[key] = {
      lowCount: lows.length,
      highCount: highs.length,
      baseLowPct,
      baseHighPct,
    };
    return {
      key,
      lowCount: lows.length,
      highCount: highs.length,
      lowAvgFav: avgFavorability(lows),
      highAvgFav: avgFavorability(highs),
    };
  });

  // 2. Directed preference choices between neutral agents per trait
  // 3. Random fallback match counts per neutral agent
  // 4. Distinct social-round partner counts per neutral agent (excludes mandatory Initial Phase exposure)
  const pairingCounts = {};
  TRAIT_KEYS.forEach((k) => {
    pairingCounts[k] = { lowToLow: 0, lowToHigh: 0, highToLow: 0, highToHigh: 0 };
  });
  const distinctPartners = {};
  const sharedTraitSums = {};
  const sharedTraitCounts = {};
  neutrals.forEach((a) => {
    distinctPartners[a.id] = new Set();
    sharedTraitSums[a.id] = 0;
    sharedTraitCounts[a.id] = 0;
  });

  const countSharedTraits = (a, b) =>
    TRAIT_KEYS.reduce((acc, k) => acc + (a.personality[k] === b.personality[k] ? 1 : 0), 0);

  const recordSharedPreference = (chooser, target) => {
    if (!chooser || !target || chooser.role !== 'neutral') return;
    sharedTraitSums[chooser.id] = (sharedTraitSums[chooser.id] || 0) + countSharedTraits(chooser, target);
    sharedTraitCounts[chooser.id] = (sharedTraitCounts[chooser.id] || 0) + 1;
  };

  const recordDirectedChoice = (chooser, target) => {
    TRAIT_KEYS.forEach((k) => {
      const c = pairingCounts[k];
      const chooserHigh = chooser.personality[k] === 'high';
      const targetHigh = target.personality[k] === 'high';
      if (!chooserHigh && !targetHigh) c.lowToLow += 1;
      else if (!chooserHigh && targetHigh) c.lowToHigh += 1;
      else if (chooserHigh && !targetHigh) c.highToLow += 1;
      else c.highToHigh += 1;
    });
  };

  let nonRandomNeutralPairs = 0;
  let nonRandomNeutralChoices = 0;
  let mutualCount = 0;
  let unilateralCount = 0;
  let randomPairCount = 0;

  rounds.forEach((r) => {
    const isInitialRound = r.round_number === 0;
    const hasRoundPrefs = !isInitialRound && r.preferences && Object.keys(r.preferences).length > 0;
    if (hasRoundPrefs) {
      neutrals.forEach((chooser) => {
        const prefIds = r.preferences[chooser.id];
        if (!Array.isArray(prefIds)) return;
        prefIds.forEach((targetId) => {
          recordSharedPreference(chooser, agentMap[targetId]);
        });
      });
    }

    r.matches.forEach((m) => {
      const a = agentMap[m.agent_a_id];
      const b = agentMap[m.agent_b_id];
      if (!a || !b) return;

      const isSocialMatch = !isInitialRound && m.match_type !== 'initial_exposure';
      if (isSocialMatch) {
        if (a.role === 'neutral') distinctPartners[a.id]?.add(b.id);
        if (b.role === 'neutral') distinctPartners[b.id]?.add(a.id);
      }

      if (m.match_type === 'mutual_preference') {
        mutualCount += 1;
        if (!hasRoundPrefs && isSocialMatch) {
          recordSharedPreference(a, b);
          recordSharedPreference(b, a);
        }
      } else if (m.match_type === 'unilateral_preference') {
        unilateralCount += 1;
        if (!hasRoundPrefs && isSocialMatch) {
          recordSharedPreference(a, b);
        }
      } else if (m.match_type === 'random_fallback') {
        randomPairCount += 1;
      }

      if (a.role === 'neutral' && b.role === 'neutral') {
        if (m.match_type === 'mutual_preference') {
          nonRandomNeutralPairs += 1;
          nonRandomNeutralChoices += 2;
          recordDirectedChoice(a, b);
          recordDirectedChoice(b, a);
        } else if (m.match_type === 'unilateral_preference') {
          nonRandomNeutralPairs += 1;
          nonRandomNeutralChoices += 1;
          // In stage-2 unilateral matching, agent_a_id is the proposer who selected agent_b_id
          recordDirectedChoice(a, b);
        }
      }
    });
  });

  const traitPairings = TRAIT_KEYS.map((key) => {
    const c = pairingCounts[key];
    const base = traitBaseRates[key];
    const lowTot = c.lowToLow + c.lowToHigh;
    const highTot = c.highToLow + c.highToHigh;
    const sameCount = c.lowToLow + c.highToHigh;
    const diffCount = c.lowToHigh + c.highToLow;
    const totalChoices = sameCount + diffCount;
    const samePct = totalChoices ? (sameCount / totalChoices) * 100 : null;
    const diffPct = totalChoices ? (diffCount / totalChoices) * 100 : null;

    // Expected same-trait selection rate under uniform random partner choice among neutrals
    const n = neutrals.length;
    const expectedSamePct =
      n > 1 && totalChoices > 0
        ? ((lowTot * Math.max(0, base.lowCount - 1) + highTot * Math.max(0, base.highCount - 1)) /
            (totalChoices * (n - 1))) *
          100
        : ((base.baseLowPct / 100) ** 2 + (base.baseHighPct / 100) ** 2) * 100;

    const sameTraitBias = samePct !== null ? samePct - expectedSamePct : null;

    return {
      key,
      lowCount: base.lowCount,
      highCount: base.highCount,
      sameCount,
      diffCount,
      totalChoices,
      samePct,
      diffPct,
      expectedSamePct,
      sameTraitBias,
    };
  });

  const socialRoundsRun = rounds.some((r) => r.round_number > 0);
  const hasAnyConversations = rounds.length > 0;

  // Average shared traits with preferred partners per neutral agent across all social rounds
  const avgSharedTraits = {};
  neutrals.forEach((a) => {
    const cnt = sharedTraitCounts[a.id] || 0;
    avgSharedTraits[a.id] = cnt > 0 ? sharedTraitSums[a.id] / cnt : null;
  });

  // Direct Cause -> Effect trait averages (fixed trait -> emergent behavior)
  const highOpenNeutrals = neutrals.filter((a) => a.personality.openness === 'high');
  const lowOpenNeutrals = neutrals.filter((a) => a.personality.openness === 'low');
  const highAgreeNeutrals = neutrals.filter((a) => a.personality.agreeableness === 'high');
  const lowAgreeNeutrals = neutrals.filter((a) => a.personality.agreeableness === 'low');

  const highOpenWithPrefs = highOpenNeutrals.filter((a) => avgSharedTraits[a.id] !== null);
  const lowOpenWithPrefs = lowOpenNeutrals.filter((a) => avgSharedTraits[a.id] !== null);

  const directTraitBehaviors = {
    highOpenAvgSharedTraits: highOpenWithPrefs.length
      ? avgMetric(highOpenWithPrefs, (a) => avgSharedTraits[a.id])
      : null,
    lowOpenAvgSharedTraits: lowOpenWithPrefs.length
      ? avgMetric(lowOpenWithPrefs, (a) => avgSharedTraits[a.id])
      : null,
    highOpenAvgPartners: socialRoundsRun
      ? avgMetric(highOpenNeutrals, (a) => distinctPartners[a.id]?.size || 0)
      : null,
    lowOpenAvgPartners: socialRoundsRun
      ? avgMetric(lowOpenNeutrals, (a) => distinctPartners[a.id]?.size || 0)
      : null,
    highAgreeAvgFlips: hasAnyConversations
      ? avgMetric(highAgreeNeutrals, (a) => a.opinion_flips || 0)
      : null,
    lowAgreeAvgFlips: hasAnyConversations
      ? avgMetric(lowAgreeNeutrals, (a) => a.opinion_flips || 0)
      : null,
  };

  // 6. Favorability distribution (0-100%) for 98 neutrals
  const favorabilityDistribution = FAVORABILITY_BUCKETS.map((b) => ({ ...b, count: 0 }));
  let undecidedLeanFavor = 0;
  let undecidedEven = 0;
  let undecidedLeanOpposed = 0;

  neutrals.forEach((a) => {
    const fav = Math.round(a.favorability);
    const bucket = favorabilityDistribution.find((b) => fav >= b.min && fav <= b.max);
    if (bucket) bucket.count += 1;

    if (fav < favorabilityThreshold && fav > opposeThreshold) {
      if (fav > 50) undecidedLeanFavor += 1;
      else if (fav < 50) undecidedLeanOpposed += 1;
      else undecidedEven += 1;
    }
  });

  const stanceBreakdown = {
    neutralCount: neutrals.length,
    undecidedLeanFavor,
    undecidedEven,
    undecidedLeanOpposed,
  };

  // 7. Social match type breakdown
  const socialPairTotal = mutualCount + unilateralCount + randomPairCount;
  const matchTypeBreakdown = {
    mutual: mutualCount,
    unilateral: unilateralCount,
    random: randomPairCount,
    total: socialPairTotal,
    mutualPct: socialPairTotal ? (mutualCount / socialPairTotal) * 100 : 0,
    unilateralPct: socialPairTotal ? (unilateralCount / socialPairTotal) * 100 : 0,
    randomPct: socialPairTotal ? (randomPairCount / socialPairTotal) * 100 : 0,
    preferenceMatchPct: socialPairTotal ? ((mutualCount + unilateralCount) / socialPairTotal) * 100 : null,
  };

  // 8. Neutral population KPI summary & trait baselines (excl. 2 locked advocates)
  const totalFlips = neutrals.reduce((s, a) => s + (a.opinion_flips || 0), 0);
  const summary = {
    neutralCount: neutrals.length,
    avgFavorability: avgFavorability(agents),
    neutralAvgFavorability: avgFavorability(neutrals),
    totalFlips,
    avgFlipsPerNeutral: neutrals.length ? totalFlips / neutrals.length : 0,
    popHighOpenness: avgTrait(neutrals, 'openness'),
    popHighAgree: avgTrait(neutrals, 'agreeableness'),
  };

  // 9. Adaptive top/bottom quartile cohorts over the 98 neutral agents
  const qSize = Math.max(1, Math.floor(neutrals.length * 0.25));

  const neutralsWithPrefs = neutrals.filter((a) => avgSharedTraits[a.id] !== null);
  const bySharedDesc = neutralsWithPrefs
    .slice()
    .sort((a, b) => avgSharedTraits[b.id] - avgSharedTraits[a.id]);
  const sharedQSize = Math.max(1, Math.floor(bySharedDesc.length * 0.25));
  const highSharedQ = bySharedDesc.length > 0 ? bySharedDesc.slice(0, sharedQSize) : [];
  const lowSharedQ = bySharedDesc.length > 0 ? bySharedDesc.slice(-sharedQSize) : [];
  const highSharedMin = highSharedQ.length
    ? Math.min(...highSharedQ.map((a) => avgSharedTraits[a.id]))
    : null;
  const lowSharedMax = lowSharedQ.length
    ? Math.max(...lowSharedQ.map((a) => avgSharedTraits[a.id]))
    : null;

  const byPartnersDesc = neutrals
    .slice()
    .sort((a, b) => (distinctPartners[b.id]?.size || 0) - (distinctPartners[a.id]?.size || 0));
  const maxPartners = byPartnersDesc.length ? distinctPartners[byPartnersDesc[0].id]?.size || 0 : 0;
  const highPartnersQ = maxPartners > 0 ? byPartnersDesc.slice(0, qSize) : [];
  const lowPartnersQ = maxPartners > 0 ? byPartnersDesc.slice(-qSize) : [];
  const highPartnersMin = highPartnersQ.length
    ? Math.min(...highPartnersQ.map((a) => distinctPartners[a.id]?.size || 0))
    : null;
  const lowPartnersMax = lowPartnersQ.length
    ? Math.max(...lowPartnersQ.map((a) => distinctPartners[a.id]?.size || 0))
    : null;

  const byFlipsDesc = neutrals.slice().sort((a, b) => (b.opinion_flips || 0) - (a.opinion_flips || 0));
  const maxFlips = byFlipsDesc.length ? byFlipsDesc[0].opinion_flips || 0 : 0;
  const highFlipsQ = maxFlips > 0 ? byFlipsDesc.slice(0, qSize).filter((a) => (a.opinion_flips || 0) > 0) : [];
  const lowFlipsQ = maxFlips > 0 ? byFlipsDesc.slice(-qSize) : [];
  const highFlipsMin = highFlipsQ.length ? Math.min(...highFlipsQ.map((a) => a.opinion_flips || 0)) : null;
  const lowFlipsMax = lowFlipsQ.length ? Math.max(...lowFlipsQ.map((a) => a.opinion_flips || 0)) : null;

  const quartileComparisons = {
    opennessBySimilarity: {
      highLabel:
        highSharedMin !== null
          ? `Top 25% No. Shared Traits (≥ ${highSharedMin.toFixed(2)})`
          : 'Top 25% No. Shared Traits',
      lowLabel:
        lowSharedMax !== null
          ? `Bot 25% No. Shared Traits (≤ ${lowSharedMax.toFixed(2)})`
          : 'Bot 25% No. Shared Traits',
      highCount: highSharedQ.length,
      highOpenness: avgTrait(highSharedQ, 'openness'),
      lowCount: lowSharedQ.length,
      lowOpenness: avgTrait(lowSharedQ, 'openness'),
    },
    opennessByDiversity: {
      highLabel: highPartnersMin !== null ? `Top 25% in No. Partners (≥ ${highPartnersMin})` : 'Top 25% in No. Partners',
      lowLabel: lowPartnersMax !== null ? `Bottom 25% in No. Partners (≤ ${lowPartnersMax})` : 'Bottom 25% in No. Partners',
      highCount: highPartnersQ.length,
      highOpenness: avgTrait(highPartnersQ, 'openness'),
      lowCount: lowPartnersQ.length,
      lowOpenness: avgTrait(lowPartnersQ, 'openness'),
    },
    agreeablenessByFlips: {
      highLabel: highFlipsMin !== null ? `Top 25% in No. Flips (≥ ${highFlipsMin})` : 'Top 25% in No. Flips',
      lowLabel: lowFlipsMax !== null ? `Bottom 25% in No. Flips (≤ ${lowFlipsMax})` : 'Bottom 25% in No. Flips',
      highCount: highFlipsQ.length,
      highAgree: avgTrait(highFlipsQ, 'agreeableness'),
      lowCount: lowFlipsQ.length,
      lowAgree: avgTrait(lowFlipsQ, 'agreeableness'),
    },
  };

  return {
    traitScores,
    traitPairings,
    nonRandomNeutralPairs,
    nonRandomNeutralChoices,
    directTraitBehaviors,
    favorabilityDistribution,
    stanceBreakdown,
    matchTypeBreakdown,
    summary,
    quartileComparisons,
  };
}

/**
 * Formats final-round simulation analytics into a structured object for JSON export.
 */
export function buildExportAnalytics({ agents, agentMap, rounds, favorabilityThreshold = 80 }) {
  const stats = computeSimulationAnalytics({ agents, agentMap, rounds, favorabilityThreshold });
  const roundTo = (v, decimals = 2) =>
    v === null || v === undefined || !Number.isFinite(v) ? null : Number(v.toFixed(decimals));
  const pctFromRatio = (ratio) => (ratio === null || ratio === undefined ? null : roundTo(ratio * 100, 2));

  const neutralCount = stats.summary.neutralCount;
  const m = stats.matchTypeBreakdown;
  const simQ = stats.quartileComparisons.opennessBySimilarity;
  const divQ = stats.quartileComparisons.opennessByDiversity;
  const flipQ = stats.quartileComparisons.agreeablenessByFlips;
  const dtb = stats.directTraitBehaviors;
  const popOpen = stats.summary.popHighOpenness;
  const popAgree = stats.summary.popHighAgree;

  const bigFiveBreakdown = {};
  stats.traitScores.forEach((t) => {
    bigFiveBreakdown[t.key] = {
      low_n: t.lowCount,
      high_n: t.highCount,
      score_mean_low: roundTo(t.lowAvgFav, 2),
      score_mean_high: roundTo(t.highAvgFav, 2),
    };
  });

  const whoTheyChose = {};
  stats.traitPairings.forEach((p) => {
    whoTheyChose[p.key] = {
      same_percentage: roundTo(p.samePct, 2),
      different_percentage: roundTo(p.diffPct, 2),
      baseline_same_percentage: roundTo(p.expectedSamePct, 2),
      baseline_different_percentage:
        p.expectedSamePct !== null && p.expectedSamePct !== undefined
          ? roundTo(100 - p.expectedSamePct, 2)
          : null,
      same_count: p.sameCount,
      different_count: p.diffCount,
      total_choices: p.totalChoices,
    };
  });

  return {
    score_distribution: {
      neutral_count: neutralCount,
      buckets: stats.favorabilityDistribution.map((b) => ({
        key: b.key,
        label: b.label,
        detail: b.detail,
        min: b.min,
        max: b.max,
        count: b.count,
        percentage: neutralCount ? roundTo((b.count / neutralCount) * 100, 2) : 0,
      })),
    },
    how_they_matched: {
      total: m.total,
      mutual: { count: m.mutual, percentage: roundTo(m.mutualPct, 2) },
      unilateral: { count: m.unilateral, percentage: roundTo(m.unilateralPct, 2) },
      random: { count: m.random, percentage: roundTo(m.randomPct, 2) },
      preference_matched_percentage: roundTo(m.preferenceMatchPct, 2),
    },
    big_five_personality_breakdown: bigFiveBreakdown,
    who_they_chose: whoTheyChose,
    partner_similarity_and_openness: {
      top_25_pct_high_openness_percentage: pctFromRatio(simQ.highOpenness),
      top_25_pct_n: simQ.highCount,
      bottom_25_pct_high_openness_percentage: pctFromRatio(simQ.lowOpenness),
      bottom_25_pct_n: simQ.lowCount,
      baseline_high_openness_percentage: pctFromRatio(popOpen),
      baseline_low_openness_percentage: pctFromRatio(popOpen !== null ? 1 - popOpen : null),
      avg_shared_traits_high_openness: roundTo(dtb.highOpenAvgSharedTraits, 2),
      avg_shared_traits_low_openness: roundTo(dtb.lowOpenAvgSharedTraits, 2),
    },
    partner_breadth_and_openness: {
      top_25_pct_high_openness_percentage: pctFromRatio(divQ.highOpenness),
      top_25_pct_n: divQ.highCount,
      bottom_25_pct_high_openness_percentage: pctFromRatio(divQ.lowOpenness),
      bottom_25_pct_n: divQ.lowCount,
      baseline_high_openness_percentage: pctFromRatio(popOpen),
      baseline_low_openness_percentage: pctFromRatio(popOpen !== null ? 1 - popOpen : null),
      avg_partners_high_openness: roundTo(dtb.highOpenAvgPartners, 2),
      avg_partners_low_openness: roundTo(dtb.lowOpenAvgPartners, 2),
    },
    flip_flopping_and_agreeableness: {
      top_25_pct_high_agreeableness_percentage: pctFromRatio(flipQ.highAgree),
      top_25_pct_n: flipQ.highCount,
      bottom_25_pct_high_agreeableness_percentage: pctFromRatio(flipQ.lowAgree),
      bottom_25_pct_n: flipQ.lowCount,
      baseline_high_agreeableness_percentage: pctFromRatio(popAgree),
      baseline_low_agreeableness_percentage: pctFromRatio(popAgree !== null ? 1 - popAgree : null),
      avg_flips_high_agreeableness: roundTo(dtb.highAgreeAvgFlips, 2),
      avg_flips_low_agreeableness: roundTo(dtb.lowAgreeAvgFlips, 2),
    },
  };
}
