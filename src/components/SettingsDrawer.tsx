import {Code2, Moon, Sun, X} from 'lucide-react';
import {AnimatePresence, motion} from 'motion/react';
import {SEED_PRESETS} from '../data/commands';
import {NotepadSettings} from '../types/notepad';
import {M3SeedTheme} from '../types/palette';
import {M3Switch} from './M3Switch';

interface SettingsDrawerProps {
  open: boolean;
  onClose: () => void;
  settings: NotepadSettings;
  onUpdateSettings: (patch: Partial<NotepadSettings>) => void;
  onOpenRustSource: () => void;
}

export function SettingsDrawer({
  open,
  onClose,
  settings,
  onUpdateSettings,
  onOpenRustSource,
}: SettingsDrawerProps) {
  const transition = settings.reducedMotion
    ? {duration: 0}
    : {duration: 0.18, ease: [0.16, 1, 0.3, 1] as const};

  return (
    <AnimatePresence>
      {open && (
        <motion.aside
          key="m3-settings-drawer"
          initial={{opacity: 0, x: 24}}
          animate={{opacity: 1, x: 0}}
          exit={{opacity: 0, x: 24}}
          transition={transition}
          aria-label="Настройки блокнота"
          className="m3-scroll flex w-full shrink-0 flex-col gap-5 overflow-y-auto p-5 sm:w-[320px]"
          style={{
            backgroundColor: 'var(--md-sys-color-surface-container-low)',
            borderLeft: '1px solid var(--md-sys-color-outline-variant)',
            color: 'var(--md-sys-color-on-surface)',
          }}
        >
          {/* Header */}
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="text-sm font-bold tracking-tight">Настройки</h2>
              <p
                className="mt-0.5 text-[11px]"
                style={{color: 'var(--md-sys-color-on-surface-variant)'}}
              >
                Оформление и параметры листа
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Закрыть настройки"
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[12px] transition-colors hover:opacity-85"
              style={{
                backgroundColor: 'var(--md-sys-color-surface-container)',
                color: 'var(--md-sys-color-on-surface-variant)',
              }}
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {/* Polarity */}
          <section>
            <div className="mb-2.5 flex items-center justify-between gap-2">
              <h3 className="text-xs font-semibold">Полярность</h3>
              <span
                className="text-[11px]"
                style={{color: 'var(--md-sys-color-on-surface-variant)'}}
              >
                ⌘D
              </span>
            </div>
            <div
              className="grid grid-cols-2 gap-1 rounded-[16px] p-1"
              style={{backgroundColor: 'var(--md-sys-color-surface-container)'}}
              role="group"
              aria-label="Тема оформления"
            >
              <button
                type="button"
                onClick={() => onUpdateSettings({darkMode: false})}
                className="flex items-center justify-center gap-1.5 whitespace-nowrap rounded-[12px] px-3 py-2 text-xs font-medium transition-colors"
                style={{
                  backgroundColor: !settings.darkMode
                    ? 'var(--md-sys-color-secondary-container)'
                    : 'transparent',
                  color: !settings.darkMode
                    ? 'var(--md-sys-color-on-secondary-container)'
                    : 'var(--md-sys-color-on-surface-variant)',
                }}
              >
                <Sun className="h-3.5 w-3.5" />
                <span>Светлая</span>
              </button>
              <button
                type="button"
                onClick={() => onUpdateSettings({darkMode: true})}
                className="flex items-center justify-center gap-1.5 whitespace-nowrap rounded-[12px] px-3 py-2 text-xs font-medium transition-colors"
                style={{
                  backgroundColor: settings.darkMode
                    ? 'var(--md-sys-color-secondary-container)'
                    : 'transparent',
                  color: settings.darkMode
                    ? 'var(--md-sys-color-on-secondary-container)'
                    : 'var(--md-sys-color-on-surface-variant)',
                }}
              >
                <Moon className="h-3.5 w-3.5" />
                <span>Тёмная</span>
              </button>
            </div>
          </section>

          {/* 10 M3 Palettes */}
          <section>
            <div className="mb-2.5 flex items-center justify-between gap-2">
              <h3 className="text-xs font-semibold">Палитра</h3>
              <span
                className="text-[11px] tabular-nums"
                style={{color: 'var(--md-sys-color-on-surface-variant)'}}
              >
                {SEED_PRESETS.length} схем M3
              </span>
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              {SEED_PRESETS.map((preset) => {
                const active = preset.id === settings.seedTheme;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() =>
                      onUpdateSettings({seedTheme: preset.id as M3SeedTheme})
                    }
                    title={preset.note}
                    className="flex items-center gap-2 rounded-[14px] px-2.5 py-2 text-left transition-colors"
                    style={{
                      backgroundColor: active
                        ? 'var(--md-sys-color-secondary-container)'
                        : 'var(--md-sys-color-surface-container-lowest)',
                      color: active
                        ? 'var(--md-sys-color-on-secondary-container)'
                        : 'var(--md-sys-color-on-surface)',
                    }}
                  >
                    <span
                      className="flex h-4 w-4 shrink-0 overflow-hidden rounded-full"
                      style={{boxShadow: 'inset 0 0 0 1px rgba(128,128,128,0.22)'}}
                    >
                      <span
                        className="h-full w-1/2"
                        style={{
                          backgroundColor: settings.darkMode
                            ? preset.darkSwatch
                            : preset.lightSwatch,
                        }}
                      />
                      <span
                        className="h-full w-1/2"
                        style={{backgroundColor: preset.containerSwatch}}
                      />
                    </span>
                    <span className="truncate text-[11px] font-medium">
                      {preset.name}
                    </span>
                  </button>
                );
              })}
            </div>
          </section>

          <hr
            className="border-0"
            style={{
              height: 1,
              backgroundColor: 'var(--md-sys-color-outline-variant)',
              opacity: 0.5,
            }}
          />

          {/* Typography & Editor */}
          <section className="space-y-3">
            <h3 className="text-xs font-semibold">Шрифт и редактор</h3>

            <div>
              <div
                className="mb-1.5 flex items-center justify-between text-[11px]"
                style={{color: 'var(--md-sys-color-on-surface-variant)'}}
              >
                <span>JetBrains Mono</span>
                <span className="tabular-nums">{settings.fontSize}px</span>
              </div>
              <div
                className="grid grid-cols-3 gap-1 rounded-[14px] p-1"
                style={{backgroundColor: 'var(--md-sys-color-surface-container)'}}
              >
                {([13, 14, 16] as const).map((sz) => {
                  const active = settings.fontSize === sz;
                  return (
                    <button
                      key={sz}
                      type="button"
                      onClick={() => onUpdateSettings({fontSize: sz})}
                      className="whitespace-nowrap rounded-[10px] py-1.5 text-xs font-medium tabular-nums transition-colors"
                      style={{
                        backgroundColor: active
                          ? 'var(--md-sys-color-secondary-container)'
                          : 'transparent',
                        color: active
                          ? 'var(--md-sys-color-on-secondary-container)'
                          : 'var(--md-sys-color-on-surface-variant)',
                      }}
                    >
                      {sz}px
                    </button>
                  );
                })}
              </div>
            </div>

            <button
              type="button"
              onClick={() =>
                onUpdateSettings({lineNumbers: !settings.lineNumbers})
              }
              className="flex w-full items-center justify-between gap-3 rounded-[16px] px-3 py-2.5 text-left transition-colors"
              style={{
                backgroundColor: 'var(--md-sys-color-surface-container-lowest)',
              }}
            >
              <span className="text-xs font-medium">Номера строк</span>
              <M3Switch
                checked={settings.lineNumbers}
                reducedMotion={settings.reducedMotion}
                label="Номера строк"
              />
            </button>

            <button
              type="button"
              onClick={() => onUpdateSettings({wordWrap: !settings.wordWrap})}
              className="flex w-full items-center justify-between gap-3 rounded-[16px] px-3 py-2.5 text-left transition-colors"
              style={{
                backgroundColor: 'var(--md-sys-color-surface-container-lowest)',
              }}
            >
              <span className="text-xs font-medium">Перенос строк</span>
              <M3Switch
                checked={settings.wordWrap}
                reducedMotion={settings.reducedMotion}
                label="Перенос строк"
              />
            </button>

            <button
              type="button"
              onClick={() =>
                onUpdateSettings({reducedMotion: !settings.reducedMotion})
              }
              className="flex w-full items-center justify-between gap-3 rounded-[16px] px-3 py-2.5 text-left transition-colors"
              style={{
                backgroundColor: 'var(--md-sys-color-surface-container-lowest)',
              }}
            >
              <span className="text-xs font-medium">Меньше анимации</span>
              <M3Switch
                checked={settings.reducedMotion}
                reducedMotion={settings.reducedMotion}
                label="Меньше анимации"
              />
            </button>
          </section>

          <hr
            className="border-0"
            style={{
              height: 1,
              backgroundColor: 'var(--md-sys-color-outline-variant)',
              opacity: 0.5,
            }}
          />

          {/* Rust Native Export */}
          <section>
            <h3 className="mb-2 text-xs font-semibold">Код на Rust</h3>
            <p
              className="mb-3 text-[11px] leading-relaxed"
              style={{color: 'var(--md-sys-color-on-surface-variant)'}}
            >
              Нативный десктопный проект на eframe/egui и pulldown-cmark с тем же
              Material 3 интерфейсом.
            </p>
            <button
              type="button"
              onClick={onOpenRustSource}
              className="flex w-full items-center justify-center gap-2 whitespace-nowrap rounded-[14px] px-4 py-2.5 text-xs font-semibold transition-transform active:scale-[0.98]"
              style={{
                backgroundColor: 'var(--md-sys-color-primary-container)',
                color: 'var(--md-sys-color-on-primary-container)',
              }}
            >
              <Code2 className="h-4 w-4" />
              <span>Открыть файлы .rs</span>
            </button>
          </section>
        </motion.aside>
      )}
    </AnimatePresence>
  );
}
