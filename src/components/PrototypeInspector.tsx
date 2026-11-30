import {Moon, RotateCcw, Sun, Terminal} from 'lucide-react';
import {SEED_PRESETS} from '../data/commands';
import {
  DensityMode,
  ExecutionEntry,
  M3SeedTheme,
} from '../types/palette';

interface PrototypeInspectorProps {
  darkMode: boolean;
  onToggleDarkMode: () => void;
  seedTheme: M3SeedTheme;
  onSelectSeed: (seed: M3SeedTheme) => void;
  density: DensityMode;
  onSelectDensity: (d: DensityMode) => void;
  previewPane: boolean;
  onTogglePreviewPane: () => void;
  onLaunchPrefix: (prefix: string) => void;
  onOpenThemesSubmenu: () => void;
  logs: ExecutionEntry[];
  onClearLogs: () => void;
}

export function PrototypeInspector({
  darkMode,
  onToggleDarkMode,
  seedTheme,
  onSelectSeed,
  density,
  onSelectDensity,
  previewPane,
  onTogglePreviewPane,
  onLaunchPrefix,
  onOpenThemesSubmenu,
  logs,
  onClearLogs,
}: PrototypeInspectorProps) {
  return (
    <aside
      className="flex flex-col gap-4 rounded-[28px] p-5"
      style={{
        backgroundColor: 'var(--md-sys-color-surface-container-low)',
        color: 'var(--md-sys-color-on-surface)',
      }}
      aria-label="Панель управления прототипом"
    >
      {/* Seed & Polarity Controls */}
      <section>
        <div className="mb-3 flex items-center justify-between gap-2">
          <h2 className="text-xs font-semibold whitespace-nowrap">
            Палитра и полярность
          </h2>
          <span
            className="text-[11px] tabular-nums"
            style={{color: 'var(--md-sys-color-on-surface-variant)'}}
          >
            {SEED_PRESETS.length} тем M3
          </span>
        </div>

        {/* M3 Segmented Polarity Switch */}
        <div
          className="mb-3 grid grid-cols-2 gap-1 rounded-[16px] p-1"
          style={{
            backgroundColor: 'var(--md-sys-color-surface-container)',
          }}
          role="group"
          aria-label="Полярность темы"
        >
          <button
            type="button"
            onClick={() => {
              if (darkMode) onToggleDarkMode();
            }}
            className="flex items-center justify-center gap-1.5 whitespace-nowrap rounded-[12px] px-3 py-1.5 text-xs font-medium transition-colors"
            style={{
              backgroundColor: !darkMode
                ? 'var(--md-sys-color-secondary-container)'
                : 'transparent',
              color: !darkMode
                ? 'var(--md-sys-color-on-secondary-container)'
                : 'var(--md-sys-color-on-surface-variant)',
            }}
          >
            <Sun className="h-3.5 w-3.5" />
            <span>Светлая</span>
          </button>
          <button
            type="button"
            onClick={() => {
              if (!darkMode) onToggleDarkMode();
            }}
            className="flex items-center justify-center gap-1.5 whitespace-nowrap rounded-[12px] px-3 py-1.5 text-xs font-medium transition-colors"
            style={{
              backgroundColor: darkMode
                ? 'var(--md-sys-color-secondary-container)'
                : 'transparent',
              color: darkMode
                ? 'var(--md-sys-color-on-secondary-container)'
                : 'var(--md-sys-color-on-surface-variant)',
            }}
          >
            <Moon className="h-3.5 w-3.5" />
            <span>Тёмная</span>
          </button>
        </div>

        <div className="grid grid-cols-2 gap-1.5">
          {SEED_PRESETS.map((preset) => {
            const active = preset.id === seedTheme;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => onSelectSeed(preset.id)}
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
                  style={{
                    boxShadow: 'inset 0 0 0 1px rgba(128,128,128,0.2)',
                  }}
                >
                  <span
                    className="h-full w-1/2"
                    style={{
                      backgroundColor: darkMode
                        ? preset.darkSwatch
                        : preset.lightSwatch,
                    }}
                  />
                  <span
                    className="h-full w-1/2"
                    style={{
                      backgroundColor: preset.containerSwatch,
                    }}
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
          opacity: 0.45,
        }}
      />

      {/* Quick Prototype Triggers */}
      <section>
        <h2 className="mb-2.5 text-xs font-semibold">Быстрые сценарии</h2>
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => onLaunchPrefix('> ')}
            className="whitespace-nowrap rounded-[14px] px-3 py-2 text-left text-xs font-medium transition-colors"
            style={{
              backgroundColor: 'var(--md-sys-color-surface-container)',
              color: 'var(--md-sys-color-on-surface)',
            }}
          >
            &gt; Действия
          </button>
          <button
            type="button"
            onClick={() => onLaunchPrefix('@ ')}
            className="whitespace-nowrap rounded-[14px] px-3 py-2 text-left text-xs font-medium transition-colors"
            style={{
              backgroundColor: 'var(--md-sys-color-surface-container)',
              color: 'var(--md-sys-color-on-surface)',
            }}
          >
            @ Файлы
          </button>
          <button
            type="button"
            onClick={() => onLaunchPrefix('# ')}
            className="whitespace-nowrap rounded-[14px] px-3 py-2 text-left text-xs font-medium transition-colors"
            style={{
              backgroundColor: 'var(--md-sys-color-surface-container)',
              color: 'var(--md-sys-color-on-surface)',
            }}
          >
            # Токены
          </button>
          <button
            type="button"
            onClick={onOpenThemesSubmenu}
            className="whitespace-nowrap rounded-[14px] px-3 py-2 text-left text-xs font-medium transition-colors"
            style={{
              backgroundColor: 'var(--md-sys-color-surface-container)',
              color: 'var(--md-sys-color-on-surface)',
            }}
          >
            Подменю тем
          </button>
        </div>

        {/* Layout controls */}
        <div className="mt-2.5 flex items-center gap-2">
          <button
            type="button"
            onClick={() =>
              onSelectDensity(
                density === 'comfortable' ? 'compact' : 'comfortable',
              )
            }
            className="flex-1 whitespace-nowrap rounded-[14px] px-3 py-2 text-xs font-medium transition-colors"
            style={{
              backgroundColor: 'var(--md-sys-color-surface-container)',
              color: 'var(--md-sys-color-on-surface)',
            }}
          >
            Шаг: {density === 'comfortable' ? '56px' : '44px'}
          </button>
          <button
            type="button"
            onClick={onTogglePreviewPane}
            className="flex-1 whitespace-nowrap rounded-[14px] px-3 py-2 text-xs font-medium transition-colors"
            style={{
              backgroundColor: previewPane
                ? 'var(--md-sys-color-primary-container)'
                : 'var(--md-sys-color-surface-container)',
              color: previewPane
                ? 'var(--md-sys-color-on-primary-container)'
                : 'var(--md-sys-color-on-surface)',
            }}
          >
            Предпросмотр: {previewPane ? 'Вкл' : 'Выкл'}
          </button>
        </div>
      </section>

      <hr
        className="border-0"
        style={{
          height: 1,
          backgroundColor: 'var(--md-sys-color-outline-variant)',
          opacity: 0.45,
        }}
      />

      {/* Execution Feed */}
      <section className="flex min-h-[200px] flex-1 flex-col">
        <div className="mb-2.5 flex items-center justify-between">
          <h2 className="text-xs font-semibold">Журнал выполнения</h2>
          {logs.length > 0 && (
            <button
              type="button"
              onClick={onClearLogs}
              className="inline-flex items-center gap-1 whitespace-nowrap text-[11px] font-medium transition-opacity hover:opacity-75"
              style={{color: 'var(--md-sys-color-primary)'}}
            >
              <RotateCcw className="h-3 w-3" />
              <span>Очистить</span>
            </button>
          )}
        </div>

        {logs.length === 0 ? (
          <div
            className="flex flex-1 flex-col items-center justify-center rounded-[18px] p-5 text-center"
            style={{
              backgroundColor: 'var(--md-sys-color-surface-container)',
              color: 'var(--md-sys-color-on-surface-variant)',
            }}
          >
            <Terminal className="mb-2 h-5 w-5 opacity-70" />
            <p className="text-xs font-medium">Журнал пуст</p>
            <p className="mt-1 text-[11px] leading-relaxed opacity-80">
              Выберите любую команду в палитре и нажмите Enter, чтобы увидеть
              отклик прототипа.
            </p>
          </div>
        ) : (
          <div className="m3-scroll flex max-h-[240px] flex-col gap-[2px] overflow-y-auto">
            {logs.map((entry, idx) => {
              const isFirst = idx === 0;
              const isLast = idx === logs.length - 1;
              let radius = 'rounded-[6px]';
              if (isFirst && isLast) radius = 'rounded-[16px]';
              else if (isFirst) radius = 'rounded-t-[16px] rounded-b-[6px]';
              else if (isLast) radius = 'rounded-t-[6px] rounded-b-[16px]';

              return (
                <div
                  key={entry.id}
                  className={`px-3 py-2.5 ${radius}`}
                  style={{
                    backgroundColor:
                      'var(--md-sys-color-surface-container-lowest)',
                  }}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="truncate text-xs font-semibold">
                      {entry.commandTitle}
                    </span>
                    <span
                      className="shrink-0 text-[10px] tabular-nums"
                      style={{color: 'var(--md-sys-color-on-surface-variant)'}}
                    >
                      {entry.timestamp}
                    </span>
                  </div>
                  <div
                    className="mt-0.5 truncate text-[11px]"
                    style={{color: 'var(--md-sys-color-on-surface-variant)'}}
                  >
                    {entry.category} · {entry.detail}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </aside>
  );
}
