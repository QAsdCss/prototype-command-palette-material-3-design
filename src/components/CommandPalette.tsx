import React, {useEffect, useMemo, useRef, useState} from 'react';
import {
  ArrowLeft,
  ChevronRight,
  CornerDownLeft,
  Pin,
  Search,
  X,
} from 'lucide-react';
import {AnimatePresence, motion} from 'motion/react';
import {BASE_COMMANDS, CATEGORY_TABS, SUBMENUS} from '../data/commands';
import {
  CommandItem,
  DensityMode,
  M3SeedTheme,
  PaletteCategory,
} from '../types/palette';
import {CommandIcon} from './CommandIcon';
import {M3Switch} from './M3Switch';

export interface PalettePrototypeState {
  darkMode: boolean;
  seedTheme: M3SeedTheme;
  density: DensityMode;
  reducedMotion: boolean;
  previewPane: boolean;
  focusMode: boolean;
}

interface CommandPaletteProps {
  isOpen: boolean;
  onClose: () => void;
  query: string;
  onQueryChange: (q: string) => void;
  activeCategory: PaletteCategory;
  onCategoryChange: (c: PaletteCategory) => void;
  activeSubmenuId: string | null;
  onSubmenuChange: (id: string | null) => void;
  state: PalettePrototypeState;
  recentIds: string[];
  pinnedIds: string[];
  onTogglePin: (id: string) => void;
  onExecute: (item: CommandItem) => void;
  embedded?: boolean;
}

interface FuzzyResult {
  matched: boolean;
  score: number;
  indices: number[];
}

function fuzzyMatch(text: string, pattern: string): FuzzyResult {
  const cleanPattern = pattern.trim().toLowerCase();
  if (!cleanPattern) {
    return {matched: true, score: 0, indices: []};
  }
  const lower = text.toLowerCase();
  const directIdx = lower.indexOf(cleanPattern);
  if (directIdx !== -1) {
    const indices = Array.from(
      {length: cleanPattern.length},
      (_, i) => directIdx + i,
    );
    return {
      matched: true,
      score: 120 - directIdx * 2,
      indices,
    };
  }

  let pIdx = 0;
  const indices: number[] = [];
  let consecutive = 0;
  let score = 0;

  for (let i = 0; i < lower.length && pIdx < cleanPattern.length; i++) {
    if (lower[i] === cleanPattern[pIdx]) {
      indices.push(i);
      consecutive += 1;
      score += 10 + consecutive * 4;
      pIdx += 1;
    } else {
      consecutive = 0;
    }
  }

  if (pIdx === cleanPattern.length) {
    return {matched: true, score, indices};
  }
  return {matched: false, score: -1, indices: []};
}

function HighlightedText({
  text,
  indices,
  isActive,
}: {
  text: string;
  indices: number[];
  isActive: boolean;
}) {
  if (!indices.length) {
    return <>{text}</>;
  }
  const idxSet = new Set(indices);
  return (
    <>
      {text.split('').map((ch, i) =>
        idxSet.has(i) ? (
          <span
            key={i}
            className="font-bold underline decoration-2 underline-offset-2"
            style={{
              color: isActive
                ? 'var(--md-sys-color-on-secondary-container)'
                : 'var(--md-sys-color-primary)',
            }}
          >
            {ch}
          </span>
        ) : (
          <React.Fragment key={i}>{ch}</React.Fragment>
        ),
      )}
    </>
  );
}

export function CommandPalette({
  isOpen,
  onClose,
  query,
  onQueryChange,
  activeCategory,
  onCategoryChange,
  activeSubmenuId,
  onSubmenuChange,
  state,
  recentIds,
  pinnedIds,
  onTogglePin,
  onExecute,
  embedded = true,
}: CommandPaletteProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const [selectedIndex, setSelectedIndex] = useState(0);

  const activeSubmenu = activeSubmenuId ? SUBMENUS[activeSubmenuId] : null;

  // Detect prefix routing (`>`, `@`, `#`) when at root level
  const parsedQuery = useMemo(() => {
    if (activeSubmenu) {
      return {prefix: null as string | null, term: query};
    }
    const trimmed = query.trimStart();
    if (trimmed.startsWith('>')) {
      return {prefix: '>', term: trimmed.slice(1).trimStart()};
    }
    if (trimmed.startsWith('@')) {
      return {prefix: '@', term: trimmed.slice(1).trimStart()};
    }
    if (trimmed.startsWith('#')) {
      return {prefix: '#', term: trimmed.slice(1).trimStart()};
    }
    return {prefix: null as string | null, term: query};
  }, [query, activeSubmenu]);

  const effectiveCategory: PaletteCategory = useMemo(() => {
    if (parsedQuery.prefix === '>') return 'actions';
    if (parsedQuery.prefix === '@') return 'files';
    if (parsedQuery.prefix === '#') return 'settings';
    return activeCategory;
  }, [parsedQuery.prefix, activeCategory]);

  // Filter and group commands
  const {groups, flatItems, matchIndicesMap} = useMemo(() => {
    const source = activeSubmenu ? activeSubmenu.items : BASE_COMMANDS;
    const indicesMap = new Map<string, number[]>();

    const scored = source
      .filter((item) => {
        if (activeSubmenu) return true;
        if (effectiveCategory === 'all') return true;
        return item.category === effectiveCategory;
      })
      .map((item) => {
        const titleRes = fuzzyMatch(item.title, parsedQuery.term);
        const subRes = fuzzyMatch(item.subtitle, parsedQuery.term);
        const kwMatch = item.keywords.some((kw) =>
          kw.toLowerCase().includes(parsedQuery.term.trim().toLowerCase()),
        );

        const matched =
          !parsedQuery.term.trim() ||
          titleRes.matched ||
          subRes.matched ||
          kwMatch;

        const score =
          (titleRes.matched ? titleRes.score + 50 : 0) +
          (subRes.matched ? subRes.score : 0) +
          (kwMatch ? 25 : 0);

        if (titleRes.matched && titleRes.indices.length > 0) {
          indicesMap.set(item.id, titleRes.indices);
        }

        return {item, matched, score};
      })
      .filter((entry) => entry.matched);

    if (parsedQuery.term.trim()) {
      scored.sort((a, b) => b.score - a.score);
    }

    const groupedList: {label: string; items: CommandItem[]}[] = [];

    if (!activeSubmenu && !parsedQuery.term.trim() && effectiveCategory === 'all') {
      const pinnedItems = scored
        .map((s) => s.item)
        .filter((item) => pinnedIds.includes(item.id));
      if (pinnedItems.length > 0) {
        groupedList.push({label: 'Закреплённые', items: pinnedItems});
      }

      const recentItems = recentIds
        .map((id) => scored.find((s) => s.item.id === id)?.item)
        .filter((item): item is CommandItem => Boolean(item))
        .filter((item) => !pinnedIds.includes(item.id))
        .slice(0, 3);
      if (recentItems.length > 0) {
        groupedList.push({label: 'Недавние', items: recentItems});
      }

      const shownIds = new Set([
        ...pinnedItems.map((i) => i.id),
        ...recentItems.map((i) => i.id),
      ]);

      const groupMap = new Map<string, CommandItem[]>();
      for (const {item} of scored) {
        if (shownIds.has(item.id)) continue;
        const arr = groupMap.get(item.groupLabel) ?? [];
        arr.push(item);
        groupMap.set(item.groupLabel, arr);
      }
      groupMap.forEach((items, label) => {
        groupedList.push({label, items});
      });
    } else {
      const groupMap = new Map<string, CommandItem[]>();
      for (const {item} of scored) {
        const arr = groupMap.get(item.groupLabel) ?? [];
        arr.push(item);
        groupMap.set(item.groupLabel, arr);
      }
      groupMap.forEach((items, label) => {
        groupedList.push({label, items});
      });
    }

    const flat = groupedList.flatMap((g) => g.items);
    return {groups: groupedList, flatItems: flat, matchIndicesMap: indicesMap};
  }, [
    activeSubmenu,
    effectiveCategory,
    parsedQuery.term,
    pinnedIds,
    recentIds,
  ]);

  // Keep selected index valid
  useEffect(() => {
    setSelectedIndex(0);
  }, [query, effectiveCategory, activeSubmenuId]);

  useEffect(() => {
    if (isOpen) {
      const timer = setTimeout(() => {
        inputRef.current?.focus();
      }, 40);
      return () => clearTimeout(timer);
    }
  }, [isOpen, activeSubmenuId]);

  // Ensure active row scrolls into view
  useEffect(() => {
    const activeItem = flatItems[selectedIndex];
    if (!activeItem || !listRef.current) return;
    const el = listRef.current.querySelector<HTMLElement>(
      `[data-cmd-id="${activeItem.id}"]`,
    );
    el?.scrollIntoView({block: 'nearest'});
  }, [selectedIndex, flatItems]);

  const activeItem = flatItems[selectedIndex] ?? null;

  const getToggleState = (item: CommandItem): boolean => {
    if (!item.toggleKey) return false;
    return state[item.toggleKey];
  };

  const isThemeActive = (item: CommandItem): boolean => {
    return item.kind === 'theme' && item.seedValue === state.seedTheme;
  };

  const isDensityActive = (item: CommandItem): boolean => {
    if (item.id === 'density-comfortable') return state.density === 'comfortable';
    if (item.id === 'density-compact') return state.density === 'compact';
    return false;
  };

  const handleSelectItem = (item: CommandItem) => {
    if (item.kind === 'submenu' && item.submenuId) {
      onQueryChange('');
      onSubmenuChange(item.submenuId);
      return;
    }
    onExecute(item);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (flatItems.length === 0) return;
      setSelectedIndex((prev) => (prev + 1) % flatItems.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (flatItems.length === 0) return;
      setSelectedIndex((prev) => (prev - 1 + flatItems.length) % flatItems.length);
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (activeItem) {
        handleSelectItem(activeItem);
      }
    } else if (e.key === 'Backspace' && query === '' && activeSubmenuId) {
      e.preventDefault();
      onSubmenuChange(null);
    } else if (e.key === 'Tab' && !activeSubmenu) {
      e.preventDefault();
      const idx = CATEGORY_TABS.findIndex((t) => t.id === effectiveCategory);
      const next = CATEGORY_TABS[(idx + 1) % CATEGORY_TABS.length];
      onCategoryChange(next.id);
    } else if (
      (e.metaKey || e.ctrlKey) &&
      e.key.toLowerCase() === 'p' &&
      activeItem
    ) {
      e.preventDefault();
      onTogglePin(activeItem.id);
    } else if (e.key === 'Escape') {
      e.preventDefault();
      if (activeSubmenuId) {
        onSubmenuChange(null);
        onQueryChange('');
      } else if (query) {
        onQueryChange('');
      } else {
        onClose();
      }
    }
  };

  const springTransition = state.reducedMotion
    ? {duration: 0}
    : {type: 'spring' as const, stiffness: 420, damping: 32, mass: 0.85};

  const fastTransition = state.reducedMotion
    ? {duration: 0}
    : {duration: 0.16, ease: [0.16, 1, 0.3, 1] as const};

  const isCompact = state.density === 'compact';

  const prefixLabel =
    parsedQuery.prefix === '>'
      ? 'Действия'
      : parsedQuery.prefix === '@'
        ? 'Файлы'
        : parsedQuery.prefix === '#'
          ? 'Настройки'
          : null;

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          key="m3-command-palette"
          initial={state.reducedMotion ? {opacity: 0} : {opacity: 0, scale: 0.96, y: 12}}
          animate={{opacity: 1, scale: 1, y: 0}}
          exit={state.reducedMotion ? {opacity: 0} : {opacity: 0, scale: 0.97, y: 8}}
          transition={springTransition}
          role="dialog"
          aria-label="Командная палитра Material 3"
          className={`w-full overflow-hidden rounded-[28px] transition-colors duration-200 ${
            state.previewPane ? 'max-w-[820px]' : 'max-w-[640px]'
          }`}
          style={{
            backgroundColor: 'var(--md-sys-color-surface-container-low)',
            color: 'var(--md-sys-color-on-surface)',
            boxShadow: embedded
              ? '0 24px 60px -16px rgba(10, 12, 24, 0.22), 0 0 0 1px var(--md-sys-color-outline-variant)'
              : '0 28px 72px -12px rgba(10, 12, 24, 0.35), 0 0 0 1px var(--md-sys-color-outline-variant)',
          }}
        >
          {/* Top Search Dock */}
          <div className="p-3 pb-2">
            <div
              className="flex items-center gap-3 rounded-[20px] px-4 py-3 transition-colors duration-150"
              style={{
                backgroundColor: 'var(--md-sys-color-surface-container-highest)',
              }}
            >
              {activeSubmenu ? (
                <button
                  type="button"
                  onClick={() => {
                    onSubmenuChange(null);
                    onQueryChange('');
                  }}
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[12px] transition-colors hover:opacity-85 focus-visible:outline-2"
                  style={{
                    backgroundColor: 'var(--md-sys-color-secondary-container)',
                    color: 'var(--md-sys-color-on-secondary-container)',
                  }}
                  title="Назад (Backspace)"
                >
                  <ArrowLeft className="h-4 w-4" />
                </button>
              ) : (
                <Search
                  className="h-[18px] w-[18px] shrink-0"
                  style={{color: 'var(--md-sys-color-primary)'}}
                />
              )}

              {activeSubmenu && (
                <span
                  className="shrink-0 whitespace-nowrap rounded-[10px] px-2.5 py-1 text-xs font-semibold"
                  style={{
                    backgroundColor: 'var(--md-sys-color-primary-container)',
                    color: 'var(--md-sys-color-on-primary-container)',
                  }}
                >
                  {activeSubmenu.title}
                </span>
              )}

              {!activeSubmenu && prefixLabel && (
                <span
                  className="shrink-0 whitespace-nowrap rounded-[10px] px-2.5 py-1 text-xs font-semibold"
                  style={{
                    backgroundColor: 'var(--md-sys-color-primary-container)',
                    color: 'var(--md-sys-color-on-primary-container)',
                  }}
                >
                  {parsedQuery.prefix} {prefixLabel}
                </span>
              )}

              <input
                ref={inputRef}
                type="text"
                value={query}
                onChange={(e) => onQueryChange(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder={
                  activeSubmenu
                    ? activeSubmenu.placeholder
                    : 'Поиск команд, файлов (@) или настроек (#)...'
                }
                aria-label="Поиск по командам"
                className="min-w-0 flex-1 bg-transparent text-[14px] font-medium outline-none placeholder:opacity-65"
                style={{
                  color: 'var(--md-sys-color-on-surface)',
                }}
              />

              {query && (
                <button
                  type="button"
                  onClick={() => {
                    onQueryChange('');
                    inputRef.current?.focus();
                  }}
                  className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full transition-colors hover:opacity-80"
                  style={{
                    backgroundColor: 'var(--md-sys-color-surface-container)',
                    color: 'var(--md-sys-color-on-surface-variant)',
                  }}
                  aria-label="Очистить поиск"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}

              <button
                type="button"
                onClick={() => {
                  if (activeSubmenuId) {
                    onSubmenuChange(null);
                    onQueryChange('');
                  } else {
                    onClose();
                  }
                }}
                className="shrink-0 whitespace-nowrap rounded-[10px] px-2 py-1 text-[11px] font-medium transition-opacity hover:opacity-80"
                style={{
                  backgroundColor: 'var(--md-sys-color-surface-container)',
                  color: 'var(--md-sys-color-on-surface-variant)',
                }}
              >
                Esc
              </button>
            </div>

            {/* Category Segmented Tabs (root level only) */}
            {!activeSubmenu && (
              <div
                className="mt-2.5 flex items-center gap-1 overflow-x-auto rounded-[16px] p-1"
                style={{
                  backgroundColor: 'var(--md-sys-color-surface-container)',
                }}
                role="tablist"
                aria-label="Категории команд"
              >
                {CATEGORY_TABS.map((tab) => {
                  const isTabActive = effectiveCategory === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      role="tab"
                      aria-selected={isTabActive}
                      onClick={() => {
                        if (parsedQuery.prefix) {
                          onQueryChange(parsedQuery.term);
                        }
                        onCategoryChange(tab.id);
                        inputRef.current?.focus();
                      }}
                      className="relative z-10 flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-[12px] px-3 py-1.5 text-xs font-medium transition-colors duration-150"
                      style={{
                        color: isTabActive
                          ? 'var(--md-sys-color-on-secondary-container)'
                          : 'var(--md-sys-color-on-surface-variant)',
                      }}
                    >
                      {isTabActive && (
                        <motion.span
                          layoutId="m3-palette-tab-indicator"
                          transition={springTransition}
                          className="absolute inset-0 -z-10 rounded-[12px]"
                          style={{
                            backgroundColor:
                              'var(--md-sys-color-secondary-container)',
                          }}
                        />
                      )}
                      <span>{tab.label}</span>
                      {tab.prefix && (
                        <span className="text-[10px] opacity-60">
                          {tab.prefix}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Main Body: Command List + Optional Preview Pane */}
          <div className="flex min-h-[340px] max-h-[420px]">
            {/* Scrollable Command List */}
            <div
              ref={listRef}
              className="m3-scroll flex-1 overflow-y-auto px-3 pb-3 pt-1"
            >
              {flatItems.length === 0 ? (
                <div className="flex h-[280px] flex-col items-center justify-center px-6 text-center">
                  <div
                    className="mb-3 flex h-12 w-12 items-center justify-center rounded-[16px]"
                    style={{
                      backgroundColor: 'var(--md-sys-color-surface-container-high)',
                      color: 'var(--md-sys-color-on-surface-variant)',
                    }}
                  >
                    <Search className="h-5 w-5" />
                  </div>
                  <p className="text-sm font-semibold">
                    Совпадений не найдено
                  </p>
                  <p
                    className="mt-1 max-w-xs text-xs leading-relaxed"
                    style={{color: 'var(--md-sys-color-on-surface-variant)'}}
                  >
                    Попробуйте изменить запрос или сбросить фильтр категории.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      onQueryChange('');
                      onCategoryChange('all');
                      inputRef.current?.focus();
                    }}
                    className="mt-4 whitespace-nowrap rounded-[14px] px-4 py-2 text-xs font-semibold transition-transform active:scale-95"
                    style={{
                      backgroundColor: 'var(--md-sys-color-primary)',
                      color: 'var(--md-sys-color-on-primary)',
                    }}
                  >
                    Сбросить фильтр
                  </button>
                </div>
              ) : (
                <div className="space-y-3.5">
                  {groups.map((group) => (
                    <div key={group.label}>
                      <div
                        className="mb-1.5 flex items-center justify-between px-2 text-[11px] font-medium"
                        style={{color: 'var(--md-sys-color-on-surface-variant)'}}
                      >
                        <span>{group.label}</span>
                        <span className="tabular-nums opacity-70">
                          {group.items.length}
                        </span>
                      </div>

                      {/* M3 Expressive Segmented Group Container */}
                      <div className="flex flex-col gap-[2px]">
                        {group.items.map((item, idx) => {
                          const globalIdx = flatItems.findIndex(
                            (f) => f.id === item.id,
                          );
                          const isSelected = globalIdx === selectedIndex;
                          const isFirst = idx === 0;
                          const isLast = idx === group.items.length - 1;
                          const isPinned = pinnedIds.includes(item.id);
                          const matchedIndices =
                            matchIndicesMap.get(item.id) ?? [];

                          // M3 Expressive segmented corner radius morphing
                          let radiusClass = 'rounded-[6px]';
                          if (isSelected) {
                            radiusClass = 'rounded-[18px]';
                          } else if (isFirst && isLast) {
                            radiusClass = 'rounded-[18px]';
                          } else if (isFirst) {
                            radiusClass = 'rounded-t-[18px] rounded-b-[6px]';
                          } else if (isLast) {
                            radiusClass = 'rounded-t-[6px] rounded-b-[18px]';
                          }

                          const themeSelected = isThemeActive(item);
                          const densitySelected = isDensityActive(item);

                          return (
                            <motion.div
                              key={item.id}
                              data-cmd-id={item.id}
                              layout={!state.reducedMotion}
                              transition={fastTransition}
                              onMouseEnter={() => {
                                if (globalIdx !== -1) setSelectedIndex(globalIdx);
                              }}
                              onClick={() => handleSelectItem(item)}
                              role="option"
                              aria-selected={isSelected}
                              className={`group relative flex cursor-pointer items-center gap-3 px-3 transition-all duration-150 ${radiusClass} ${
                                isCompact ? 'py-2' : 'py-2.5'
                              }`}
                              style={{
                                backgroundColor: isSelected
                                  ? 'var(--md-sys-color-secondary-container)'
                                  : 'var(--md-sys-color-surface-container-lowest)',
                                color: isSelected
                                  ? 'var(--md-sys-color-on-secondary-container)'
                                  : 'var(--md-sys-color-on-surface)',
                              }}
                            >
                              {/* Leading M3 Icon Container */}
                              <div
                                className={`flex shrink-0 items-center justify-center transition-colors duration-150 ${
                                  isCompact
                                    ? 'h-8 w-8 rounded-[10px]'
                                    : 'h-9 w-9 rounded-[12px]'
                                }`}
                                style={{
                                  backgroundColor: isSelected
                                    ? 'var(--md-sys-color-primary)'
                                    : 'var(--md-sys-color-surface-container)',
                                  color: isSelected
                                    ? 'var(--md-sys-color-on-primary)'
                                    : 'var(--md-sys-color-on-surface-variant)',
                                }}
                              >
                                <CommandIcon
                                  name={item.iconName}
                                  className="h-4 w-4"
                                />
                              </div>

                              {/* Title + Subtitle / Unboxed Metadata */}
                              <div className="min-w-0 flex-1">
                                <div className="flex items-center gap-2">
                                  <span className="truncate text-[13px] font-semibold">
                                    <HighlightedText
                                      text={item.title}
                                      indices={matchedIndices}
                                      isActive={isSelected}
                                    />
                                  </span>
                                  {(themeSelected || densitySelected) && (
                                    <span
                                      className="shrink-0 text-[11px] font-semibold"
                                      style={{
                                        color: 'var(--md-sys-color-primary)',
                                      }}
                                    >
                                      · Активно
                                    </span>
                                  )}
                                </div>
                                {!isCompact && (
                                  <div
                                    className="mt-0.5 truncate text-[11px]"
                                    style={{
                                      color: isSelected
                                        ? 'var(--md-sys-color-on-secondary-container)'
                                        : 'var(--md-sys-color-on-surface-variant)',
                                      opacity: isSelected ? 0.88 : 0.85,
                                    }}
                                  >
                                    {item.subtitle}
                                  </div>
                                )}
                              </div>

                              {/* Right Affordances */}
                              <div className="flex shrink-0 items-center gap-2">
                                {!activeSubmenu && (isPinned || isSelected) && (
                                  <button
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      onTogglePin(item.id);
                                    }}
                                    title={
                                      isPinned
                                        ? 'Открепить (⌘P)'
                                        : 'Закрепить (⌘P)'
                                    }
                                    className="flex h-7 w-7 items-center justify-center rounded-[10px] transition-opacity hover:opacity-100"
                                    style={{
                                      backgroundColor: isPinned
                                        ? 'var(--md-sys-color-primary-container)'
                                        : 'transparent',
                                      color: isPinned
                                        ? 'var(--md-sys-color-on-primary-container)'
                                        : 'var(--md-sys-color-on-surface-variant)',
                                      opacity: isPinned ? 1 : 0.7,
                                    }}
                                  >
                                    <Pin className="h-3.5 w-3.5" />
                                  </button>
                                )}

                                {item.kind === 'toggle' && (
                                  <M3Switch
                                    checked={getToggleState(item)}
                                    reducedMotion={state.reducedMotion}
                                    label={item.title}
                                  />
                                )}

                                {item.kind === 'submenu' && (
                                  <ChevronRight className="h-4 w-4 opacity-70" />
                                )}

                                {item.shortcut && item.shortcut.length > 0 && (
                                  <div className="hidden items-center gap-1 sm:flex">
                                    {item.shortcut.map((key, kIdx) => (
                                      <kbd
                                        key={kIdx}
                                        className="inline-flex min-w-[22px] items-center justify-center rounded-[7px] px-1.5 py-0.5 text-[11px] font-medium tabular-nums"
                                        style={{
                                          backgroundColor: isSelected
                                            ? 'var(--md-sys-color-surface-container-lowest)'
                                            : 'var(--md-sys-color-surface-container)',
                                          color:
                                            'var(--md-sys-color-on-surface-variant)',
                                        }}
                                      >
                                        {key}
                                      </kbd>
                                    ))}
                                  </div>
                                )}
                              </div>
                            </motion.div>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Optional Right Preview Inspector inside Palette */}
            {state.previewPane && activeItem && (
              <div
                className="hidden w-[250px] shrink-0 flex-col justify-between p-3 pt-1 md:flex"
              >
                <div
                  className="flex h-full flex-col justify-between rounded-[18px] p-4"
                  style={{
                    backgroundColor: 'var(--md-sys-color-surface-container)',
                  }}
                >
                  <div>
                    <div
                      className="mb-3 flex h-10 w-10 items-center justify-center rounded-[12px]"
                      style={{
                        backgroundColor: 'var(--md-sys-color-primary-container)',
                        color: 'var(--md-sys-color-on-primary-container)',
                      }}
                    >
                      <CommandIcon name={activeItem.iconName} className="h-5 w-5" />
                    </div>

                    <div className="text-[13px] font-semibold leading-snug">
                      {activeItem.previewTokens?.label ?? activeItem.title}
                    </div>

                    {activeItem.meta && (
                      <div
                        className="mt-1 text-[11px]"
                        style={{color: 'var(--md-sys-color-on-surface-variant)'}}
                      >
                        {activeItem.meta}
                      </div>
                    )}

                    <p
                      className="mt-3 text-[11px] leading-relaxed"
                      style={{color: 'var(--md-sys-color-on-surface-variant)'}}
                    >
                      {activeItem.previewTokens?.detail ?? activeItem.subtitle}
                    </p>

                    {activeItem.previewTokens?.swatches && (
                      <div className="mt-4 flex items-center gap-2">
                        {activeItem.previewTokens.swatches.map((hex) => (
                          <span
                            key={hex}
                            title={hex}
                            className="h-6 w-6 rounded-[8px]"
                            style={{
                              backgroundColor: hex,
                              boxShadow:
                                'inset 0 0 0 1px rgba(128,128,128,0.22)',
                            }}
                          />
                        ))}
                      </div>
                    )}

                    {activeItem.previewTokens?.snippet && (
                      <pre
                        className="mt-4 overflow-x-auto rounded-[12px] p-2.5 text-[10px] leading-relaxed"
                        style={{
                          backgroundColor:
                            'var(--md-sys-color-surface-container-lowest)',
                          color: 'var(--md-sys-color-on-surface)',
                        }}
                      >
                        {activeItem.previewTokens.snippet}
                      </pre>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => handleSelectItem(activeItem)}
                    className="mt-4 flex w-full items-center justify-center gap-2 whitespace-nowrap rounded-[12px] px-3 py-2 text-xs font-semibold transition-transform active:scale-95"
                    style={{
                      backgroundColor: 'var(--md-sys-color-primary)',
                      color: 'var(--md-sys-color-on-primary)',
                    }}
                  >
                    <CornerDownLeft className="h-3.5 w-3.5" />
                    <span>
                      {activeItem.kind === 'submenu'
                        ? 'Открыть список'
                        : activeItem.kind === 'toggle'
                          ? 'Переключить'
                          : 'Выполнить'}
                    </span>
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* M3 Expressive Bottom Action Strip */}
          <div
            className="flex items-center justify-between gap-4 px-4 py-2.5 text-[11px]"
            style={{
              backgroundColor: 'var(--md-sys-color-surface-container)',
              color: 'var(--md-sys-color-on-surface-variant)',
            }}
          >
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
              <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
                <kbd
                  className="rounded-[6px] px-1.5 py-0.5 text-[10px]"
                  style={{
                    backgroundColor:
                      'var(--md-sys-color-surface-container-highest)',
                  }}
                >
                  ↑↓
                </kbd>
                <span>Выбор</span>
              </span>
              <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
                <kbd
                  className="rounded-[6px] px-1.5 py-0.5 text-[10px]"
                  style={{
                    backgroundColor:
                      'var(--md-sys-color-surface-container-highest)',
                  }}
                >
                  ↵
                </kbd>
                <span>Выполнить</span>
              </span>
              <span className="hidden items-center gap-1.5 whitespace-nowrap sm:inline-flex">
                <kbd
                  className="rounded-[6px] px-1.5 py-0.5 text-[10px]"
                  style={{
                    backgroundColor:
                      'var(--md-sys-color-surface-container-highest)',
                  }}
                >
                  ⇥
                </kbd>
                <span>Категория</span>
              </span>
              {activeSubmenu && (
                <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
                  <kbd
                    className="rounded-[6px] px-1.5 py-0.5 text-[10px]"
                    style={{
                      backgroundColor:
                        'var(--md-sys-color-surface-container-highest)',
                    }}
                  >
                    ⌫
                  </kbd>
                  <span>Назад</span>
                </span>
              )}
            </div>

            <div className="shrink-0 whitespace-nowrap tabular-nums">
              {flatItems.length}{' '}
              {flatItems.length === 1
                ? 'команда'
                : flatItems.length >= 2 && flatItems.length <= 4
                  ? 'команды'
                  : 'команд'}
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
