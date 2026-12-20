import { formatNetWorth } from '../../lib/formatters';

export function buildSystemPrompt(sim, agent) {
  if (!sim || !agent) return '';
  const p = agent.personality;
  const thresh = sim.favorability_threshold ?? sim.config?.favorability_threshold ?? 80;
  const opposeThresh = 100 - thresh;
  const roleBlock =
    agent.role === 'advocate_a'
      ? `Role: Dedicated Advocate in Favor (100% Favorability).\nConstraint: Position is fixed at 100%; never concede. Persuade neutral agents to reach ${thresh}%+ favorability.`
      : agent.role === 'advocate_b'
      ? `Role: Dedicated Advocate Opposed (0% Favorability).\nConstraint: Position is fixed at 0%; never concede. Persuade neutral agents to reach ${opposeThresh}% or lower favorability.`
      : 'Role: Initially Neutral Participant.\nBehavior: Engage according to your Big Five profile and conversation memories.';

  const memLines = agent.memory.recent_impressions.length
    ? agent.memory.recent_impressions
        .map(
          (m) =>
            `- [${m.phase === 'initial' ? 'Initial' : 'Round ' + m.round_number} w/ ${m.partner_name}]: ${m.summary}`
        )
        .join('\n')
    : '- None yet.';

  return [
    `You are ${agent.name}.`,
    `Topic: ${sim.topic}`,
    `In Favor (100%): ${sim.opinion_a}`,
    `Opposed (0%): ${sim.opinion_b}`,
    '',
    `Big Five: A=${p.agreeableness}, C=${p.conscientiousness}, O=${p.openness}, E=${p.extraversion}, N=${p.neuroticism}`,
    `Demographics: Age=${agent.age ?? '—'}, Education=${agent.education_level ?? '—'}, Net Worth=${formatNetWorth(agent.net_worth)}`,
    roleBlock,
    '',
    `Current Stance: ${agent.current_stance}`,
    `Current Favorability: ${agent.favorability}% (0% = fully opposed, 50% = neutral, 100% = fully in favor)`,
    '',
    'Memory of Prior Conversations:',
    agent.memory.consolidated_summary ? `Consolidated: ${agent.memory.consolidated_summary}` : '',
    memLines,
  ]
    .filter(Boolean)
    .join('\n');
}
