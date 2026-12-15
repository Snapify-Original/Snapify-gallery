import { useCallback, useState } from 'react';

interface Toast {
  id: number;
  text: string;
  bad?: boolean;
}

/** A tiny message at the top of the page, for "Link copied" and the like. */
export function useToasts() {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const push = useCallback((text: string, bad = false) => {
    const id = Date.now() + Math.random();
    setToasts((t) => [...t, { id, text, bad }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 3500);
  }, []);
  const view = (
    <div className="toasts" role="status" aria-live="polite">
      {toasts.map((t) => (
        <div key={t.id} className={`toast${t.bad ? ' toast-bad' : ''}`}>
          {t.text}
        </div>
      ))}
    </div>
  );
  return { push, view };
}
