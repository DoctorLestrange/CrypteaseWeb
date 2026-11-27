import { useEffect, useRef } from 'react';
import { ShieldCheck, X } from 'lucide-react';
import { ENCRYPTION_METHODS } from '../crypto/cryptoService';
import { ShieldLogo } from './ShieldLogo';

interface AboutModalProps {
  open: boolean;
  theme: 'dark' | 'light';
  onClose: () => void;
}

const SHORTCUTS: ReadonlyArray<{ keys: string; action: string }> = [
  { keys: 'Ctrl / Cmd + Enter', action: 'Encrypt Input text' },
  { keys: 'Ctrl / Cmd + Shift + Enter', action: 'Decrypt Input text' },
  { keys: 'Ctrl / Cmd + O', action: 'Open local text file' },
  { keys: 'Ctrl / Cmd + S', action: 'Save Output text' },
  { keys: 'Ctrl / Cmd + Shift + S', action: 'Save Key / Passphrase' },
  { keys: 'Alt + L', action: 'Load Key / Passphrase' },
  { keys: 'Ctrl / Cmd + Shift + 1–6', action: 'Switch Standard' },
];

export function AboutModal({ open, theme, onClose }: AboutModalProps) {
  const closeBtnRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const previouslyFocused = document.activeElement as HTMLElement | null;
    closeBtnRef.current?.focus();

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
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="about-modal-title"
      onClick={onClose}
    >
      <div
        className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-xl border border-paper-300 bg-paper-50 p-5 shadow-xl dark:border-graphite-700 dark:bg-graphite-850"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <ShieldLogo theme={theme} size={42} className="shrink-0" />
            <div>
              <div className="flex items-baseline gap-2.5">
                <h2 id="about-modal-title" className="font-display text-lg font-bold tracking-tight text-ink-900 dark:text-graphite-100">
                  Cryptease
                </h2>
                <span className="font-mono text-xs tabular-nums text-ink-500 dark:text-graphite-400">
                  v0.1.0
                </span>
              </div>
              <p className="mt-0.5 text-xs text-ink-500 dark:text-graphite-400">
                Web version of Cryptease — private, browser-local authenticated text encryption
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close About dialog"
            className="rounded-md p-1.5 text-ink-500 hover:bg-paper-200 hover:text-ink-900 focus-visible:outline-2 focus-visible:outline-cobalt-600 dark:text-graphite-400 dark:hover:bg-graphite-750 dark:hover:text-graphite-100"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-4 flex items-start gap-2.5 rounded-lg border border-paper-300 bg-paper-100 px-3.5 py-3 dark:border-graphite-700 dark:bg-graphite-900">
          <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700 dark:text-emerald-400" aria-hidden="true" />
          <p className="text-xs leading-relaxed text-ink-700 dark:text-graphite-200">
            All key generation, PBKDF2-HMAC-SHA256 derivation (600,000 iterations), encryption, decryption,
            and file reading execute strictly inside your browser. Zero plaintext, keys, or passphrases ever
            leave your device.
          </p>
        </div>

        <div className="mt-4">
          <h3 className="text-xs font-semibold text-ink-900 dark:text-graphite-100">
            Supported Encryption Standards
          </h3>
          <div className="mt-2 overflow-x-auto rounded-lg border border-paper-300 dark:border-graphite-700">
            <table className="w-full border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-paper-300 bg-paper-100 text-ink-500 dark:border-graphite-700 dark:bg-graphite-900 dark:text-graphite-400">
                  <th className="px-3 py-1.5 font-medium">Standard</th>
                  <th className="px-3 py-1.5 font-medium">Key Size</th>
                  <th className="px-3 py-1.5 font-medium">Integrity</th>
                  <th className="px-3 py-1.5 font-medium">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-paper-200 dark:divide-graphite-750">
                {ENCRYPTION_METHODS.map((m) => (
                  <tr key={m.id} className="text-ink-700 dark:text-graphite-200">
                    <td className="px-3 py-1.5 font-medium text-ink-900 dark:text-graphite-100">
                      {m.shortName}
                    </td>
                    <td className="px-3 py-1.5 font-mono tabular-nums">{m.keyBits}-bit</td>
                    <td className="px-3 py-1.5">
                      {m.authenticated ? '128-bit AEAD tag' : 'Unauthenticated CBC'}
                    </td>
                    <td className="px-3 py-1.5 text-ink-500 dark:text-graphite-400">{m.statusLabel}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="mt-4">
          <h3 className="text-xs font-semibold text-ink-900 dark:text-graphite-100">
            Interoperable CE2 Ciphertext Format
          </h3>
          <div className="mt-1.5 space-y-1 rounded-lg border border-paper-300 bg-paper-100 px-3 py-2.5 font-mono text-[11px] text-ink-700 dark:border-graphite-700 dark:bg-graphite-900 dark:text-graphite-200">
            <p className="break-all">
              <span className="text-ink-500 dark:text-graphite-400">Secret Key: </span>
              CE2:&lt;METHOD&gt;:RAW:&lt;BASE64(iv || ciphertext_with_tag)&gt;
            </p>
            <p className="break-all">
              <span className="text-ink-500 dark:text-graphite-400">Passphrase: </span>
              CE2:&lt;METHOD&gt;:PBKDF2:600000:&lt;BASE64(salt16 || iv || ciphertext_with_tag)&gt;
            </p>
          </div>
        </div>

        <div className="mt-4">
          <h3 className="text-xs font-semibold text-ink-900 dark:text-graphite-100">
            Keyboard Shortcuts
          </h3>
          <div className="mt-1.5 grid grid-cols-1 gap-x-6 gap-y-1 text-xs sm:grid-cols-2">
            {SHORTCUTS.map((s) => (
              <div
                key={s.keys}
                className="flex items-center justify-between gap-3 border-b border-paper-200 py-1 dark:border-graphite-750"
              >
                <span className="text-ink-700 dark:text-graphite-200">{s.action}</span>
                <kbd className="whitespace-nowrap font-mono text-[11px] text-ink-500 dark:text-graphite-400">
                  {s.keys}
                </kbd>
              </div>
            ))}
          </div>
        </div>

        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-paper-200 pt-3.5 text-xs text-ink-500 dark:border-graphite-750 dark:text-graphite-400">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <span>DoctorLestrange</span>
            <span aria-hidden="true">·</span>
            <a
              href="https://github.com/DoctorLestrange/CrypteaseWeb"
              target="_blank"
              rel="noopener noreferrer"
              className="text-cobalt-600 underline-offset-2 hover:underline dark:text-cobalt-500"
            >
              github.com/DoctorLestrange/CrypteaseWeb
            </a>
            <span aria-hidden="true">·</span>
            <span>MIT License</span>
          </div>
          <button
            ref={closeBtnRef}
            type="button"
            onClick={onClose}
            className="whitespace-nowrap rounded-lg bg-cobalt-600 px-4 py-1.5 text-xs font-semibold text-white hover:bg-cobalt-700 focus-visible:outline-2 focus-visible:outline-cobalt-500 dark:bg-cobalt-500 dark:hover:bg-cobalt-600"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
