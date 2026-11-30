import {useCallback, useEffect, useState} from 'react';
import {CheckCircle2, Command, Search, Sparkles} from 'lucide-react';
import {AnimatePresence, motion} from 'motion/react';
import {
  CommandPalette,
  PalettePrototypeState,
} from './components/CommandPalette';
import {PrototypeInspector} from './components/PrototypeInspector';
import {SEED_PRESETS} from './data/commands';
import {
  CommandItem,
  DensityMode,
  ExecutionEntry,
  M3SeedTheme,
  PaletteCategory,
} from './types/palette';

const INITIAL_STATE: PalettePrototypeState = {
  darkMode: false,
  seedTheme: 'indigo',
  density: 'comfortable',
  reducedMotion: false,
  previewPane: true,
  focusMode: false,
};

function formatNow(): string {
  const d = new Date();
  return d.toLocaleTimeString('ru-RU', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
}

export default function App() {
  const [state, setState] = useState<PalettePrototypeState>(INITIAL_STATE);
  const [isPaletteOpen, setIsPaletteOpen] = useState(true);
  const [query, setQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState<PaletteCategory>('all');
  const [activeSubmenuId, setActiveSubmenuId] = useState<string | null>(null);
  const [recentIds, setRecentIds] = useState<string[]>([
    'cmd-theme-menu',
    'cmd-toggle-dark',
  ]);
  const [pinnedIds, setPinnedIds] = useState<string[]>(['cmd-copy-tokens']);
  const [logs, setLogs] = useState<ExecutionEntry[]>([]);
  const [snackbar, setSnackbar] = useState<string | null>(null);

  // Sync dark mode and M3 seed theme attributes on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (state.darkMode) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    root.setAttribute('data-m3-seed', state.seedTheme);
  }, [state.darkMode, state.seedTheme]);

  // Snackbar auto-dismiss
  useEffect(() => {
    if (!snackbar) return;
    const t = setTimeout(() => setSnackbar(null), 2800);
    return () => clearTimeout(t);
  }, [snackbar]);

  const appendLog = useCallback(
    (commandTitle: string, category: string, detail: string) => {
      setLogs((prev) => [
        {
          id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          commandTitle,
          category,
          detail,
          timestamp: formatNow(),
        },
        ...prev.slice(0, 19),
      ]);
    },
    [],
  );

  const openPaletteWith = useCallback(
    (opts?: {prefix?: string; submenuId?: string | null}) => {
      setIsPaletteOpen(true);
      if (opts?.submenuId !== undefined) {
        setActiveSubmenuId(opts.submenuId);
        setQuery('');
      } else if (opts?.prefix !== undefined) {
        setActiveSubmenuId(null);
        setActiveCategory('all');
        setQuery(opts.prefix);
      }
    },
    [],
  );

  // Global keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const mod = e.metaKey || e.ctrlKey;
      if (mod && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setIsPaletteOpen((prev) => !prev);
      } else if (mod && e.key.toLowerCase() === 'd') {
        e.preventDefault();
        setState((prev) => ({...prev, darkMode: !prev.darkMode}));
      } else if (mod && e.key.toLowerCase() === 'i') {
        e.preventDefault();
        setState((prev) => ({...prev, previewPane: !prev.previewPane}));
      } else if (mod && e.key === '.') {
        e.preventDefault();
        setState((prev) => ({...prev, focusMode: !prev.focusMode}));
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const handleTogglePin = (id: string) => {
    setPinnedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [id, ...prev],
    );
  };

  const handleCopyTokens = async () => {
    const styles = getComputedStyle(document.documentElement);
    const vars = [
      '--md-sys-color-primary',
      '--md-sys-color-on-primary',
      '--md-sys-color-primary-container',
      '--md-sys-color-secondary-container',
      '--md-sys-color-surface',
      '--md-sys-color-surface-container-low',
      '--md-sys-color-surface-container',
      '--md-sys-color-surface-container-high',
      '--md-sys-color-on-surface',
    ];
    const cssText = vars
      .map((v) => `  ${v}: ${styles.getPropertyValue(v).trim()};`)
      .join('\n');
    const payload = `:root {\n${cssText}\n}`;

    try {
      await navigator.clipboard.writeText(payload);
      setSnackbar('CSS-токены Material 3 скопированы в буфер обмена');
    } catch {
      setSnackbar('Токены подготовлены (доступ к буферу ограничен)');
    }
  };

  const handleExecuteCommand = (item: CommandItem) => {
    setRecentIds((prev) => [
      item.id,
      ...prev.filter((id) => id !== item.id),
    ]);

    if (item.kind === 'toggle' && item.toggleKey) {
      const key = item.toggleKey;
      setState((prev) => {
        const nextVal = !prev[key];
        const statusText = nextVal ? 'включено' : 'выключено';
        setSnackbar(`${item.title}: ${statusText}`);
        appendLog(item.title, 'Настройки', `Состояние: ${statusText}`);
        return {...prev, [key]: nextVal};
      });
      return;
    }

    if (item.kind === 'theme' && item.seedValue) {
      const seed = item.seedValue;
      setState((prev) => ({...prev, seedTheme: seed}));
      const preset = SEED_PRESETS.find((p) => p.id === seed);
      setSnackbar(`Применена палитра «${preset?.name ?? seed}»`);
      appendLog(item.title, 'Палитра M3', `Активен seed: ${seed}`);
      return;
    }

    if (item.id === 'density-comfortable') {
      setState((prev) => ({...prev, density: 'comfortable'}));
      setSnackbar('Установлена комфортная плотность (56px)');
      appendLog(item.title, 'Макет', 'Шаг списка: 56px');
      return;
    }

    if (item.id === 'density-compact') {
      setState((prev) => ({...prev, density: 'compact'}));
      setSnackbar('Установлена компактная плотность (44px)');
      appendLog(item.title, 'Макет', 'Шаг списка: 44px');
      return;
    }

    if (item.id === 'cmd-copy-tokens') {
      void handleCopyTokens();
      appendLog(item.title, 'Экспорт', `Тема: ${state.seedTheme}`);
      return;
    }

    if (item.id === 'nav-history') {
      setLogs([]);
      setSnackbar('Журнал выполнения очищен');
      return;
    }

    if (item.id === 'nav-tokens') {
      setIsPaletteOpen(false);
      document.getElementById('tokens')?.scrollIntoView({behavior: 'smooth'});
      appendLog(item.title, 'Навигация', 'Переход к карте цветовых ролей');
      return;
    }

    if (item.id === 'nav-shortcuts') {
      setIsPaletteOpen(false);
      document
        .getElementById('shortcuts')
        ?.scrollIntoView({behavior: 'smooth'});
      appendLog(item.title, 'Навигация', 'Открыт справочник клавиш');
      return;
    }

    setSnackbar(`Выполнено: ${item.title}`);
    appendLog(item.title, item.meta ?? 'Команда', 'Успешно обработано');
  };

  const handleResetPrototype = () => {
    setState(INITIAL_STATE);
    setQuery('');
    setActiveCategory('all');
    setActiveSubmenuId(null);
    setLogs([]);
    setIsPaletteOpen(true);
    setSnackbar('Состояние прототипа сброшено');
  };

  const surfaceLevels = [
    {
      name: 'Surface Lowest',
      token: '--md-sys-color-surface-container-lowest',
      usage: 'Активные карточки списка',
    },
    {
      name: 'Surface Low',
      token: '--md-sys-color-surface-container-low',
      usage: 'Корпус палитры и инспектора',
    },
    {
      name: 'Surface Container',
      token: '--md-sys-color-surface-container',
      usage: 'Вложенные блоки и предпросмотр',
    },
    {
      name: 'Surface High',
      token: '--md-sys-color-surface-container-high',
      usage: 'Контейнеры иконок и разделители',
    },
    {
      name: 'Surface Highest',
      token: '--md-sys-color-surface-container-highest',
      usage: 'Поле поиска и клавиши ввода',
    },
  ];

  const activePreset =
    SEED_PRESETS.find((p) => p.id === state.seedTheme) ?? SEED_PRESETS[0];

  return (
    <div
      className="min-h-screen transition-colors duration-200"
      style={{
        backgroundColor: 'var(--md-sys-color-surface)',
        color: 'var(--md-sys-color-on-surface)',
      }}
    >
      {/* Top Bar: strict 3-zone contract */}
      <header
        className="mx-auto flex max-w-[1320px] items-center justify-between gap-8 px-6 py-4"
        style={{
          borderBottom: '1px solid var(--md-sys-color-outline-variant)',
        }}
      >
        <a
          href="#prototype"
          className="shrink-0 whitespace-nowrap text-base font-bold tracking-tight"
        >
          M3 Command Studio
        </a>

        <nav
          className="hidden items-center gap-6 text-xs font-medium md:flex"
          style={{color: 'var(--md-sys-color-on-surface-variant)'}}
        >
          <a
            href="#prototype"
            className="shrink-0 whitespace-nowrap transition-opacity hover:opacity-75"
          >
            Прототип
          </a>
          <a
            href="#tokens"
            className="shrink-0 whitespace-nowrap transition-opacity hover:opacity-75"
          >
            Цветовые роли
          </a>
          <a
            href="#shortcuts"
            className="shrink-0 whitespace-nowrap transition-opacity hover:opacity-75"
          >
            Клавиатура
          </a>
          <button
            type="button"
            onClick={handleResetPrototype}
            className="shrink-0 whitespace-nowrap transition-opacity hover:opacity-75"
          >
            Сбросить
          </button>
        </nav>

        <div className="shrink-0">
          <button
            type="button"
            onClick={() => setIsPaletteOpen((prev) => !prev)}
            className="inline-flex shrink-0 items-center gap-2 whitespace-nowrap rounded-[14px] px-4 py-2 text-xs font-semibold transition-transform active:scale-95"
            style={{
              backgroundColor: 'var(--md-sys-color-primary)',
              color: 'var(--md-sys-color-on-primary)',
            }}
          >
            <Command className="h-3.5 w-3.5" />
            <span>{isPaletteOpen ? 'Скрыть ⌘K' : 'Открыть ⌘K'}</span>
          </button>
        </div>
      </header>

      {/* Main Workspace Stage */}
      <main className="mx-auto max-w-[1320px] px-6 py-8">
        {/* Hero Intro Strip */}
        <section id="prototype" className="mb-8">
          <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
            <div className="max-w-2xl">
              <div
                className="mb-2 flex flex-wrap items-center gap-2 text-xs"
                style={{color: 'var(--md-sys-color-on-surface-variant)'}}
              >
                <span>Material 3 Expressive</span>
                <span aria-hidden="true">·</span>
                <span>JetBrains Mono</span>
                <span aria-hidden="true">·</span>
                <span>Палитра: {activePreset.name}</span>
              </div>
              <h1 className="text-balance text-2xl font-bold tracking-tight sm:text-3xl">
                Интерактивный прототип командной палитры
              </h1>
            </div>

            {state.focusMode && (
              <button
                type="button"
                onClick={() =>
                  setState((prev) => ({...prev, focusMode: false}))
                }
                className="shrink-0 self-start whitespace-nowrap rounded-[14px] px-4 py-2 text-xs font-medium md:self-auto"
                style={{
                  backgroundColor: 'var(--md-sys-color-secondary-container)',
                  color: 'var(--md-sys-color-on-secondary-container)',
                }}
              >
                Выйти из режима фокуса
              </button>
            )}
          </div>
        </section>

        {/* Prototype Stage Grid */}
        <section
          className={`grid items-start gap-6 ${
            state.focusMode
              ? 'grid-cols-1'
              : 'grid-cols-1 lg:grid-cols-[minmax(0,1fr)_350px]'
          }`}
        >
          {/* Left / Center Stage with Live Command Palette */}
          <div
            className="relative flex min-h-[560px] flex-col items-center justify-center rounded-[32px] p-4 sm:p-8 transition-colors duration-200"
            style={{
              backgroundColor: 'var(--md-sys-color-surface-container)',
            }}
          >
            {isPaletteOpen ? (
              <CommandPalette
                isOpen={isPaletteOpen}
                onClose={() => setIsPaletteOpen(false)}
                query={query}
                onQueryChange={setQuery}
                activeCategory={activeCategory}
                onCategoryChange={setActiveCategory}
                activeSubmenuId={activeSubmenuId}
                onSubmenuChange={setActiveSubmenuId}
                state={state}
                recentIds={recentIds}
                pinnedIds={pinnedIds}
                onTogglePin={handleTogglePin}
                onExecute={handleExecuteCommand}
                embedded
              />
            ) : (
              <motion.div
                initial={{opacity: 0, scale: 0.96}}
                animate={{opacity: 1, scale: 1}}
                className="flex flex-col items-center gap-5 py-12 text-center"
              >
                <div
                  className="flex h-14 w-14 items-center justify-center rounded-[20px]"
                  style={{
                    backgroundColor: 'var(--md-sys-color-primary-container)',
                    color: 'var(--md-sys-color-on-primary-container)',
                  }}
                >
                  <Sparkles className="h-6 w-6" />
                </div>
                <div className="max-w-sm">
                  <h2 className="text-base font-bold">
                    Командная палитра свёрнута
                  </h2>
                  <p
                    className="mt-1.5 text-xs leading-relaxed"
                    style={{color: 'var(--md-sys-color-on-surface-variant)'}}
                  >
                    Нажмите кнопку ниже или сочетание ⌘K (Ctrl+K), чтобы снова
                    вызвать палитру.
                  </p>
                </div>

                {/* M3 Expressive Search Launcher Pill */}
                <button
                  type="button"
                  onClick={() => setIsPaletteOpen(true)}
                  className="flex w-full max-w-md items-center justify-between gap-4 rounded-[22px] px-5 py-3.5 text-left transition-transform active:scale-[0.98]"
                  style={{
                    backgroundColor:
                      'var(--md-sys-color-surface-container-lowest)',
                    color: 'var(--md-sys-color-on-surface-variant)',
                    boxShadow: '0 8px 24px -8px rgba(10, 12, 24, 0.14)',
                  }}
                >
                  <span className="flex items-center gap-3 text-xs font-medium">
                    <Search
                      className="h-4 w-4"
                      style={{color: 'var(--md-sys-color-primary)'}}
                    />
                    <span>Открыть командную палитру...</span>
                  </span>
                  <kbd
                    className="rounded-[8px] px-2 py-1 text-[11px] font-semibold"
                    style={{
                      backgroundColor:
                        'var(--md-sys-color-secondary-container)',
                      color: 'var(--md-sys-color-on-secondary-container)',
                    }}
                  >
                    ⌘K
                  </kbd>
                </button>
              </motion.div>
            )}
          </div>

          {/* Right Prototype Inspector */}
          {!state.focusMode && (
            <PrototypeInspector
              darkMode={state.darkMode}
              onToggleDarkMode={() =>
                setState((prev) => ({...prev, darkMode: !prev.darkMode}))
              }
              seedTheme={state.seedTheme}
              onSelectSeed={(seedTheme: M3SeedTheme) =>
                setState((prev) => ({...prev, seedTheme}))
              }
              density={state.density}
              onSelectDensity={(density: DensityMode) =>
                setState((prev) => ({...prev, density}))
              }
              previewPane={state.previewPane}
              onTogglePreviewPane={() =>
                setState((prev) => ({...prev, previewPane: !prev.previewPane}))
              }
              onLaunchPrefix={(prefix) => openPaletteWith({prefix})}
              onOpenThemesSubmenu={() =>
                openPaletteWith({submenuId: 'themes'})
              }
              logs={logs}
              onClearLogs={() => setLogs([])}
            />
          )}
        </section>

        {/* Live M3 Surface Hierarchy Reference */}
        <section id="tokens" className="mt-14">
          <div className="mb-5">
            <h2 className="text-lg font-bold tracking-tight">
              Тональная иерархия поверхностей
            </h2>
            <p
              className="mt-1 text-xs"
              style={{color: 'var(--md-sys-color-on-surface-variant)'}}
            >
              В обновлённом Material 3 глубина передаётся ступенями тона вместо
              жёстких теней и обводок.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
            {surfaceLevels.map((lvl) => (
              <div
                key={lvl.token}
                className="flex flex-col justify-between rounded-[20px] p-4"
                style={{
                  backgroundColor: `var(${lvl.token})`,
                  boxShadow:
                    'inset 0 0 0 1px var(--md-sys-color-outline-variant)',
                }}
              >
                <div className="text-xs font-semibold">{lvl.name}</div>
                <div
                  className="mt-3 text-[11px] leading-relaxed"
                  style={{color: 'var(--md-sys-color-on-surface-variant)'}}
                >
                  {lvl.usage}
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Keyboard & Prefix Map */}
        <section id="shortcuts" className="mt-14 pb-10">
          <div className="mb-5">
            <h2 className="text-lg font-bold tracking-tight">
              Навигация с клавиатуры и префиксы
            </h2>
            <p
              className="mt-1 text-xs"
              style={{color: 'var(--md-sys-color-on-surface-variant)'}}
            >
              Все сценарии внутри прототипа доступны без использования мыши.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            <div
              className="rounded-[22px] p-5"
              style={{
                backgroundColor: 'var(--md-sys-color-surface-container-low)',
              }}
            >
              <h3 className="mb-3 text-xs font-semibold">Горячие клавиши</h3>
              <div className="space-y-2.5 text-xs">
                {[
                  ['⌘K / Ctrl+K', 'Открыть или скрыть палитру'],
                  ['↑ / ↓', 'Перемещение по списку команд'],
                  ['Enter', 'Выполнить команду или открыть подменю'],
                  ['Tab', 'Переключить вкладку категории'],
                  ['⌘P / Ctrl+P', 'Закрепить выбранную команду сверху'],
                  ['Backspace', 'Вернуться из вложенного подменю'],
                ].map(([keys, desc]) => (
                  <div
                    key={keys}
                    className="flex items-center justify-between gap-4"
                  >
                    <span
                      style={{color: 'var(--md-sys-color-on-surface-variant)'}}
                    >
                      {desc}
                    </span>
                    <kbd
                      className="shrink-0 rounded-[8px] px-2 py-1 text-[11px] font-semibold tabular-nums"
                      style={{
                        backgroundColor:
                          'var(--md-sys-color-surface-container-highest)',
                      }}
                    >
                      {keys}
                    </kbd>
                  </div>
                ))}
              </div>
            </div>

            <div
              className="rounded-[22px] p-5"
              style={{
                backgroundColor: 'var(--md-sys-color-surface-container-low)',
              }}
            >
              <h3 className="mb-3 text-xs font-semibold">
                Префиксная фильтрация
              </h3>
              <div className="space-y-2.5 text-xs">
                {[
                  ['> запрос', 'Фильтр только по быстрым действиям'],
                  ['@ запрос', 'Поиск по файлам и спецификациям проекта'],
                  ['# запрос', 'Переключатели интерфейса и токены темы'],
                  ['⌘D / Ctrl+D', 'Быстрое переключение светлой/тёмной темы'],
                  ['⌘I / Ctrl+I', 'Показать или скрыть правый предпросмотр'],
                  ['⌘. / Ctrl+.', 'Включить режим фокуса рабочей области'],
                ].map(([keys, desc]) => (
                  <div
                    key={keys}
                    className="flex items-center justify-between gap-4"
                  >
                    <span
                      style={{color: 'var(--md-sys-color-on-surface-variant)'}}
                    >
                      {desc}
                    </span>
                    <kbd
                      className="shrink-0 rounded-[8px] px-2 py-1 text-[11px] font-semibold tabular-nums"
                      style={{
                        backgroundColor:
                          'var(--md-sys-color-surface-container-highest)',
                      }}
                    >
                      {keys}
                    </kbd>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* M3 Inverse Surface Snackbar */}
      <AnimatePresence>
        {snackbar && (
          <motion.div
            initial={{opacity: 0, y: 16}}
            animate={{opacity: 1, y: 0}}
            exit={{opacity: 0, y: 12}}
            transition={{duration: 0.16, ease: [0.16, 1, 0.3, 1]}}
            role="status"
            aria-live="polite"
            className="fixed bottom-5 left-1/2 z-50 flex -translate-x-1/2 items-center gap-2.5 whitespace-nowrap rounded-[16px] px-4 py-3 text-xs font-medium shadow-lg"
            style={{
              backgroundColor: 'var(--md-sys-color-inverse-surface)',
              color: 'var(--md-sys-color-inverse-on-surface)',
            }}
          >
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span>{snackbar}</span>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
