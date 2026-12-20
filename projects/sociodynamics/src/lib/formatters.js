export function formatNetWorth(amount) {
  if (amount === null || amount === undefined || !Number.isFinite(Number(amount))) return '—';
  const n = Math.round(Number(amount));
  return n < 0 ? `-$${Math.abs(n).toLocaleString('en-US')}` : `$${n.toLocaleString('en-US')}`;
}

export function compactNetWorth(amount) {
  if (amount === null || amount === undefined || !Number.isFinite(Number(amount))) return '—';
  const n = Number(amount);
  const abs = Math.abs(n);
  const sign = n < 0 ? '-' : '';
  if (abs >= 1_000_000) return `${sign}$${(abs / 1_000_000).toFixed(2).replace(/\.00$/, '')}M`;
  if (abs >= 1_000) return `${sign}$${Math.round(abs / 1_000)}k`;
  return `${sign}$${Math.round(abs)}`;
}

export function shortEducation(edu) {
  if (!edu) return '—';
  if (edu === 'Graduated High School') return 'High School';
  if (edu === "Bachelor's Degree") return "Bachelor's";
  if (edu === 'Graduate Degree') return 'Graduate';
  return edu;
}

export const fmtPct = (v) => (v === null || v === undefined ? '—' : `${v.toFixed(1)}%`);

export const fmtPctDelta = (a, b) => {
  if (a === null || b === null || a === undefined || b === undefined) return null;
  const d = (a - b) * 100;
  return `${d >= 0 ? '+' : ''}${d.toFixed(1)} pp`;
};

export const fmtTraitPct = (v) =>
  v === null || v === undefined ? '—' : `${(v * 100).toFixed(1)}% High`;
