import React from 'react';

export default function ToastStack({ toasts }) {
  return (
    <div className="fixed bottom-4 right-4 z-50 flex flex-col gap-2 pointer-events-none">
      {toasts.map((t) => (
        <div
          key={t.id}
          className="pointer-events-auto bg-zinc-900 border border-zinc-700 text-zinc-200 font-mono text-xs px-3.5 py-2 rounded"
        >
          {t.msg}
        </div>
      ))}
    </div>
  );
}
