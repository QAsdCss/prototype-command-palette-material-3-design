import {useState} from 'react';
import {Check, Copy, X} from 'lucide-react';
import {AnimatePresence, motion} from 'motion/react';
import cargoToml from '../../rust-notepad/Cargo.toml?raw';
import mainRs from '../../rust-notepad/src/main.rs?raw';
import markdownRs from '../../rust-notepad/src/markdown.rs?raw';
import themeRs from '../../rust-notepad/src/theme.rs?raw';
import windowChromeRs from '../../rust-notepad/src/window_chrome.rs?raw';

interface RustSourceModalProps {
  open: boolean;
  onClose: () => void;
  reducedMotion: boolean;
}

const RUST_FILES = [
  {id: 'main', label: 'src/main.rs', content: mainRs},
  {id: 'theme', label: 'src/theme.rs', content: themeRs},
  {id: 'chrome', label: 'src/window_chrome.rs', content: windowChromeRs},
  {id: 'markdown', label: 'src/markdown.rs', content: markdownRs},
  {id: 'cargo', label: 'Cargo.toml', content: cargoToml},
] as const;

export function RustSourceModal({
  open,
  onClose,
  reducedMotion,
}: RustSourceModalProps) {
  const [activeId, setActiveId] = useState<(typeof RUST_FILES)[number]['id']>('main');
  const [copied, setCopied] = useState(false);

  const activeFile = RUST_FILES.find((f) => f.id === activeId) ?? RUST_FILES[0];

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(activeFile.content);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      // Clipboard restricted
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          key="rust-modal-backdrop"
          initial={{opacity: 0}}
          animate={{opacity: 1}}
          exit={{opacity: 0}}
          transition={{duration: reducedMotion ? 0 : 0.15}}
          onClick={onClose}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6"
          style={{backgroundColor: 'rgba(10, 12, 20, 0.45)'}}
        >
          <motion.div
            role="dialog"
            aria-label="Исходный код Rust"
            initial={reducedMotion ? {opacity: 0} : {opacity: 0, scale: 0.97, y: 10}}
            animate={{opacity: 1, scale: 1, y: 0}}
            exit={reducedMotion ? {opacity: 0} : {opacity: 0, scale: 0.98, y: 6}}
            transition={{duration: reducedMotion ? 0 : 0.18, ease: [0.16, 1, 0.3, 1]}}
            onClick={(e) => e.stopPropagation()}
            className="flex h-[min(82vh,700px)] w-full max-w-[920px] flex-col overflow-hidden rounded-[28px]"
            style={{
              backgroundColor: 'var(--md-sys-color-surface-container-low)',
              color: 'var(--md-sys-color-on-surface)',
              boxShadow:
                '0 24px 64px -12px rgba(10, 12, 24, 0.35), 0 0 0 1px var(--md-sys-color-outline-variant)',
            }}
          >
            {/* Modal Header */}
            <div
              className="flex items-center justify-between gap-4 px-5 py-3.5"
              style={{
                borderBottom: '1px solid var(--md-sys-color-outline-variant)',
              }}
            >
              <div className="min-w-0">
                <h2 className="truncate text-sm font-bold">
                  Исходный код Rust (eframe + egui)
                </h2>
                <p
                  className="truncate text-[11px]"
                  style={{color: 'var(--md-sys-color-on-surface-variant)'}}
                >
                  rust-notepad/ · JetBrains Mono · 10 палитр M3 · Свернуть / Развернуть / Закрыть
                </p>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                <button
                  type="button"
                  onClick={handleCopy}
                  className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-[12px] px-3 py-1.5 text-xs font-semibold"
                  style={{
                    backgroundColor: 'var(--md-sys-color-primary)',
                    color: 'var(--md-sys-color-on-primary)',
                  }}
                >
                  {copied ? (
                    <Check className="h-3.5 w-3.5" />
                  ) : (
                    <Copy className="h-3.5 w-3.5" />
                  )}
                  <span>{copied ? 'Скопировано' : 'Копировать файл'}</span>
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Закрыть окно кода"
                  className="flex h-8 w-8 items-center justify-center rounded-[12px]"
                  style={{
                    backgroundColor: 'var(--md-sys-color-surface-container)',
                    color: 'var(--md-sys-color-on-surface-variant)',
                  }}
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* File Tabs */}
            <div
              className="flex items-center gap-1.5 overflow-x-auto px-4 py-2.5"
              style={{backgroundColor: 'var(--md-sys-color-surface-container)'}}
            >
              {RUST_FILES.map((file) => {
                const active = file.id === activeId;
                return (
                  <button
                    key={file.id}
                    type="button"
                    onClick={() => setActiveId(file.id)}
                    className="shrink-0 whitespace-nowrap rounded-[12px] px-3 py-1.5 text-xs font-medium transition-colors"
                    style={{
                      backgroundColor: active
                        ? 'var(--md-sys-color-secondary-container)'
                        : 'transparent',
                      color: active
                        ? 'var(--md-sys-color-on-secondary-container)'
                        : 'var(--md-sys-color-on-surface-variant)',
                    }}
                  >
                    {file.label}
                  </button>
                );
              })}
            </div>

            {/* Source View */}
            <pre
              className="m3-scroll flex-1 overflow-auto p-5 text-xs leading-relaxed"
              style={{
                backgroundColor: 'var(--md-sys-color-surface-container-lowest)',
                color: 'var(--md-sys-color-on-surface)',
              }}
            >
              <code>{activeFile.content}</code>
            </pre>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
