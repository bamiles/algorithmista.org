export const TRAIT_KEYS = [
  'agreeableness',
  'conscientiousness',
  'openness',
  'extraversion',
  'neuroticism',
];

export const TRAIT_SHORT = {
  agreeableness: 'AGREE',
  conscientiousness: 'CONSC',
  openness: 'OPEN',
  extraversion: 'EXTRA',
  neuroticism: 'NEURO',
};

export const PRESETS = {
  cars: {
    label: 'Cars',
    topic: 'Should major cities ban private cars from their downtown cores?',
    advAName: 'Urban Planner',
    opinionA:
      'Yes — ban private cars downtown and reinvest street space into transit, cycling, and pedestrian corridors.',
    advBName: 'Commerce Advocate',
    opinionB:
      'No — preserve downtown vehicle access for deliveries, commuters, and small businesses, using targeted incentives instead.',
  },
  ai: {
    label: 'Open AI',
    topic: 'Should frontier AI models be required to be open-sourced by default?',
    advAName: 'Open-Science Lead',
    opinionA:
      'Yes — open weights accelerate independent safety auditing, reproducibility, and prevent concentration of power.',
    advBName: 'Safety Regulator',
    opinionB:
      'No — irreversible release of frontier weights creates unmitigated misuse risks that require staged access gates.',
  },
  workweek: {
    label: '4-Day Week',
    topic: 'Should a 4-day workweek become the standard across most industries?',
    advAName: 'Labor Researcher',
    opinionA:
      'Yes — shorter weeks reduce burnout, improve focus, and preserve output across knowledge and service roles.',
    advBName: 'Operations Director',
    opinionB:
      'No — shift-based and client-facing sectors face coverage gaps and rising unit costs under a universal 4-day mandate.',
  },
};

export const SPEEDS = [
  { label: '1x', ms: 650 },
  { label: '3x', ms: 220 },
  { label: 'Fast', ms: 40 },
];

export const EDGE_MODES = [
  { id: 'all', label: 'All Edges' },
  { id: 'current', label: 'Current Round' },
  { id: 'selected', label: 'Selected Agent' },
];
