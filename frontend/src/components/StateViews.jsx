export function LoadingState({ message = 'Memuat data...' }) {
  return (
    <div
      role="status"
      aria-live="polite"
      className="flex flex-col items-center justify-center gap-3 py-12 px-4 text-center rounded-xl bg-surface-50 border border-surface-150"
    >
      <span
        className="w-6 h-6 rounded-full border-2 border-surface-200 border-t-ink-primary animate-spin"
        aria-hidden="true"
      />
      <p className="text-sm text-ink-secondary">{message}</p>
    </div>
  );
}

export function EmptyState({ title, description, action }) {
  return (
    <div className="flex flex-col items-center justify-center gap-2 py-12 px-4 text-center rounded-xl bg-surface-50 border border-surface-150">
      <p className="text-base font-medium text-ink-primary">{title}</p>
      {description && <p className="text-sm text-ink-secondary max-w-md">{description}</p>}
      {action && <div className="mt-3">{action}</div>}
    </div>
  );
}

export function ErrorState({ message, onRetry }) {
  return (
    <div
      role="alert"
      className="flex flex-col items-center justify-center gap-3 py-10 px-4 text-center rounded-xl bg-[#FEF2F2] border border-[#DC2626]"
    >
      <p className="text-base font-medium text-[#991B1B]">Gagal memuat data</p>
      <p className="text-sm text-[#7F1D1D] max-w-md">{message}</p>
      {onRetry && (
        <button type="button" onClick={onRetry} className="btn-base btn-secondary mt-1">
          Coba lagi
        </button>
      )}
    </div>
  );
}
