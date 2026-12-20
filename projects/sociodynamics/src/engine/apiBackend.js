import { buildSystemPrompt } from './promptBuilder';

/**
 * FastAPI HTTP + SSE client implementing the same contract as `createMockBackend()`.
 * Connects to `/api/v1/simulations` (via Vite dev proxy or explicit `baseUrl`).
 */
export function createApiBackend(baseUrl = '') {
  const apiBase = baseUrl.replace(/\/$/, '');
  const store = {
    sim: null,
    agents: [],
    agentMap: {},
    rounds: [],
    conversations: {},
    tallyHistory: [],
  };
  const flipTracker = {}; // agent_id -> { prevFav, flips }
  let syncInFlight = false;

  async function request(path, options = {}) {
    const res = await fetch(`${apiBase}${path}`, {
      headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
      ...options,
    });
    if (!res.ok) {
      const detail = await res.text();
      throw new Error(`FastAPI ${res.status}: ${detail}`);
    }
    return res.json();
  }

  function normalizeSim(rawSim, totalConversations = 0) {
    return {
      ...rawSim,
      max_social_rounds: rawSim.config?.max_social_rounds ?? rawSim.max_social_rounds ?? 100,
      majority_threshold: rawSim.config?.majority_threshold ?? rawSim.majority_threshold ?? 51,
      majority_hold_rounds: rawSim.config?.majority_hold_rounds ?? rawSim.majority_hold_rounds ?? 20,
      favorability_threshold: rawSim.config?.favorability_threshold ?? rawSim.favorability_threshold ?? 80,
      majority_leader: rawSim.majority_leader ?? null,
      majority_streak: rawSim.majority_streak ?? 0,
      total_conversations: totalConversations,
    };
  }

  function hydrateAgents(rawAgents) {
    const agents = rawAgents.map((a) => {
      const prev = flipTracker[a.id];
      if (prev) {
        if (
          !a.opinion_locked &&
          ((prev.prevFav > 50 && a.favorability < 50) || (prev.prevFav < 50 && a.favorability > 50))
        ) {
          prev.flips += 1;
        }
        prev.prevFav = a.favorability;
      } else {
        flipTracker[a.id] = { prevFav: a.favorability, flips: 0 };
      }
      return { ...a, opinion_flips: flipTracker[a.id].flips };
    });
    store.agents = agents;
    store.agentMap = Object.fromEntries(agents.map((a) => [a.id, a]));
  }

  async function syncFromServer(simId, labelForHistory) {
    const [rawSim, rawAgents, rawRounds, rawConvs] = await Promise.all([
      request(`/api/v1/simulations/${simId}`),
      request(`/api/v1/simulations/${simId}/agents`),
      request(`/api/v1/simulations/${simId}/rounds`),
      request(`/api/v1/simulations/${simId}/conversations`),
    ]);

    hydrateAgents(rawAgents);

    // Hydrate conversations with agent names for transcript display
    const convMap = {};
    rawConvs.forEach((c) => {
      convMap[c.id] = {
        ...c,
        agent_a_name: store.agentMap[c.agent_a_id]?.name || c.agent_a_id,
        agent_b_name: store.agentMap[c.agent_b_id]?.name || c.agent_b_id,
      };
    });
    store.conversations = convMap;

    // Build rounds array (index 0 = initial phase conversations if present, followed by social rounds)
    const initConvs = rawConvs.filter((c) => c.phase === 'initial');
    const rounds = [];
    if (initConvs.length) {
      rounds.push({
        round_number: 0,
        label: `Initial Phase (${initConvs.length} talks)`,
        matches: initConvs.map((c) => ({
          agent_a_id: c.agent_a_id,
          agent_b_id: c.agent_b_id,
          match_type: 'initial_exposure',
          conversation_id: c.id,
        })),
        tally: rawSim.tally,
      });
    }
    rawRounds.forEach((r) => {
      rounds.push({
        round_number: r.round_number,
        label: `Round ${r.round_number} (${r.matches.length} pairs)`,
        preferences: r.preferences || {},
        matches: r.matches,
        tally: r.tally,
      });
    });

    // Include any in-progress social round conversations not yet finalized into a RoundRecord
    const savedSocialRoundNums = new Set(rawRounds.map((r) => r.round_number));
    const inProgressSocialByRound = {};
    rawConvs.forEach((c) => {
      if (c.phase === 'social' && !savedSocialRoundNums.has(c.round_number)) {
        if (!inProgressSocialByRound[c.round_number]) {
          inProgressSocialByRound[c.round_number] = [];
        }
        inProgressSocialByRound[c.round_number].push(c);
      }
    });
    Object.keys(inProgressSocialByRound)
      .map(Number)
      .sort((a, b) => a - b)
      .forEach((roundNum) => {
        const convsForRound = inProgressSocialByRound[roundNum];
        rounds.push({
          round_number: roundNum,
          label: `Round ${roundNum} (${convsForRound.length} pairs · in progress)`,
          preferences: {},
          matches: convsForRound.map((c) => ({
            agent_a_id: c.agent_a_id,
            agent_b_id: c.agent_b_id,
            match_type: 'in_progress',
            conversation_id: c.id,
          })),
          tally: rawSim.tally,
        });
      });

    store.rounds = rounds;

    // Compute live tally from hydrated agents so mid-phase updates reflect completed talks immediately
    const totalCount = store.agents.length || 1;
    const neutrals = store.agents.filter((a) => a.role === 'neutral');
    const neutralCount = neutrals.length || 1;
    const favThresh = rawSim.config?.favorability_threshold ?? rawSim.favorability_threshold ?? 80;
    const oppThresh = 100 - favThresh;
    const liveInFavor = store.agents.filter((a) => a.favorability >= favThresh).length;
    const liveOpposed = store.agents.filter((a) => a.favorability <= oppThresh).length;
    const liveUndecided = store.agents.length - liveInFavor - liveOpposed;
    const computedAvgFav = +(store.agents.reduce((s, a) => s + a.favorability, 0) / totalCount).toFixed(2);
    const computedNeutralAvgFav = +(neutrals.reduce((s, a) => s + a.favorability, 0) / neutralCount).toFixed(2);

    const enrichedTally = {
      ...rawSim.tally,
      in_favor: liveInFavor,
      opposed: liveOpposed,
      undecided: liveUndecided,
      avg_favorability: computedAvgFav,
      neutral_avg_favorability: computedNeutralAvgFav,
    };

    store.sim = normalizeSim({ ...rawSim, tally: enrichedTally }, rawConvs.length);

    if (labelForHistory) {
      store.tallyHistory.push({ label: labelForHistory, ...store.sim.tally });
    }
    return store;
  }

  return {
    mode: 'fastapi',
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

    async createSimulation({ topic, favorabilityThreshold = 80, seed = null }) {
      Object.keys(flipTracker).forEach((k) => delete flipTracker[k]);
      store.tallyHistory = [];

      const created = await request('/api/v1/simulations', {
        method: 'POST',
        body: JSON.stringify({
          topic,
          config: {
            total_agents: 100,
            majority_threshold: 51,
            majority_hold_rounds: 20,
            favorability_threshold: favorabilityThreshold,
            max_social_rounds: 100,
            preferences_per_round: 5,
            turns_per_conversation: 20,
            random_seed: seed,
          },
        }),
      });
      return syncFromServer(created.id, 'Start');
    },

    async sync() {
      if (!store.sim || syncInFlight) return store;
      syncInFlight = true;
      try {
        return await syncFromServer(store.sim.id, null);
      } finally {
        syncInFlight = false;
      }
    },

    async step() {
      if (!store.sim || store.sim.status === 'completed') {
        return { executed: 'none', snapshot: store };
      }
      const res = await request(`/api/v1/simulations/${store.sim.id}/step`, { method: 'POST' });
      const label =
        res.executed_phase === 'initial_phase'
          ? 'Init'
          : res.executed_phase === 'social_round'
          ? `R${res.round_number}`
          : null;
      await syncFromServer(store.sim.id, label);
      return { executed: res.executed_phase, snapshot: store };
    },

    async fetchCompiledSystemPrompt(agentId) {
      if (!store.sim) return '';
      const detail = await request(`/api/v1/simulations/${store.sim.id}/agents/${agentId}`);
      return detail.compiled_system_prompt;
    },

    subscribeEvents(onEvent) {
      if (!store.sim) return () => {};
      const es = new EventSource(`${apiBase}/api/v1/simulations/${store.sim.id}/events`);
      const handle = (type) => (ev) => {
        try {
          onEvent(type, JSON.parse(ev.data));
        } catch {
          onEvent(type, ev.data);
        }
      };
      ['phase_started', 'initial_phase_completed', 'round_completed', 'simulation_completed', 'simulation_failed'].forEach(
        (evt) => es.addEventListener(evt, handle(evt))
      );
      return () => es.close();
    },
  };
}
