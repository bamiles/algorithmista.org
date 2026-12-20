import React from 'react';

export default function SegmentedControl({
  options,
  value,
  onChange,
  size = 'sm',
  variant = 'dark',
}) {
  const containerClass =
    variant === 'elevated'
      ? 'inline-flex items-center rounded border border-zinc-800 bg-zinc-900 p-0.5 font-mono text-xs'
      : 'inline-flex rounded border border-zinc-800 bg-[#09090b] p-0.5 font-mono text-[10px]';

  const padClass = size === 'md' ? 'px-2 py-1' : 'px-2 py-0.5';

  return (
    <div className={containerClass}>
      {options.map((opt) => (
        <button
          key={opt.value}
          type="button"
          onClick={() => onChange(opt.value)}
          className={`${padClass} rounded-sm transition-colors cursor-pointer ${
            value === opt.value
              ? 'bg-zinc-800 text-zinc-100'
              : 'text-zinc-500 hover:text-zinc-200'
          }`}
        >
          {opt.label}
        </button>
      ))}
    </div>
  );
}
