import { TRAIT_KEYS, PRESETS } from '../../lib/constants';
import { buildSystemPrompt } from './promptBuilder';

const FIRST_NAMES = [
  'Maya', 'Liam', 'Nora', 'Ethan', 'Sora', 'Caleb', 'Amina', 'Owen', 'Hana', 'Julian',
  'Tessa', 'Mateo', 'Priya', 'Lucas', 'Elena', 'Noah', 'Zara', 'Miles', 'Chloe', 'Devon',
  'Rina', 'Soren', 'Kira', 'Arthur', 'Yuki', 'Samir', 'Freya', 'Theo', 'Nadia', 'Gideon',
];

const LAST_NAMES = [
  'Lin', 'Mercer', 'Patel', 'Kowalski', 'Okafor', 'Chen', 'Vargas', 'Sato', 'Bennett', 'Alvarez',
  'Kim', 'Novak', 'Haddad', 'Brooks', 'Iyer', 'Morales', 'Cho', 'Lindqvist', 'Diaz', 'Reyes',
];

function generateOpposingAdvocates(topic) {
  const normalized = topic.trim().toLowerCase();
  const presetMatch = Object.values(PRESETS).find((p) => p.topic.trim().toLowerCase() === normalized);
  if (presetMatch) {
    return {
      advAName: presetMatch.advAName,
      opinionA: presetMatch.opinionA,
      advBName: presetMatch.advBName,
      opinionB: presetMatch.opinionB,
    };
  }
  return {
    advAName: 'Proponent',
    opinionA: `Strongly in favor: Supports the proposition "${topic.trim()}" and argues its benefits outweigh the trade-offs.`,
    advBName: 'Opponent',
    opinionB: `Strongly opposed: Rejects the proposition "${topic.trim()}" and argues its risks and costs outweigh the benefits.`,
  };
}

function createRng(seed) {
  let s = (Number(seed) || 42) >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffle(arr, rng) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export function matchAgents(agentIds, preferences, rng) {
  const rankLookup = {};
  agentIds.forEach((id) => {
    rankLookup[id] = {};
    (preferences[id] || []).forEach((t, idx) => {
      rankLookup[id][t] = idx;
    });
  });

  const matched = new Set();
  const pairs = [];

  // Stage 1: Mutual top-k preferences prioritized by combined rank
  const mutual = [];
  agentIds.forEach((u) => {
    (preferences[u] || []).forEach((v) => {
      if (u < v && rankLookup[v]?.[u] !== undefined) {
        mutual.push({ score: rankLookup[u][v] + rankLookup[v][u], tie: rng(), u, v });
      }
    });
  });
  mutual.sort((a, b) => a.score - b.score || a.tie - b.tie);
  mutual.forEach(({ u, v }) => {
    if (!matched.has(u) && !matched.has(v)) {
      matched.add(u);
      matched.add(v);
      pairs.push({ agent_a_id: u, agent_b_id: v, match_type: 'mutual_preference' });
    }
  });

  // Stage 2: Unilateral preference proposals
  shuffle(agentIds.filter((id) => !matched.has(id)), rng).forEach((u) => {
    if (matched.has(u)) return;
    const v = (preferences[u] || []).find((cand) => !matched.has(cand) && cand !== u);
    if (v) {
      matched.add(u);
      matched.add(v);
      pairs.push({ agent_a_id: u, agent_b_id: v, match_type: 'unilateral_preference' });
    }
  });

  // Stage 3: Random fallback
  const leftover = shuffle(agentIds.filter((id) => !matched.has(id)), rng);
  for (let i = 0; i < leftover.length; i += 2) {
    pairs.push({ agent_a_id: leftover[i], agent_b_id: leftover[i + 1], match_type: 'random_fallback' });
  }
  return pairs;
}

const AGE_BRACKETS = [
  { lo: 18, hi: 24, weight: 0.24 },
  { lo: 25, hi: 34, weight: 0.14 },
  { lo: 35, hi: 44, weight: 0.13 },
  { lo: 45, hi: 54, weight: 0.12 },
  { lo: 55, hi: 64, weight: 0.12 },
  { lo: 65, hi: 80, weight: 0.25 },
];

function allocateCounts(total, weights) {
  const raw = weights.map((w) => total * w);
  const floors = raw.map((x) => Math.floor(x));
  let remainder = total - floors.reduce((s, x) => s + x, 0);
  const order = weights
    .map((_, i) => i)
    .sort((a, b) => raw[b] - floors[b] - (raw[a] - floors[a]));
  for (let i = 0; i < remainder; i++) {
    floors[order[i]] += 1;
  }
  return floors;
}

function generateDemographics(count, rng) {
  // 1. Ages (18-80)
  const ageCounts = allocateCounts(count, AGE_BRACKETS.map((b) => b.weight));
  let ages = [];
  AGE_BRACKETS.forEach((b, idx) => {
    for (let k = 0; k < ageCounts[idx]; k++) {
      ages.push(b.lo + Math.floor(rng() * (b.hi - b.lo + 1)));
    }
  });
  ages = shuffle(ages, rng);

  // 2. Education levels conditioned on age
  const educations = Array(count).fill('Graduated High School');
  const idx22to23 = shuffle(
    ages.map((a, i) => (a >= 22 && a <= 23 ? i : -1)).filter((i) => i >= 0),
    rng
  );
  const b22to23 = allocateCounts(idx22to23.length, [0.35, 0.65])[0];
  idx22to23.slice(0, b22to23).forEach((i) => {
    educations[i] = "Bachelor's Degree";
  });

  const idx24Plus = shuffle(
    ages.map((a, i) => (a >= 24 ? i : -1)).filter((i) => i >= 0),
    rng
  );
  const [g24, b24] = allocateCounts(idx24Plus.length, [0.10, 0.35, 0.55]);
  idx24Plus.slice(0, g24).forEach((i) => {
    educations[i] = 'Graduate Degree';
  });
  idx24Plus.slice(g24, g24 + b24).forEach((i) => {
    educations[i] = "Bachelor's Degree";
  });

  // 3. Net worth (-$500k to $10M) conditioned on age & education with exact target brackets
  const eduScoreMap = {
    'Graduated High School': 0.0,
    "Bachelor's Degree": 0.5,
    'Graduate Degree': 1.0,
  };
  const propensities = ages.map(
    (age, i) => 0.45 * ((age - 18) / 62) + 0.25 * eduScoreMap[educations[i]] + 0.30 * rng()
  );
  const ranked = ages.map((_, i) => i).sort((a, b) => propensities[a] - propensities[b]);
  const [cNeg, cLow, cMid, cHigh] = allocateCounts(count, [0.05, 0.50, 0.35, 0.10]);
  const netWorths = Array(count).fill(0);

  const fillBracket = (indices, lo, hi) => {
    const n = Math.max(indices.length, 1);
    indices.forEach((agentIdx, pos) => {
      const t = (pos + rng()) / n;
      const val = Math.round((lo + t * (hi - lo)) / 1000) * 1000;
      netWorths[agentIdx] = Math.max(lo, Math.min(hi, val));
    });
  };

  let cursor = 0;
  fillBracket(ranked.slice(cursor, cursor + cNeg), -500000, -1000);
  cursor += cNeg;
  fillBracket(ranked.slice(cursor, cursor + cLow), 0, 300000);
  cursor += cLow;
  fillBracket(ranked.slice(cursor, cursor + cMid), 301000, 3000000);
  cursor += cMid;
  fillBracket(ranked.slice(cursor, cursor + cHigh), 3001000, 10000000);

  return ages.map((age, i) => ({
    age,
    education_level: educations[i],
    net_worth: netWorths[i],
  }));
}

function computeTally(agents, threshold = 80) {
  const opposeThreshold = 100 - threshold;
  let inFavor = 0, opposed = 0, undecided = 0, sumFav = 0;
  let neutralSumFav = 0, neutralCount = 0;
  agents.forEach((a) => {
    sumFav += a.favorability;
    if (a.role === 'neutral') {
      neutralSumFav += a.favorability;
      neutralCount += 1;
    }
    if (a.favorability >= threshold) inFavor++;
    else if (a.favorability <= opposeThreshold) opposed++;
    else undecided++;
  });
  return {
    in_favor: inFavor,
    opposed,
    undecided,
    avg_favorability: +(sumFav / (agents.length || 1)).toFixed(2),
    neutral_avg_favorability: +(neutralSumFav / (neutralCount || 1)).toFixed(2),
  };
}

export function createMockBackend() {
  const store = {
    sim: null,
    agents: [],
    agentMap: {},
    rounds: [],
    conversations: {},
    tallyHistory: [],
    rng: createRng(42),
  };

  function runConversationPair(sim, a, b, phase, roundNumber) {
    const rng = store.rng;
    const convId = `conv_${phase === 'initial' ? 'init' : 'r' + roundNumber}_${a.id}_${b.id}`;
    const turns = [
      {
        turn_index: 1,
        speaker_id: a.id,
        speaker_name: a.name,
        content:
          a.role === 'advocate_a'
            ? `I strongly advocate for Opinion A: ${sim.opinion_a} What concerns you most about moving in that direction?`
            : a.role === 'advocate_b'
            ? `I stand firmly behind Opinion B: ${sim.opinion_b} Why take on unnecessary disruption?`
            : `Right now my stance is: ${a.current_stance} How are you weighing the trade-offs, ${b.name}?`,
      },
      {
        turn_index: 2,
        speaker_id: b.id,
        speaker_name: b.name,
        content:
          b.role === 'advocate_a'
            ? `Looking at the long-term impact, ${a.name}, Opinion A addresses the root issue directly instead of delaying it.`
            : b.role === 'advocate_b'
            ? `From a practical standpoint, ${a.name}, Opinion B avoids harsh unintended effects on people who rely on the current system.`
            : `I see your angle, ${a.name}. Given my current view (${b.favorability}% in favor), I'm testing which side holds up best in practice.`,
      },
      {
        turn_index: 3,
        speaker_id: a.id,
        speaker_name: a.name,
        content:
          a.personality.openness === 'high'
            ? `That's a fair challenge, ${b.name}. I'm weighing both the structural upside and the transition costs you raised.`
            : `I hear you, ${b.name}, though I need strong concrete evidence before shifting away from my current leaning.`,
      },
      {
        turn_index: 4,
        speaker_id: b.id,
        speaker_name: b.name,
        content:
          b.personality.agreeableness === 'high'
            ? `Appreciated, ${a.name}. Talking this through sharpened where our priorities overlap and where we still differ.`
            : `Good exchange, ${a.name}. We'll see how the rest of the group evaluates these trade-offs.`,
      },
    ];

    const updateOne = (self, partner) => {
      self.conversation_count += 1;
      if (phase === 'social') self.social_rounds_completed += 1;

      const summary = `Spoke with ${partner.name} (${partner.favorability}% in favor). ${
        partner.role !== 'neutral' ? 'Made a forceful case for their fixed stance.' : 'Compared trade-offs and impressions.'
      }`;

      self.memory.recent_impressions.push({
        conversation_id: convId,
        partner_id: partner.id,
        partner_name: partner.name,
        phase,
        round_number: roundNumber,
        summary,
      });
      if (self.memory.recent_impressions.length > 10) {
        const overflow = self.memory.recent_impressions.shift();
        self.memory.consolidated_summary = self.memory.consolidated_summary
          ? `${self.memory.consolidated_summary} Also noted talk with ${overflow.partner_name}.`.slice(-240)
          : `Earlier conversations included ${overflow.partner_name}.`;
      }

      if (!self.opinion_locked) {
        const prevFav = self.favorability;
        const openBoost = self.personality.openness === 'high' ? 0.55 : 0.3;
        const agreeBoost = self.personality.agreeableness === 'high' ? 0.25 : 0.1;
        const step = (openBoost + agreeBoost) * (partner.role !== 'neutral' ? 1.35 : 0.9);
        const openLean = self.personality.openness === 'high' ? 2.2 : -1.5;

        const nextFav = Math.round(
          Math.max(0, Math.min(100, prevFav + (partner.favorability - prevFav) * 0.25 * step + (rng() - 0.48) * 11 + openLean))
        );
        if ((prevFav > 50 && nextFav < 50) || (prevFav < 50 && nextFav > 50)) {
          self.opinion_flips = (self.opinion_flips || 0) + 1;
        }
        self.favorability = nextFav;

        const thresh = sim.favorability_threshold || 80;
        const opposeThresh = 100 - thresh;
        if (nextFav >= thresh) self.current_stance = `Strongly in favor (${nextFav}%) after talking with ${partner.name}.`;
        else if (nextFav <= opposeThresh) self.current_stance = `Strongly opposed (${nextFav}%) after talking with ${partner.name}.`;
        else if (nextFav > 50) self.current_stance = `Leaning in favor (${nextFav}%).`;
        else if (nextFav < 50) self.current_stance = `Leaning opposed (${nextFav}%).`;
        else self.current_stance = `Still undecided (${nextFav}%).`;
      }
      return summary;
    };

    const conv = {
      id: convId,
      phase,
      round_number: roundNumber,
      agent_a_id: a.id,
      agent_b_id: b.id,
      agent_a_name: a.name,
      agent_b_name: b.name,
      turns,
      summaries: { [a.id]: updateOne(a, b), [b.id]: updateOne(b, a) },
    };
    store.conversations[convId] = conv;
    return conv;
  }

  return {
    mode: 'mock',
    getSnapshot() {
      return {
        sim: store.sim ? { ...store.sim, tally: store.sim.tally ? { ...store.sim.tally } : store.sim.tally } : null,
        agents: store.agents.slice(),
        agentMap: { ...store.agentMap },
        rounds: store.rounds.slice(),
        conversations: { ...store.conversations },
        tallyHistory: store.tallyHistory.slice(),
      };
    },
    getSystemPrompt: buildSystemPrompt,
    subscribeEvents() {
      return () => {};
    },

    async createSimulation({ topic, favorabilityThreshold = 80, seed = null }) {
      const resolvedSeed =
        seed !== null && seed !== undefined && seed !== '' && Number.isFinite(Number(seed))
          ? Math.trunc(Number(seed))
          : Math.floor(Math.random() * 2147483647) + 1;
      const clampedThreshold = Math.max(60, Math.min(100, Math.round(Number(favorabilityThreshold) || 80)));
      const { advAName, opinionA, advBName, opinionB } = generateOpposingAdvocates(topic);

      store.rng = createRng(resolvedSeed);
      const rng = store.rng;
      store.agents = [];
      store.agentMap = {};
      store.rounds = [];
      store.conversations = {};
      store.tallyHistory = [];

      const demographics = generateDemographics(100, rng);

      store.agents.push(
        {
          id: 'agent_001', name: advAName, role: 'advocate_a', opinion_locked: true,
          personality: { agreeableness: 'low', conscientiousness: 'high', openness: 'high', extraversion: 'high', neuroticism: 'low' },
          ...demographics[0],
          current_stance: opinionA, favorability: 100,
          conversation_count: 0, social_rounds_completed: 0, opinion_flips: 0,
          memory: { consolidated_summary: '', recent_impressions: [] },
        },
        {
          id: 'agent_002', name: advBName, role: 'advocate_b', opinion_locked: true,
          personality: { agreeableness: 'low', conscientiousness: 'high', openness: 'low', extraversion: 'high', neuroticism: 'low' },
          ...demographics[1],
          current_stance: opinionB, favorability: 0,
          conversation_count: 0, social_rounds_completed: 0, opinion_flips: 0,
          memory: { consolidated_summary: '', recent_impressions: [] },
        }
      );

      for (let i = 3; i <= 100; i++) {
        const personality = {};
        TRAIT_KEYS.forEach((k) => { personality[k] = rng() >= 0.5 ? 'high' : 'low'; });
        store.agents.push({
          id: `agent_${String(i).padStart(3, '0')}`,
          name: `${FIRST_NAMES[(i * 7) % FIRST_NAMES.length]} ${LAST_NAMES[(i * 11) % LAST_NAMES.length]}`,
          role: 'neutral',
          opinion_locked: false,
          personality,
          ...demographics[i - 1],
          current_stance: 'Neutral and undecided on the topic.',
          favorability: 50,
          conversation_count: 0,
          social_rounds_completed: 0,
          opinion_flips: 0,
          memory: { consolidated_summary: '', recent_impressions: [] },
        });
      }
      store.agents.forEach((a) => { store.agentMap[a.id] = a; });

      const tally = computeTally(store.agents, clampedThreshold);
      store.sim = {
        id: `sim_${Math.floor(rng() * 1e6).toString(16)}`,
        topic, opinion_a: opinionA, opinion_b: opinionB,
        phase: 'created', status: 'created',
        round_number: 0, max_social_rounds: 100,
        majority_threshold: 51, majority_hold_rounds: 20,
        majority_leader: null, majority_streak: 0,
        favorability_threshold: clampedThreshold,
        random_seed: resolvedSeed,
        tally, termination_reason: null, total_conversations: 0,
      };
      store.tallyHistory.push({ label: 'Start', ...tally });
      return store;
    },

    async step() {
      const sim = store.sim;
      if (!sim || sim.status === 'completed') return { executed: 'none', snapshot: store };
      const rng = store.rng;

      if (sim.phase === 'created') {
        const advA = store.agentMap['agent_001'];
        const advB = store.agentMap['agent_002'];
        const matches = [];
        store.agents.filter((a) => a.role === 'neutral').forEach((n) => {
          const cA = runConversationPair(sim, advA, n, 'initial', 0);
          matches.push({ agent_a_id: advA.id, agent_b_id: n.id, match_type: 'initial_exposure', conversation_id: cA.id });
          const cB = runConversationPair(sim, advB, n, 'initial', 0);
          matches.push({ agent_a_id: advB.id, agent_b_id: n.id, match_type: 'initial_exposure', conversation_id: cB.id });
        });
        sim.total_conversations += matches.length;
        sim.tally = computeTally(store.agents, sim.favorability_threshold);
        store.tallyHistory.push({ label: 'Init', ...sim.tally });
        store.rounds.push({ round_number: 0, label: 'Initial Phase (196 talks)', matches, tally: sim.tally });

        sim.phase = 'social_rounds';
        sim.status = 'running';
        return { executed: 'initial_phase', snapshot: store };
      }

      const nextRound = sim.round_number + 1;
      const preferences = {};
      store.agents.forEach((agent) => {
        const scored = store.agents
          .filter((o) => o.id !== agent.id)
          .map((o) => {
            let affinity = rng() * 3;
            const favThresh = sim.favorability_threshold || 80;
            const oppThresh = 100 - favThresh;
            if (agent.role === 'advocate_a') affinity += o.favorability >= 35 && o.favorability < favThresh ? 5 : 0;
            else if (agent.role === 'advocate_b') affinity += o.favorability > oppThresh && o.favorability <= 65 ? 5 : 0;
            else {
              const dist = Math.abs(agent.favorability - o.favorability) / 10;
              affinity += agent.personality.openness === 'high' ? dist * 0.45 : (10 - dist) * 0.45;
            }
            return { id: o.id, affinity };
          })
          .sort((x, y) => y.affinity - x.affinity);
        preferences[agent.id] = scored.slice(0, 5).map((x) => x.id);
      });

      const matches = matchAgents(store.agents.map((a) => a.id), preferences, rng);
      matches.forEach((pair) => {
        const conv = runConversationPair(sim, store.agentMap[pair.agent_a_id], store.agentMap[pair.agent_b_id], 'social', nextRound);
        pair.conversation_id = conv.id;
      });

      sim.round_number = nextRound;
      sim.total_conversations += matches.length;
      sim.tally = computeTally(store.agents, sim.favorability_threshold);
      store.tallyHistory.push({ label: `R${nextRound}`, ...sim.tally });
      store.rounds.push({ round_number: nextRound, label: `Round ${nextRound} (50 pairs)`, preferences, matches, tally: sim.tally });

      const leader =
        sim.tally.in_favor >= sim.majority_threshold
          ? 'majority_a'
          : sim.tally.opposed >= sim.majority_threshold
          ? 'majority_b'
          : null;
      if (leader === null) {
        sim.majority_leader = null;
        sim.majority_streak = 0;
      } else if (leader === sim.majority_leader) {
        sim.majority_streak += 1;
      } else {
        sim.majority_leader = leader;
        sim.majority_streak = 1;
      }

      if (sim.majority_leader !== null && sim.majority_streak >= sim.majority_hold_rounds) {
        sim.phase = sim.status = 'completed';
        sim.termination_reason = sim.majority_leader;
      } else if (sim.round_number >= sim.max_social_rounds) {
        sim.phase = sim.status = 'completed';
        sim.termination_reason = 'max_social_rounds';
      }
      return { executed: 'social_round', snapshot: store };
    },
  };
}
