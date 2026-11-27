import { type DragEvent, type RefObject, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  ArrowUpDown,
  Check,
  ChevronDown,
  ClipboardPaste,
  Copy,
  Download,
  Eye,
  EyeOff,
  FolderOpen,
  Info,
  KeyRound,
  Loader2,
  Lock,
  RefreshCw,
  RotateCcw,
  ShieldCheck,
  Trash2,
  Unlock,
  Upload,
  X,
} from 'lucide-react';
import {
  type CipherMetadata,
  ENCRYPTION_METHODS,
  EncryptionMethodId,
  expectedBase64Length,
  getKeyModeLabel,
  getMethodSpec,
  isRawKeyCompatible,
  KeyMode,
  PBKDF2_DEFAULT_ITERATIONS,
} from '../crypto/cryptoService';
import { formatCharCount } from '../utils/fileHelpers';

export interface BannerMessage {
  kind: 'error' | 'warning';
  text: string;
}

interface WorkspaceProps {
  selectedMethod: EncryptionMethodId;
  keyMode: KeyMode;
  keyInput: string;
  showKey: boolean;
  inputText: string;
  outputText: string;
  wrapText: boolean;
  busyLabel: string | null;
  statusMessage: string;
  detectedCipher: CipherMetadata | null;
  banner: BannerMessage | null;
  inputRef: RefObject<HTMLTextAreaElement | null>;
  keyInputRef: RefObject<HTMLInputElement | null>;
  onSelectMethod: (method: EncryptionMethodId) => void;
  onSwitchKeyMode: (mode: KeyMode, focusField?: boolean) => void;
  onKeyInputChange: (val: string) => void;
  onToggleShowKey: () => void;
  onGenerateKey: () => void;
  onCopyKey: () => Promise<boolean>;
  onLoadKeyFile: () => void;
  onSaveKeyFile: () => void;
  onInputChange: (val: string) => void;
  onOpenTextFile: () => void;
  onDropTextFile: (file: File) => void;
  onPasteInput: () => void;
  onClearInput: () => void;
  onEncrypt: () => void;
  onDecrypt: () => void;
  onSwap: () => void;
  onReset: () => void;
  onCopyOutput: () => Promise<boolean>;
  onSaveOutputFile: () => void;
  onDismissBanner: () => void;
}

export function Workspace({
  selectedMethod,
  keyMode,
  keyInput,
  showKey,
  inputText,
  outputText,
  wrapText,
  busyLabel,
  statusMessage,
  detectedCipher,
  banner,
  inputRef,
  keyInputRef,
  onSelectMethod,
  onSwitchKeyMode,
  onKeyInputChange,
  onToggleShowKey,
  onGenerateKey,
  onCopyKey,
  onLoadKeyFile,
  onSaveKeyFile,
  onInputChange,
  onOpenTextFile,
  onDropTextFile,
  onPasteInput,
  onClearInput,
  onEncrypt,
  onDecrypt,
  onSwap,
  onReset,
  onCopyOutput,
  onSaveOutputFile,
  onDismissBanner,
}: WorkspaceProps) {
  const [copiedTarget, setCopiedTarget] = useState<'key' | 'output' | null>(null);
  const [draggingFile, setDraggingFile] = useState(false);

  const methodSpec = getMethodSpec(selectedMethod);
  const isBusy = busyLabel !== null;

  const triggerCopyFeedback = async (target: 'key' | 'output', fn: () => Promise<boolean>) => {
    const ok = await fn();
    if (ok) {
      setCopiedTarget(target);
      window.setTimeout(() => {
        setCopiedTarget((curr) => (curr === target ? null : curr));
      }, 1500);
    }
  };

  const handleDragOver = (e: DragEvent<HTMLDivElement>) => {
    if (isBusy || !e.dataTransfer.types.includes('Files')) return;
    e.preventDefault();
    if (!draggingFile) setDraggingFile(true);
  };

  const handleDragLeave = (e: DragEvent<HTMLDivElement>) => {
    if (e.currentTarget.contains(e.relatedTarget as Node | null)) return;
    setDraggingFile(false);
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    if (!e.dataTransfer.types.includes('Files')) return;
    e.preventDefault();
    setDraggingFile(false);
    if (isBusy) return;
    const file = e.dataTransfer.files?.[0];
    if (file) {
      onDropTextFile(file);
    }
  };

  // When a valid RAW CE2 ciphertext is in Input, validate the raw key against the detected cipher standard
  const activeKeySpec =
    keyMode === KeyMode.SECRET_KEY &&
    detectedCipher &&
    detectedCipher.keyMode === KeyMode.SECRET_KEY
      ? detectedCipher.method
      : methodSpec;

  const validatingAgainstDetected = activeKeySpec.id !== methodSpec.id;

  const rawKeyValid =
    keyMode === KeyMode.SECRET_KEY && keyInput.trim().length > 0
      ? isRawKeyCompatible(keyInput, activeKeySpec.id)
      : null;

  return (
    <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col px-4 py-6 sm:px-6 lg:px-8">
      {/* Main single-elevation workbench surface */}
      <div className="flex flex-1 flex-col overflow-hidden rounded-2xl border border-paper-300 bg-paper-50 dark:border-graphite-700 dark:bg-graphite-850">
        {/* Section 1: Encryption Standard Bar */}
        <section
          aria-label="Encryption standard settings"
          className="flex flex-col gap-2.5 border-b border-paper-300 px-5 py-4 sm:px-6 dark:border-graphite-700"
        >
          <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
            <div className="flex min-w-0 flex-1 flex-wrap items-center gap-x-4 gap-y-2">
              <div className="flex min-w-0 max-w-full flex-1 items-center gap-2.5 sm:flex-initial">
                <label
                  htmlFor="encryption-standard-select"
                  className="shrink-0 whitespace-nowrap text-sm font-semibold text-ink-900 dark:text-graphite-100"
                >
                  Standard
                </label>
                <div className="relative min-w-0 flex-1 sm:flex-initial">
                  <select
                    id="encryption-standard-select"
                    value={selectedMethod}
                    disabled={isBusy}
                    onChange={(e) => onSelectMethod(e.target.value as EncryptionMethodId)}
                    className="w-full min-w-0 appearance-none rounded-lg border border-paper-300 bg-white py-1.5 pl-3 pr-8 text-sm font-medium text-ink-900 hover:border-paper-400 focus-visible:outline-2 focus-visible:outline-cobalt-600 disabled:opacity-50 sm:w-auto dark:border-graphite-700 dark:bg-graphite-900 dark:text-graphite-100 dark:hover:border-graphite-600"
                  >
                    {ENCRYPTION_METHODS.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.displayName}
                      </option>
                    ))}
                  </select>
                  <ChevronDown
                    className="pointer-events-none absolute right-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-500 dark:text-graphite-400"
                    aria-hidden="true"
                  />
                </div>
              </div>

              {/* Clean unboxed typographic metadata (no pill capsules) */}
              <div className="flex flex-wrap items-center gap-2 text-xs">
                {methodSpec.authenticated ? (
                  <span className="inline-flex items-center gap-1.5 font-medium text-emerald-700 dark:text-emerald-400">
                    <ShieldCheck className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span>AEAD</span>
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1.5 font-medium text-amber-700 dark:text-amber-400">
                    <AlertTriangle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span>Legacy CBC</span>
                  </span>
                )}
                <span aria-hidden="true" className="text-ink-500/50 dark:text-graphite-400/50">
                  ·
                </span>
                <span className="font-mono tabular-nums text-ink-500 dark:text-graphite-400">
                  {methodSpec.keyBits}-bit
                </span>
                <span aria-hidden="true" className="text-ink-500/50 dark:text-graphite-400/50">
                  ·
                </span>
                <span className="text-ink-500 dark:text-graphite-400">
                  {methodSpec.authenticated ? '128-bit auth tag' : 'Unauthenticated'}
                </span>
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-1.5 text-xs text-ink-500 dark:text-graphite-400">
              <Lock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>100% local in browser</span>
            </div>
          </div>

          {methodSpec.id === EncryptionMethodId.DES_56 && (
            <p className="text-xs text-amber-700 dark:text-amber-400">
              DES-56 is cryptographically weak and unauthenticated. Kept for legacy compatibility only — prefer AES-256-GCM or ChaCha20-Poly1305 for new data.
            </p>
          )}
        </section>

        {/* Section 2: Input Text */}
        <section
          aria-label="Input text"
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          className={`flex flex-1 flex-col border-b border-paper-300 px-5 py-4 sm:px-6 dark:border-graphite-700 ${
            draggingFile ? 'bg-cobalt-600/5 dark:bg-cobalt-500/10' : ''
          }`}
        >
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-baseline gap-2.5">
              <label
                htmlFor="input-text-area"
                className="text-sm font-semibold text-ink-900 dark:text-graphite-100"
              >
                Input Text
              </label>
              <span
                data-testid="input-char-count"
                className="font-mono text-xs tabular-nums text-ink-500 dark:text-graphite-400"
              >
                {formatCharCount(inputText.length)}
              </span>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={onOpenTextFile}
                disabled={isBusy}
                className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-md px-2.5 py-1 text-xs font-medium text-ink-700 hover:bg-paper-200 hover:text-ink-900 focus-visible:outline-2 focus-visible:outline-cobalt-600 disabled:opacity-50 dark:text-graphite-200 dark:hover:bg-graphite-750 dark:hover:text-white"
              >
                <FolderOpen className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Open</span>
              </button>
              <button
                type="button"
                onClick={onPasteInput}
                disabled={isBusy}
                className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-md px-2.5 py-1 text-xs font-medium text-ink-700 hover:bg-paper-200 hover:text-ink-900 focus-visible:outline-2 focus-visible:outline-cobalt-600 disabled:opacity-50 dark:text-graphite-200 dark:hover:bg-graphite-750 dark:hover:text-white"
              >
                <ClipboardPaste className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Paste</span>
              </button>
              <button
                type="button"
                onClick={onClearInput}
                disabled={isBusy || inputText.length === 0}
                className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-md px-2.5 py-1 text-xs font-medium text-ink-700 hover:bg-paper-200 hover:text-ink-900 focus-visible:outline-2 focus-visible:outline-cobalt-600 disabled:opacity-40 dark:text-graphite-200 dark:hover:bg-graphite-750 dark:hover:text-white"
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Clear</span>
              </button>
            </div>
          </div>

          <div className="relative flex flex-1 flex-col">
            <textarea
              ref={inputRef}
              id="input-text-area"
              value={inputText}
              disabled={isBusy}
              onChange={(e) => onInputChange(e.target.value)}
              rows={5}
              spellCheck={false}
              placeholder="Enter plaintext to encrypt, paste a CE2:... ciphertext to decrypt, or drop a .txt / .enc file here..."
              className={`min-h-[140px] w-full flex-1 resize-y rounded-xl border bg-white px-3.5 py-3 font-mono text-[13px] leading-relaxed text-ink-900 placeholder:font-sans placeholder:text-ink-500/75 focus-visible:outline-2 focus-visible:outline-cobalt-600 disabled:opacity-70 dark:bg-graphite-950 dark:text-graphite-100 dark:placeholder:text-graphite-400/70 ${
                draggingFile
                  ? 'border-cobalt-600 dark:border-cobalt-500'
                  : 'border-paper-300 dark:border-graphite-700'
              } ${wrapText ? 'whitespace-pre-wrap [overflow-wrap:anywhere]' : 'whitespace-pre overflow-x-auto'}`}
            />
            {draggingFile && (
              <div className="pointer-events-none absolute inset-0 flex items-center justify-center rounded-xl border-2 border-dashed border-cobalt-600 bg-paper-50/90 text-xs font-semibold text-cobalt-700 dark:border-cobalt-500 dark:bg-graphite-950/90 dark:text-cobalt-500">
                Drop UTF-8 text or .enc file to load locally
              </div>
            )}
          </div>
        </section>

        {/* Section 3: Key & Action Deck */}
        <section
          aria-label="Key settings and actions"
          className="border-b border-paper-300 bg-paper-100/70 px-5 py-4 sm:px-6 dark:border-graphite-700 dark:bg-graphite-900/60"
        >
          {/* Row 1: Key Mode segmented control + Key utilities */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-3">
              <span className="text-sm font-semibold text-ink-900 dark:text-graphite-100">
                Key Mode
              </span>
              <div
                role="radiogroup"
                aria-label="Key Mode"
                className="inline-flex rounded-lg border border-paper-300 bg-paper-200 p-0.5 dark:border-graphite-700 dark:bg-graphite-950"
              >
                <button
                  type="button"
                  role="radio"
                  aria-checked={keyMode === KeyMode.SECRET_KEY}
                  disabled={isBusy}
                  onClick={() => onSwitchKeyMode(KeyMode.SECRET_KEY)}
                  className={`whitespace-nowrap rounded-md px-3 py-1.5 text-xs font-medium focus-visible:outline-2 focus-visible:outline-cobalt-600 ${
                    keyMode === KeyMode.SECRET_KEY
                      ? 'bg-paper-50 text-ink-900 shadow-xs dark:bg-graphite-750 dark:text-white'
                      : 'text-ink-700 hover:text-ink-900 dark:text-graphite-400 dark:hover:text-graphite-100'
                  }`}
                >
                  Secret Key (Base64)
                </button>
                <button
                  type="button"
                  role="radio"
                  aria-checked={keyMode === KeyMode.PASSPHRASE}
                  disabled={isBusy}
                  onClick={() => onSwitchKeyMode(KeyMode.PASSPHRASE)}
                  className={`whitespace-nowrap rounded-md px-3 py-1.5 text-xs font-medium focus-visible:outline-2 focus-visible:outline-cobalt-600 ${
                    keyMode === KeyMode.PASSPHRASE
                      ? 'bg-paper-50 text-ink-900 shadow-xs dark:bg-graphite-750 dark:text-white'
                      : 'text-ink-700 hover:text-ink-900 dark:text-graphite-400 dark:hover:text-graphite-100'
                  }`}
                >
                  Passphrase (PBKDF2)
                </button>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={onToggleShowKey}
                aria-pressed={showKey}
                className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border border-paper-300 bg-paper-50 px-2.5 py-1.5 text-xs font-medium text-ink-900 hover:bg-paper-200 focus-visible:outline-2 focus-visible:outline-cobalt-600 dark:border-graphite-700 dark:bg-graphite-800 dark:text-graphite-100 dark:hover:bg-graphite-750"
              >
                {showKey ? (
                  <>
                    <EyeOff className="h-3.5 w-3.5 text-ink-500 dark:text-graphite-400" aria-hidden="true" />
                    <span>Hide</span>
                  </>
                ) : (
                  <>
                    <Eye className="h-3.5 w-3.5 text-ink-500 dark:text-graphite-400" aria-hidden="true" />
                    <span>Show</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => triggerCopyFeedback('key', onCopyKey)}
                disabled={keyInput.length === 0}
                className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border border-paper-300 bg-paper-50 px-2.5 py-1.5 text-xs font-medium text-ink-900 hover:bg-paper-200 focus-visible:outline-2 focus-visible:outline-cobalt-600 disabled:opacity-40 dark:border-graphite-700 dark:bg-graphite-800 dark:text-graphite-100 dark:hover:bg-graphite-750"
              >
                {copiedTarget === 'key' ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                    <span>Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5 text-ink-500 dark:text-graphite-400" aria-hidden="true" />
                    <span>{keyMode === KeyMode.SECRET_KEY ? 'Copy Key' : 'Copy'}</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={onLoadKeyFile}
                disabled={isBusy}
                title="Load key or passphrase from a local file"
                className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border border-paper-300 bg-paper-50 px-2.5 py-1.5 text-xs font-medium text-ink-900 hover:bg-paper-200 focus-visible:outline-2 focus-visible:outline-cobalt-600 disabled:opacity-50 dark:border-graphite-700 dark:bg-graphite-800 dark:text-graphite-100 dark:hover:bg-graphite-750"
              >
                <Upload className="h-3.5 w-3.5 text-ink-500 dark:text-graphite-400" aria-hidden="true" />
                <span>Load</span>
              </button>

              <button
                type="button"
                onClick={onSaveKeyFile}
                disabled={isBusy || keyInput.length === 0}
                title="Save key or passphrase to a local file"
                className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border border-paper-300 bg-paper-50 px-2.5 py-1.5 text-xs font-medium text-ink-900 hover:bg-paper-200 focus-visible:outline-2 focus-visible:outline-cobalt-600 disabled:opacity-40 dark:border-graphite-700 dark:bg-graphite-800 dark:text-graphite-100 dark:hover:bg-graphite-750"
              >
                <Download className="h-3.5 w-3.5 text-ink-500 dark:text-graphite-400" aria-hidden="true" />
                <span>Save</span>
              </button>

              <button
                type="button"
                onClick={onGenerateKey}
                disabled={isBusy}
                className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border border-paper-300 bg-paper-50 px-3 py-1.5 text-xs font-semibold text-ink-900 hover:bg-paper-200 focus-visible:outline-2 focus-visible:outline-cobalt-600 disabled:opacity-50 dark:border-graphite-700 dark:bg-graphite-800 dark:text-graphite-100 dark:hover:bg-graphite-750"
              >
                <RefreshCw className="h-3.5 w-3.5 text-cobalt-600 dark:text-cobalt-500" aria-hidden="true" />
                <span>Generate</span>
              </button>
            </div>
          </div>

          {/* Row 2: Key / Passphrase field */}
          <div className="mt-3">
            <label htmlFor="secret-key-input" className="sr-only">
              {keyMode === KeyMode.SECRET_KEY ? 'Secret Key (Base64)' : 'Passphrase'}
            </label>
            <div className="relative flex items-center">
              <KeyRound
                className="pointer-events-none absolute left-3.5 h-4 w-4 text-ink-500 dark:text-graphite-400"
                aria-hidden="true"
              />
              <input
                ref={keyInputRef}
                id="secret-key-input"
                type={showKey ? 'text' : 'password'}
                value={keyInput}
                disabled={isBusy}
                onChange={(e) => onKeyInputChange(e.target.value)}
                autoComplete="off"
                autoCorrect="off"
                autoCapitalize="off"
                spellCheck={false}
                placeholder={
                  keyMode === KeyMode.SECRET_KEY
                    ? 'Enter or generate a Base64 secret key...'
                    : 'Enter a passphrase (derived via PBKDF2-HMAC-SHA256)...'
                }
                className="w-full rounded-xl border border-paper-300 bg-white py-2.5 pl-10 pr-10 font-mono text-[13px] text-ink-900 placeholder:font-sans placeholder:text-ink-500/75 focus-visible:outline-2 focus-visible:outline-cobalt-600 disabled:opacity-70 dark:border-graphite-700 dark:bg-graphite-950 dark:text-graphite-100 dark:placeholder:text-graphite-400/70"
              />
              {keyInput.length > 0 && !isBusy && (
                <button
                  type="button"
                  onClick={() => onKeyInputChange('')}
                  aria-label="Clear key field"
                  className="absolute right-2.5 rounded-md p-1 text-ink-500 hover:bg-paper-200 hover:text-ink-900 focus-visible:outline-2 focus-visible:outline-cobalt-600 dark:text-graphite-400 dark:hover:bg-graphite-800 dark:hover:text-graphite-100"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>

            {/* Quiet unboxed format hint */}
            <div className="mt-1.5 flex flex-wrap items-center justify-between gap-2 text-xs text-ink-500 dark:text-graphite-400">
              {keyMode === KeyMode.SECRET_KEY ? (
                <span className="font-mono tabular-nums">
                  Expected for {validatingAgainstDetected ? `detected ${activeKeySpec.shortName}` : activeKeySpec.shortName}:{' '}
                  {activeKeySpec.keyBytes} bytes ({expectedBase64Length(activeKeySpec.keyBytes)} Base64 chars)
                </span>
              ) : (
                <span className="tabular-nums">
                  PBKDF2-HMAC-SHA256 · {PBKDF2_DEFAULT_ITERATIONS.toLocaleString()} iterations · 16-byte random salt
                </span>
              )}

              {rawKeyValid === true && (
                <span className="font-medium text-emerald-700 dark:text-emerald-400">
                  {validatingAgainstDetected
                    ? `Key valid for ${activeKeySpec.shortName}`
                    : 'Key format valid'}
                </span>
              )}
              {rawKeyValid === false && (
                <span className="font-medium text-amber-700 dark:text-amber-400">
                  Key does not match {activeKeySpec.shortName} length
                </span>
              )}
            </div>
          </div>

          {/* Detected Ciphertext Notice (only when CE2 header present in Input) */}
          {detectedCipher && (
            <div
              data-testid="detected-cipher-notice"
              className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-paper-300 bg-paper-50 px-3.5 py-2 text-xs text-ink-700 dark:border-graphite-700 dark:bg-graphite-850 dark:text-graphite-200"
            >
              <div className="flex items-center gap-2">
                <Info className="h-3.5 w-3.5 shrink-0 text-cobalt-600 dark:text-cobalt-500" aria-hidden="true" />
                <span>
                  Detected ciphertext:{' '}
                  <strong className="font-semibold text-ink-900 dark:text-graphite-100">
                    {detectedCipher.method.shortName}
                  </strong>{' '}
                  · {getKeyModeLabel(detectedCipher.keyMode)}
                  {detectedCipher.iterations ? (
                    <span className="font-mono tabular-nums text-ink-500 dark:text-graphite-400">
                      {' '}
                      ({detectedCipher.iterations.toLocaleString()} iter)
                    </span>
                  ) : null}
                </span>
              </div>
              {detectedCipher.keyMode !== keyMode && (
                <button
                  type="button"
                  onClick={() => onSwitchKeyMode(detectedCipher.keyMode, true)}
                  className="whitespace-nowrap font-medium text-cobalt-600 underline-offset-2 hover:underline dark:text-cobalt-500"
                >
                  Switch to {getKeyModeLabel(detectedCipher.keyMode)}
                </button>
              )}
            </div>
          )}

          {/* Error / Warning Alert Banner */}
          {banner && (
            <div
              role="alert"
              className={`mt-3 flex items-start justify-between gap-3 rounded-lg border px-3.5 py-2.5 text-xs leading-relaxed ${
                banner.kind === 'error'
                  ? 'border-red-300 bg-red-50 text-red-900 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-200'
                  : 'border-amber-300 bg-amber-50 text-amber-900 dark:border-amber-800/60 dark:bg-amber-950/35 dark:text-amber-200'
              }`}
            >
              <div className="flex items-start gap-2">
                {banner.kind === 'error' ? (
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600 dark:text-red-400" aria-hidden="true" />
                ) : (
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" aria-hidden="true" />
                )}
                <span className="whitespace-pre-line">{banner.text}</span>
              </div>
              <button
                type="button"
                onClick={onDismissBanner}
                aria-label="Dismiss message"
                className="shrink-0 rounded p-0.5 opacity-70 transition-opacity hover:opacity-100"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          )}

          {/* Row 3: Primary Action Bar */}
          <div className="mt-4 grid grid-cols-2 gap-2.5 sm:flex sm:flex-wrap sm:items-center">
            <button
              type="button"
              onClick={onEncrypt}
              disabled={isBusy}
              className="inline-flex min-w-[116px] items-center justify-center gap-2 whitespace-nowrap rounded-lg bg-cobalt-600 px-5 py-2 text-sm font-semibold text-white hover:bg-cobalt-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cobalt-600 disabled:opacity-60 dark:bg-cobalt-500 dark:hover:bg-cobalt-600"
            >
              {isBusy && busyLabel?.startsWith('Encrypt') ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              ) : (
                <Lock className="h-4 w-4" aria-hidden="true" />
              )}
              <span>Encrypt</span>
            </button>

            <button
              type="button"
              onClick={onDecrypt}
              disabled={isBusy}
              className="inline-flex min-w-[116px] items-center justify-center gap-2 whitespace-nowrap rounded-lg border border-paper-300 bg-paper-50 px-5 py-2 text-sm font-semibold text-ink-900 hover:bg-paper-200 focus-visible:outline-2 focus-visible:outline-cobalt-600 disabled:opacity-60 dark:border-graphite-600 dark:bg-graphite-800 dark:text-graphite-100 dark:hover:bg-graphite-750"
            >
              {isBusy && busyLabel?.startsWith('Decrypt') ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              ) : (
                <Unlock className="h-4 w-4" aria-hidden="true" />
              )}
              <span>Decrypt</span>
            </button>

            <button
              type="button"
              onClick={onSwap}
              disabled={isBusy || outputText.length === 0}
              title="Move Output text to Input text"
              className="inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded-lg border border-paper-300 bg-paper-50 px-3.5 py-2 text-sm font-medium text-ink-900 hover:bg-paper-200 focus-visible:outline-2 focus-visible:outline-cobalt-600 disabled:opacity-40 dark:border-graphite-700 dark:bg-graphite-800 dark:text-graphite-100 dark:hover:bg-graphite-750"
            >
              <ArrowUpDown className="h-3.5 w-3.5 text-ink-500 dark:text-graphite-400" aria-hidden="true" />
              <span>Swap</span>
            </button>

            <button
              type="button"
              onClick={onReset}
              disabled={isBusy}
              title="Clear fields and reset to default settings"
              className="inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded-lg border border-paper-300 bg-paper-50 px-3.5 py-2 text-sm font-medium text-ink-700 hover:bg-paper-200 hover:text-ink-900 focus-visible:outline-2 focus-visible:outline-cobalt-600 disabled:opacity-50 sm:ml-auto dark:border-graphite-700 dark:bg-graphite-800 dark:text-graphite-200 dark:hover:bg-graphite-750 dark:hover:text-white"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Reset</span>
            </button>
          </div>
        </section>

        {/* Section 4: Output Text */}
        <section aria-label="Output text" className="flex flex-1 flex-col px-5 py-4 sm:px-6">
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-baseline gap-2.5">
              <label
                htmlFor="output-text-area"
                className="text-sm font-semibold text-ink-900 dark:text-graphite-100"
              >
                Output Text
              </label>
              <span
                data-testid="output-char-count"
                className="font-mono text-xs tabular-nums text-ink-500 dark:text-graphite-400"
              >
                {formatCharCount(outputText.length)}
              </span>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => triggerCopyFeedback('output', onCopyOutput)}
                disabled={outputText.length === 0}
                className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-md px-2.5 py-1 text-xs font-medium text-ink-700 hover:bg-paper-200 hover:text-ink-900 focus-visible:outline-2 focus-visible:outline-cobalt-600 disabled:opacity-40 dark:text-graphite-200 dark:hover:bg-graphite-750 dark:hover:text-white"
              >
                {copiedTarget === 'output' ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                    <span>Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Copy Output</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={onSaveOutputFile}
                disabled={isBusy}
                className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-md px-2.5 py-1 text-xs font-medium text-ink-700 hover:bg-paper-200 hover:text-ink-900 focus-visible:outline-2 focus-visible:outline-cobalt-600 disabled:opacity-50 dark:text-graphite-200 dark:hover:bg-graphite-750 dark:hover:text-white"
              >
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Save File</span>
              </button>
            </div>
          </div>

          <textarea
            id="output-text-area"
            value={outputText}
            readOnly
            rows={5}
            spellCheck={false}
            placeholder="Encrypted CE2 envelope or decrypted plaintext will appear here..."
            className={`min-h-[140px] w-full flex-1 resize-y rounded-xl border border-paper-300 bg-paper-100/75 px-3.5 py-3 font-mono text-[13px] leading-relaxed text-ink-900 placeholder:font-sans placeholder:text-ink-500/75 focus-visible:outline-2 focus-visible:outline-cobalt-600 dark:border-graphite-700 dark:bg-graphite-900/80 dark:text-graphite-100 dark:placeholder:text-graphite-400/70 ${
              wrapText ? 'whitespace-pre-wrap [overflow-wrap:anywhere]' : 'whitespace-pre overflow-x-auto'
            }`}
          />
        </section>

        {/* Footer Status Line */}
        <footer className="flex flex-wrap items-center justify-between gap-2 border-t border-paper-300 bg-paper-100/60 px-5 py-2.5 text-xs text-ink-500 sm:px-6 dark:border-graphite-700 dark:bg-graphite-950/60 dark:text-graphite-400">
          <div className="flex items-center gap-2" aria-live="polite" data-testid="status-message">
            {isBusy && <Loader2 className="h-3.5 w-3.5 animate-spin text-cobalt-600 dark:text-cobalt-500" aria-hidden="true" />}
            <span>{busyLabel ?? statusMessage}</span>
          </div>
          <div className="font-mono tabular-nums">
            {methodSpec.code} · {getKeyModeLabel(keyMode)}
          </div>
        </footer>
      </div>
    </main>
  );
}
