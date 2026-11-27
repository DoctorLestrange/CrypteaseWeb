import { useEffect, useRef } from 'react';
import { AlertTriangle, HelpCircle, X } from 'lucide-react';

export interface ConfirmDialogState {
  title: string;
  message: string;
  confirmLabel: string;
  cancelLabel?: string;
  tone?: 'primary' | 'warning';
  onConfirm: () => void;
}

interface ConfirmModalProps {
  dialog: ConfirmDialogState | null;
  onClose: () => void;
}

export function ConfirmModal({ dialog, onClose }: ConfirmModalProps) {
  const confirmBtnRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!dialog) return;
    const previouslyFocused = document.activeElement as HTMLElement | null;
    confirmBtnRef.current?.focus();
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      previouslyFocused?.focus();
    };
  }, [dialog, onClose]);

  if (!dialog) return null;

  const isWarning = dialog.tone === 'warning';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-modal-title"
      aria-describedby="confirm-modal-message"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md rounded-xl border border-paper-300 bg-paper-50 p-6 shadow-xl dark:border-graphite-700 dark:bg-graphite-850"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            {isWarning ? (
              <AlertTriangle className="h-5 w-5 shrink-0 text-amber-600 dark:text-amber-400" aria-hidden="true" />
            ) : (
              <HelpCircle className="h-5 w-5 shrink-0 text-cobalt-600 dark:text-cobalt-500" aria-hidden="true" />
            )}
            <h2
              id="confirm-modal-title"
              className="font-display text-base font-semibold text-ink-900 dark:text-graphite-100"
            >
              {dialog.title}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close confirmation dialog"
            className="rounded-md p-1 text-ink-500 hover:bg-paper-200 hover:text-ink-900 focus-visible:outline-2 focus-visible:outline-cobalt-600 dark:text-graphite-400 dark:hover:bg-graphite-750 dark:hover:text-graphite-100"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <p
          id="confirm-modal-message"
          className="mt-3 whitespace-pre-line text-sm leading-relaxed text-ink-700 dark:text-graphite-200"
        >
          {dialog.message}
        </p>

        <div className="mt-6 flex items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={onClose}
            className="whitespace-nowrap rounded-lg border border-paper-300 bg-paper-100 px-4 py-2 text-sm font-medium text-ink-900 transition-colors hover:bg-paper-200 focus-visible:outline-2 focus-visible:outline-cobalt-600 dark:border-graphite-700 dark:bg-graphite-800 dark:text-graphite-100 dark:hover:bg-graphite-750"
          >
            {dialog.cancelLabel ?? 'Cancel'}
          </button>
          <button
            ref={confirmBtnRef}
            type="button"
            onClick={() => {
              const action = dialog.onConfirm;
              onClose();
              action();
            }}
            className={`whitespace-nowrap rounded-lg px-4 py-2 text-sm font-semibold text-white transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 ${
              isWarning
                ? 'bg-amber-700 hover:bg-amber-800 focus-visible:outline-amber-600 dark:bg-amber-600 dark:hover:bg-amber-500'
                : 'bg-cobalt-600 hover:bg-cobalt-700 focus-visible:outline-cobalt-500 dark:bg-cobalt-500 dark:hover:bg-cobalt-600'
            }`}
          >
            {dialog.confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
