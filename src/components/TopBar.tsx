import { useEffect, useRef, useState } from 'react';
import {
  Check,
  ChevronDown,
  FilePlus2,
  FolderOpen,
  KeyRound,
  Moon,
  Save,
  Sun,
} from 'lucide-react';
import { KeyMode } from '../crypto/cryptoService';
import { ShieldLogo } from './ShieldLogo';

interface TopBarProps {
  theme: 'dark' | 'light';
  wrapText: boolean;
  keyMode: KeyMode;
  onToggleTheme: () => void;
  onToggleWrap: () => void;
  onNewSession: () => void;
  onOpenTextFile: () => void;
  onSaveOutputFile: () => void;
  onLoadKeyFile: () => void;
  onSaveKeyFile: () => void;
  onOpenAbout: () => void;
}

export function TopBar({
  theme,
  wrapText,
  keyMode,
  onToggleTheme,
  onToggleWrap,
  onNewSession,
  onOpenTextFile,
  onSaveOutputFile,
  onLoadKeyFile,
  onSaveKeyFile,
  onOpenAbout,
}: TopBarProps) {
  const [fileMenuOpen, setFileMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!fileMenuOpen) return;
    const handlePointerDown = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setFileMenuOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setFileMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handlePointerDown);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [fileMenuOpen]);

  const runMenuAction = (fn: () => void) => {
    setFileMenuOpen(false);
    fn();
  };

  return (
    <header className="sticky top-0 z-30 border-b border-paper-300 bg-paper-50/95 backdrop-blur-sm dark:border-graphite-700 dark:bg-graphite-950/95">
      <div className="mx-auto flex h-14 max-w-5xl items-center justify-between gap-2 px-3 sm:gap-8 sm:px-6 lg:px-8">
        {/* Zone 1: Brand mark (single line, no attached pills or subtitles) */}
        <div className="flex shrink-0 items-center gap-2 whitespace-nowrap sm:gap-2.5">
          <ShieldLogo theme={theme} size={24} className="sm:h-[26px] sm:w-[26px]" />
          <span className="font-display text-base font-bold tracking-tight text-ink-900 sm:text-[17px] dark:text-graphite-100">
            Cryptease
          </span>
        </div>

        {/* Zone 2: Clean typographic navigation actions */}
        <nav aria-label="Workspace menu" className="flex items-center gap-3 sm:gap-6">
          <div className="relative" ref={menuRef}>
            <button
              type="button"
              aria-expanded={fileMenuOpen}
              aria-haspopup="menu"
              onClick={() => setFileMenuOpen((v) => !v)}
              className="inline-flex items-center gap-1 whitespace-nowrap py-1.5 text-sm font-medium text-ink-700 hover:text-ink-900 focus-visible:outline-2 focus-visible:outline-cobalt-600 dark:text-graphite-200 dark:hover:text-white"
            >
              <span>File</span>
              <ChevronDown
                className={`h-3.5 w-3.5 transition-transform duration-150 ${fileMenuOpen ? 'rotate-180' : ''}`}
                aria-hidden="true"
              />
            </button>

            {fileMenuOpen && (
              <div
                role="menu"
                className="absolute left-1/2 top-full mt-1.5 w-64 max-w-[calc(100vw-1.5rem)] -translate-x-1/2 rounded-xl border border-paper-300 bg-paper-50 p-1.5 shadow-lg sm:left-0 sm:translate-x-0 dark:border-graphite-700 dark:bg-graphite-850"
              >
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => runMenuAction(onNewSession)}
                  className="flex w-full items-center justify-between gap-2 rounded-lg px-3 py-2 text-left text-sm text-ink-900 hover:bg-paper-200 dark:text-graphite-100 dark:hover:bg-graphite-750"
                >
                  <span className="inline-flex items-center gap-2.5">
                    <FilePlus2 className="h-4 w-4 text-ink-500 dark:text-graphite-400" aria-hidden="true" />
                    New Session
                  </span>
                </button>

                <div className="my-1 h-px bg-paper-200 dark:bg-graphite-750" />

                <button
                  type="button"
                  role="menuitem"
                  onClick={() => runMenuAction(onOpenTextFile)}
                  className="flex w-full items-center justify-between gap-2 rounded-lg px-3 py-2 text-left text-sm text-ink-900 hover:bg-paper-200 dark:text-graphite-100 dark:hover:bg-graphite-750"
                >
                  <span className="inline-flex items-center gap-2.5">
                    <FolderOpen className="h-4 w-4 text-ink-500 dark:text-graphite-400" aria-hidden="true" />
                    Open Text...
                  </span>
                  <span className="font-mono text-[11px] text-ink-500 dark:text-graphite-400">Ctrl+O</span>
                </button>

                <button
                  type="button"
                  role="menuitem"
                  onClick={() => runMenuAction(onSaveOutputFile)}
                  className="flex w-full items-center justify-between gap-2 rounded-lg px-3 py-2 text-left text-sm text-ink-900 hover:bg-paper-200 dark:text-graphite-100 dark:hover:bg-graphite-750"
                >
                  <span className="inline-flex items-center gap-2.5">
                    <Save className="h-4 w-4 text-ink-500 dark:text-graphite-400" aria-hidden="true" />
                    Save Output As...
                  </span>
                  <span className="font-mono text-[11px] text-ink-500 dark:text-graphite-400">Ctrl+S</span>
                </button>

                <div className="my-1 h-px bg-paper-200 dark:bg-graphite-750" />

                <button
                  type="button"
                  role="menuitem"
                  onClick={() => runMenuAction(onLoadKeyFile)}
                  className="flex w-full items-center justify-between gap-2 rounded-lg px-3 py-2 text-left text-sm text-ink-900 hover:bg-paper-200 dark:text-graphite-100 dark:hover:bg-graphite-750"
                >
                  <span className="inline-flex items-center gap-2.5">
                    <KeyRound className="h-4 w-4 text-ink-500 dark:text-graphite-400" aria-hidden="true" />
                    {keyMode === KeyMode.SECRET_KEY ? 'Load Secret Key...' : 'Load Passphrase...'}
                  </span>
                  <span className="font-mono text-[11px] text-ink-500 dark:text-graphite-400">Alt+L</span>
                </button>

                <button
                  type="button"
                  role="menuitem"
                  onClick={() => runMenuAction(onSaveKeyFile)}
                  className="flex w-full items-center justify-between gap-2 rounded-lg px-3 py-2 text-left text-sm text-ink-900 hover:bg-paper-200 dark:text-graphite-100 dark:hover:bg-graphite-750"
                >
                  <span className="inline-flex items-center gap-2.5">
                    <Save className="h-4 w-4 text-ink-500 dark:text-graphite-400" aria-hidden="true" />
                    {keyMode === KeyMode.SECRET_KEY ? 'Save Secret Key...' : 'Save Passphrase...'}
                  </span>
                  <span className="font-mono text-[11px] text-ink-500 dark:text-graphite-400">Ctrl+⇧+S</span>
                </button>
              </div>
            )}
          </div>

          <button
            type="button"
            role="switch"
            aria-checked={wrapText}
            aria-label="Wrap Text"
            onClick={onToggleWrap}
            className="inline-flex items-center gap-1 whitespace-nowrap py-1.5 text-sm font-medium text-ink-700 hover:text-ink-900 focus-visible:outline-2 focus-visible:outline-cobalt-600 sm:gap-1.5 dark:text-graphite-200 dark:hover:text-white"
          >
            <Check
              className={`h-3.5 w-3.5 ${wrapText ? 'opacity-100 text-cobalt-600 dark:text-cobalt-500' : 'opacity-25'}`}
              aria-hidden="true"
            />
            <span>
              Wrap<span className="hidden sm:inline"> Text</span>
            </span>
          </button>

          <button
            type="button"
            onClick={onOpenAbout}
            className="whitespace-nowrap py-1.5 text-sm font-medium text-ink-700 hover:text-ink-900 focus-visible:outline-2 focus-visible:outline-cobalt-600 dark:text-graphite-200 dark:hover:text-white"
          >
            About
          </button>
        </nav>

        {/* Zone 3: Theme Switcher */}
        <div className="flex shrink-0 items-center">
          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={theme === 'dark' ? 'Switch to Light theme' : 'Switch to Dark theme'}
            className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border border-paper-300 bg-paper-100 px-2.5 py-1.5 text-xs font-medium text-ink-900 hover:bg-paper-200 focus-visible:outline-2 focus-visible:outline-cobalt-600 sm:gap-2 sm:px-3 dark:border-graphite-700 dark:bg-graphite-800 dark:text-graphite-100 dark:hover:bg-graphite-750"
          >
            {theme === 'dark' ? (
              <>
                <Sun className="h-3.5 w-3.5 text-amber-400" aria-hidden="true" />
                <span>Light</span>
              </>
            ) : (
              <>
                <Moon className="h-3.5 w-3.5 text-ink-700" aria-hidden="true" />
                <span>Dark</span>
              </>
            )}
          </button>
        </div>
      </div>
    </header>
  );
}
