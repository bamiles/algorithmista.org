export function validateSimulationConfig({
  topic = '',
  requireTopic = false,
  favorabilityThreshold,
  seed,
}) {
  const trimmedTopic = String(topic ?? '').trim();
  if (requireTopic && !trimmedTopic) {
    return { error: 'Please enter a discussion topic.' };
  }

  const threshold = Math.round(Number(favorabilityThreshold));
  if (!Number.isFinite(threshold) || threshold < 60 || threshold > 100) {
    return { error: 'Score threshold must be between 60% and 100%.' };
  }

  const rawSeed = String(seed ?? '').trim();
  let parsedSeed = null;
  if (rawSeed !== '') {
    const n = Number(rawSeed);
    if (!Number.isInteger(n)) {
      return { error: 'Random seed must be a whole number, or left blank.' };
    }
    parsedSeed = n;
  }

  return {
    error: null,
    topic: trimmedTopic,
    favorabilityThreshold: threshold,
    seed: parsedSeed,
    rawSeed,
  };
}
