export function getNodeFillColor(favorability, favThreshold = 80) {
  const opposeThreshold = 100 - favThreshold;
  if (favorability >= favThreshold) return '#38bdf8';
  if (favorability <= opposeThreshold) return '#f59e0b';
  if (favorability > 50) return '#0369a1';
  if (favorability < 50) return '#b45309';
  return '#52525b';
}

export function getFavorabilityTextClass(favorability, favThreshold = 80) {
  const opposeThreshold = 100 - favThreshold;
  if (favorability >= favThreshold) return 'text-sky-400';
  if (favorability <= opposeThreshold) return 'text-amber-400';
  if (favorability > 50) return 'text-sky-300/80';
  if (favorability < 50) return 'text-amber-300/80';
  return 'text-zinc-400';
}

export function getSpeakerTone(speakerAgent, favThreshold = 80) {
  if (!speakerAgent) return { border: 'border-zinc-700', name: 'text-zinc-200' };
  const fav = speakerAgent.favorability;
  const opposeThreshold = 100 - favThreshold;
  if (fav >= favThreshold) return { border: 'border-sky-400/80', name: 'text-sky-400' };
  if (fav <= opposeThreshold) return { border: 'border-amber-400/80', name: 'text-amber-400' };
  if (fav > 50) return { border: 'border-sky-700/80', name: 'text-sky-300' };
  if (fav < 50) return { border: 'border-amber-700/80', name: 'text-amber-300' };
  return { border: 'border-zinc-700', name: 'text-zinc-200' };
}
