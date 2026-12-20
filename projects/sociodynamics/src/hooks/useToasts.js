import { useCallback, useState } from 'react';

export function useToasts(durationMs = 2400) {
  const [toasts, setToasts] = useState([]);

  const showToast = useCallback(
    (msg) => {
      const id = Date.now() + Math.random();
      setToasts((prev) => [...prev, { id, msg }]);
      setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, durationMs);
    },
    [durationMs]
  );

  return { toasts, showToast };
}
