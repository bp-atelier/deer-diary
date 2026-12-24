import { RefreshCw } from 'lucide-react';
import { useRegisterSW } from 'virtual:pwa-register/react';

export function UpdatePill() {
  const {
    needRefresh: [needRefresh, setNeedRefresh],
    updateServiceWorker,
  } = useRegisterSW({
    onRegisterError(error: unknown) {
      console.error('[deer-diary] SW registration failed:', error);
    },
  });

  if (!needRefresh) return null;

  return (
    <div className="update-pill" role="status" aria-live="polite">
      <RefreshCw size={14} />
      <span>Update ready</span>
      <button
        type="button"
        className="soft-pill-btn is-accent"
        style={{ padding: '4px 10px', fontSize: '0.76rem' }}
        onClick={() => void updateServiceWorker(true)}
      >
        Refresh
      </button>
      <button
        type="button"
        className="soft-pill-btn"
        style={{ padding: '4px 8px', fontSize: '0.76rem' }}
        onClick={() => setNeedRefresh(false)}
      >
        Later
      </button>
    </div>
  );
}
