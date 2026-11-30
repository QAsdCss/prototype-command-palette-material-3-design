import React, {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {
  CheckCircle2,
  Download,
  FileText,
  Maximize2,
  Minimize2,
  Minus,
  PanelLeft,
  Plus,
  Search,
  Settings,
  Trash2,
  Undo2,
  X,
} from 'lucide-react';
import {AnimatePresence, motion} from 'motion/react';
import {MarkdownRenderer} from './components/MarkdownRenderer';
import {RustSourceModal} from './components/RustSourceModal';
import {SettingsDrawer} from './components/SettingsDrawer';
import {SEED_PRESETS} from './data/commands';
import {DEFAULT_NOTES} from './data/defaultNotes';
import {
  NotepadSettings,
  NoteItem,
  ViewMode,
  WindowState,
} from './types/notepad';

const STORAGE_NOTES_KEY = 'm3-mono-notepad-notes-v1';
const STORAGE_SETTINGS_KEY = 'm3-mono-notepad-settings-v1';

const INITIAL_SETTINGS: NotepadSettings = {
  darkMode: false,
  seedTheme: 'baseline',
  fontSize: 14,
  lineNumbers: true,
  wordWrap: true,
  reducedMotion: false,
};

function loadInitialNotes(): NoteItem[] {
  try {
    const raw = localStorage.getItem(STORAGE_NOTES_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as NoteItem[];
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
  } catch {
    // Ignore storage errors
  }
  return DEFAULT_NOTES;
}

function loadInitialSettings(): NotepadSettings {
  try {
    const raw = localStorage.getItem(STORAGE_SETTINGS_KEY);
    if (raw) {
      return {...INITIAL_SETTINGS, ...(JSON.parse(raw) as Partial<NotepadSettings>)};
    }
  } catch {
    // Ignore storage errors
  }
  return INITIAL_SETTINGS;
}

function countWords(text: string): number {
  const trimmed = text.trim();
  if (!trimmed) return 0;
  return trimmed.split(/\s+/).length;
}

function formatNowLabel(): string {
  return new Date().toLocaleTimeString('ru-RU', {
    hour: '2-digit',
    minute: '2-digit',
  });
}

export default function App() {
  const [notes, setNotes] = useState<NoteItem[]>(loadInitialNotes);
  const [activeNoteId, setActiveNoteId] = useState<string>(() => loadInitialNotes()[0]?.id ?? 'note-welcome');
  const [settings, setSettings] = useState<NotepadSettings>(loadInitialSettings);
  const [viewMode, setViewMode] = useState<ViewMode>('split');
  const [windowState, setWindowState] = useState<WindowState>('normal');
  const [lastNonMinState, setLastNonMinState] = useState<'normal' | 'maximized'>('normal');
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [rustModalOpen, setRustModalOpen] = useState(false);
  const [noteQuery, setNoteQuery] = useState('');
  const [snackbar, setSnackbar] = useState<{
    message: string;
    undoNote?: {note: NoteItem; index: number};
  } | null>(null);

  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const gutterRef = useRef<HTMLDivElement>(null);

  // Sync M3 theme attributes on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (settings.darkMode) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    root.setAttribute('data-m3-seed', settings.seedTheme);
  }, [settings.darkMode, settings.seedTheme]);

  // Persist notes and settings locally
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_NOTES_KEY, JSON.stringify(notes));
    } catch {
      // Ignore quota errors
    }
  }, [notes]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_SETTINGS_KEY, JSON.stringify(settings));
    } catch {
      // Ignore quota errors
    }
  }, [settings]);

  // Auto-dismiss snackbar
  useEffect(() => {
    if (!snackbar) return;
    const t = setTimeout(() => setSnackbar(null), snackbar.undoNote ? 4200 : 2400);
    return () => clearTimeout(t);
  }, [snackbar]);

  const activeNote = useMemo(
    () => notes.find((n) => n.id === activeNoteId) ?? notes[0],
    [notes, activeNoteId],
  );

  const filteredNotes = useMemo(() => {
    const q = noteQuery.trim().toLowerCase();
    if (!q) return notes;
    return notes.filter(
      (n) =>
        n.title.toLowerCase().includes(q) || n.content.toLowerCase().includes(q),
    );
  }, [notes, noteQuery]);

  const handleUpdateSettings = useCallback((patch: Partial<NotepadSettings>) => {
    setSettings((prev) => ({...prev, ...patch}));
  }, []);

  const handleCreateNote = useCallback(() => {
    const id = `note-${Date.now()}`;
    const num = notes.length + 1;
    const newNote: NoteItem = {
      id,
      title: `Заметка-${num}.md`,
      content: `# Новая заметка\n\n`,
      updatedAt: formatNowLabel(),
    };
    setNotes((prev) => [newNote, ...prev]);
    setActiveNoteId(id);
    setNoteQuery('');
    if (windowState === 'closed' || windowState === 'minimized') {
      setWindowState(lastNonMinState);
    }
    setTimeout(() => textareaRef.current?.focus(), 40);
  }, [notes.length, windowState, lastNonMinState]);

  const handleUpdateNoteContent = useCallback(
    (content: string) => {
      if (!activeNote) return;
      setNotes((prev) =>
        prev.map((n) =>
          n.id === activeNote.id
            ? {...n, content, updatedAt: formatNowLabel()}
            : n,
        ),
      );
    },
    [activeNote],
  );

  const handleRenameNote = useCallback(
    (title: string) => {
      if (!activeNote) return;
      setNotes((prev) =>
        prev.map((n) => (n.id === activeNote.id ? {...n, title} : n)),
      );
    },
    [activeNote],
  );

  const handleDeleteNote = useCallback(
    (id: string) => {
      const idx = notes.findIndex((n) => n.id === id);
      if (idx === -1) return;
      const target = notes[idx];

      if (notes.length === 1) {
        const fresh: NoteItem = {
          id: `note-${Date.now()}`,
          title: 'Заметка.md',
          content: '',
          updatedAt: formatNowLabel(),
        };
        setNotes([fresh]);
        setActiveNoteId(fresh.id);
        setSnackbar({message: `Заметка «${target.title}» очищена`, undoNote: {note: target, index: 0}});
        return;
      }

      const nextNotes = notes.filter((n) => n.id !== id);
      setNotes(nextNotes);
      if (activeNoteId === id) {
        setActiveNoteId(nextNotes[Math.min(idx, nextNotes.length - 1)].id);
      }
      setSnackbar({
        message: `Удалена «${target.title}»`,
        undoNote: {note: target, index: idx},
      });
    },
    [notes, activeNoteId],
  );

  const handleUndoDelete = useCallback(() => {
    if (!snackbar?.undoNote) return;
    const {note, index} = snackbar.undoNote;
    setNotes((prev) => {
      const copy = [...prev];
      copy.splice(Math.min(index, copy.length), 0, note);
      return copy;
    });
    setActiveNoteId(note.id);
    setSnackbar(null);
  }, [snackbar]);

  const handleToggleTaskLine = useCallback(
    (lineIndex: number) => {
      if (!activeNote) return;
      const lines = activeNote.content.replace(/\r\n/g, '\n').split('\n');
      const line = lines[lineIndex];
      if (!line) return;
      if (/^(\s*[-*+]\s+\[)\s(\]\s+.*)$/.test(line)) {
        lines[lineIndex] = line.replace(/^(\s*[-*+]\s+\[)\s(\]\s+.*)$/, '$1x$2');
      } else if (/^(\s*[-*+]\s+\[)[xX](\]\s+.*)$/.test(line)) {
        lines[lineIndex] = line.replace(/^(\s*[-*+]\s+\[)[xX](\]\s+.*)$/, '$1 $2');
      } else {
        return;
      }
      handleUpdateNoteContent(lines.join('\n'));
    },
    [activeNote, handleUpdateNoteContent],
  );

  const handleExportMarkdown = useCallback(() => {
    if (!activeNote) return;
    const filename = activeNote.title.trim().endsWith('.md')
      ? activeNote.title.trim()
      : `${activeNote.title.trim() || 'note'}.md`;
    const blob = new Blob([activeNote.content], {type: 'text/markdown;charset=utf-8'});
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    setSnackbar({message: `Файл «${filename}» сохранён`});
  }, [activeNote]);

  // Global keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const mod = e.metaKey || e.ctrlKey;
      if (!mod) return;
      const key = e.key.toLowerCase();

      if (key === 'd') {
        e.preventDefault();
        setSettings((prev) => ({...prev, darkMode: !prev.darkMode}));
      } else if (key === 'n') {
        e.preventDefault();
        handleCreateNote();
      } else if (key === ',') {
        e.preventDefault();
        setSettingsOpen((prev) => !prev);
      } else if (key === '\\') {
        e.preventDefault();
        setSidebarOpen((prev) => !prev);
      } else if (key === '1') {
        e.preventDefault();
        setViewMode('write');
      } else if (key === '2') {
        e.preventDefault();
        setViewMode('split');
      } else if (key === '3') {
        e.preventDefault();
        setViewMode('preview');
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleCreateNote]);

  // Smart Markdown editing (Tab indentation & list continuation on Enter)
  const handleEditorKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    const el = e.currentTarget;
    if (e.key === 'Tab') {
      e.preventDefault();
      const start = el.selectionStart;
      const end = el.selectionEnd;
      const val = el.value;
      const next = `${val.slice(0, start)}  ${val.slice(end)}`;
      handleUpdateNoteContent(next);
      requestAnimationFrame(() => {
        el.selectionStart = el.selectionEnd = start + 2;
      });
      return;
    }

    if (e.key === 'Enter') {
      const start = el.selectionStart;
      const val = el.value;
      const lineStart = val.lastIndexOf('\n', start - 1) + 1;
      const currentLine = val.slice(lineStart, start);

      const taskMatch = /^(\s*[-*+]\s+\[[ xX]\]\s+)(.*)$/.exec(currentLine);
      const ulMatch = /^(\s*[-*+]\s+)(.*)$/.exec(currentLine);
      const olMatch = /^(\s*)(\d+)\.\s+(.*)$/.exec(currentLine);

      if (taskMatch) {
        e.preventDefault();
        if (!taskMatch[2].trim()) {
          const next = `${val.slice(0, lineStart)}${val.slice(start)}`;
          handleUpdateNoteContent(next);
          requestAnimationFrame(() => {
            el.selectionStart = el.selectionEnd = lineStart;
          });
        } else {
          const prefix = taskMatch[1].replace(/\[[xX]\]/, '[ ]');
          const insert = `\n${prefix}`;
          const next = `${val.slice(0, start)}${insert}${val.slice(el.selectionEnd)}`;
          handleUpdateNoteContent(next);
          requestAnimationFrame(() => {
            el.selectionStart = el.selectionEnd = start + insert.length;
          });
        }
      } else if (ulMatch) {
        e.preventDefault();
        if (!ulMatch[2].trim()) {
          const next = `${val.slice(0, lineStart)}${val.slice(start)}`;
          handleUpdateNoteContent(next);
          requestAnimationFrame(() => {
            el.selectionStart = el.selectionEnd = lineStart;
          });
        } else {
          const insert = `\n${ulMatch[1]}`;
          const next = `${val.slice(0, start)}${insert}${val.slice(el.selectionEnd)}`;
          handleUpdateNoteContent(next);
          requestAnimationFrame(() => {
            el.selectionStart = el.selectionEnd = start + insert.length;
          });
        }
      } else if (olMatch) {
        e.preventDefault();
        if (!olMatch[3].trim()) {
          const next = `${val.slice(0, lineStart)}${val.slice(start)}`;
          handleUpdateNoteContent(next);
          requestAnimationFrame(() => {
            el.selectionStart = el.selectionEnd = lineStart;
          });
        } else {
          const nextNum = Number(olMatch[2]) + 1;
          const insert = `\n${olMatch[1]}${nextNum}. `;
          const next = `${val.slice(0, start)}${insert}${val.slice(el.selectionEnd)}`;
          handleUpdateNoteContent(next);
          requestAnimationFrame(() => {
            el.selectionStart = el.selectionEnd = start + insert.length;
          });
        }
      }
    }
  };

  // Window control handlers (Свернуть / Развернуть / Закрыть)
  const handleMinimize = () => {
    if (windowState === 'normal' || windowState === 'maximized') {
      setLastNonMinState(windowState);
    }
    setWindowState('minimized');
  };

  const handleToggleMaximize = () => {
    if (windowState === 'maximized') {
      setWindowState('normal');
      setLastNonMinState('normal');
    } else {
      setWindowState('maximized');
      setLastNonMinState('maximized');
    }
  };

  const handleCloseWindow = () => {
    setWindowState('closed');
  };

  const handleRestoreWindow = () => {
    setWindowState(lastNonMinState);
  };

  const activePreset =
    SEED_PRESETS.find((p) => p.id === settings.seedTheme) ?? SEED_PRESETS[0];

  const linesCount = useMemo(
    () => (activeNote ? activeNote.content.split('\n').length : 1),
    [activeNote],
  );
  const wordsCount = useMemo(
    () => (activeNote ? countWords(activeNote.content) : 0),
    [activeNote],
  );
  const charsCount = activeNote?.content.length ?? 0;

  const isMaximized = windowState === 'maximized';
  const isVisible = windowState === 'normal' || windowState === 'maximized';

  const springTransition = settings.reducedMotion
    ? {duration: 0}
    : {type: 'spring' as const, stiffness: 400, damping: 32, mass: 0.9};

  return (
    <div
      className={`relative flex min-h-screen w-full items-center justify-center overflow-hidden transition-colors duration-200 ${
        isMaximized ? 'p-0' : 'p-2 sm:p-5 md:p-8'
      }`}
      style={{
        backgroundColor: 'var(--md-sys-color-surface-dim)',
        color: 'var(--md-sys-color-on-surface)',
      }}
    >
      {/* Active Desktop Window */}
      <AnimatePresence mode="wait">
        {isVisible && (
          <motion.div
            key="m3-notepad-window"
            initial={
              settings.reducedMotion
                ? {opacity: 0}
                : {opacity: 0, scale: 0.96, y: 16}
            }
            animate={{opacity: 1, scale: 1, y: 0}}
            exit={
              settings.reducedMotion
                ? {opacity: 0}
                : {opacity: 0, scale: 0.95, y: 20}
            }
            transition={springTransition}
            className={`flex flex-col overflow-hidden transition-[border-radius] duration-200 ${
              isMaximized
                ? 'h-screen w-screen rounded-none'
                : 'h-[calc(100vh-16px)] w-full max-w-[1280px] rounded-[24px] sm:h-[min(88vh,840px)] sm:rounded-[28px]'
            }`}
            style={{
              backgroundColor: 'var(--md-sys-color-surface)',
              boxShadow: isMaximized
                ? 'none'
                : '0 24px 64px -16px rgba(10, 12, 24, 0.24), 0 0 0 1px var(--md-sys-color-outline-variant)',
            }}
          >
            {/* Custom M3 Expressive Window Chrome (Titlebar + Caption Controls) */}
            <header
              onDoubleClick={handleToggleMaximize}
              className="flex h-[52px] shrink-0 select-none items-center justify-between gap-3 px-3.5 sm:px-4"
              style={{
                backgroundColor: 'var(--md-sys-color-surface-container-low)',
                borderBottom: '1px solid var(--md-sys-color-outline-variant)',
              }}
            >
              {/* Left: Sidebar Toggle + Editable Document Title */}
              <div className="flex min-w-0 flex-1 items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => setSidebarOpen((prev) => !prev)}
                  title="Список заметок (⌘\)"
                  aria-label="Переключить список заметок"
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[12px] transition-colors"
                  style={{
                    backgroundColor: sidebarOpen
                      ? 'var(--md-sys-color-secondary-container)'
                      : 'var(--md-sys-color-surface-container)',
                    color: sidebarOpen
                      ? 'var(--md-sys-color-on-secondary-container)'
                      : 'var(--md-sys-color-on-surface-variant)',
                  }}
                >
                  <PanelLeft className="h-4 w-4" />
                </button>

                {activeNote && (
                  <input
                    type="text"
                    value={activeNote.title}
                    onChange={(e) => handleRenameNote(e.target.value)}
                    onDoubleClick={(e) => e.stopPropagation()}
                    aria-label="Название заметки"
                    className="min-w-0 max-w-[240px] flex-1 truncate rounded-[10px] bg-transparent px-2.5 py-1.5 text-xs font-semibold outline-none transition-colors hover:bg-[var(--md-sys-color-surface-container)] focus:bg-[var(--md-sys-color-surface-container-highest)]"
                    style={{color: 'var(--md-sys-color-on-surface)'}}
                  />
                )}
              </div>

              {/* Center: View Mode Segmented Control */}
              <div
                onDoubleClick={(e) => e.stopPropagation()}
                className="hidden items-center gap-1 rounded-[14px] p-1 md:flex"
                style={{backgroundColor: 'var(--md-sys-color-surface-container)'}}
                role="tablist"
                aria-label="Режим просмотра"
              >
                {(
                  [
                    {id: 'write', label: 'Редактор'},
                    {id: 'split', label: 'Сплит'},
                    {id: 'preview', label: 'Просмотр'},
                  ] as const
                ).map((mode) => {
                  const active = viewMode === mode.id;
                  return (
                    <button
                      key={mode.id}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => setViewMode(mode.id)}
                      className="whitespace-nowrap rounded-[10px] px-3 py-1 text-xs font-medium transition-colors"
                      style={{
                        backgroundColor: active
                          ? 'var(--md-sys-color-secondary-container)'
                          : 'transparent',
                        color: active
                          ? 'var(--md-sys-color-on-secondary-container)'
                          : 'var(--md-sys-color-on-surface-variant)',
                      }}
                    >
                      {mode.label}
                    </button>
                  );
                })}
              </div>

              {/* Right: Utility Actions + M3 Window Controls (Свернуть / Развернуть / Закрыть) */}
              <div
                onDoubleClick={(e) => e.stopPropagation()}
                className="flex shrink-0 items-center gap-2"
              >
                <button
                  type="button"
                  onClick={handleExportMarkdown}
                  title="Сохранить .md"
                  aria-label="Экспортировать Markdown"
                  className="hidden h-9 w-9 items-center justify-center rounded-[12px] transition-colors hover:opacity-85 sm:flex"
                  style={{
                    backgroundColor: 'var(--md-sys-color-surface-container)',
                    color: 'var(--md-sys-color-on-surface-variant)',
                  }}
                >
                  <Download className="h-4 w-4" />
                </button>

                <button
                  type="button"
                  onClick={() => setSettingsOpen((prev) => !prev)}
                  title="Настройки темы и палитры (⌘,)"
                  aria-label="Настройки"
                  className="flex h-9 items-center gap-1.5 whitespace-nowrap rounded-[12px] px-3 text-xs font-medium transition-colors"
                  style={{
                    backgroundColor: settingsOpen
                      ? 'var(--md-sys-color-secondary-container)'
                      : 'var(--md-sys-color-surface-container)',
                    color: settingsOpen
                      ? 'var(--md-sys-color-on-secondary-container)'
                      : 'var(--md-sys-color-on-surface)',
                  }}
                >
                  <Settings className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">Настройки</span>
                </button>

                <span
                  aria-hidden="true"
                  className="mx-0.5 h-5 w-[1px]"
                  style={{backgroundColor: 'var(--md-sys-color-outline-variant)'}}
                />

                {/* Material 3 Expressive Window Caption Controls */}
                <div
                  className="flex items-center gap-1.5"
                  role="group"
                  aria-label="Управление окном"
                >
                  <button
                    type="button"
                    onClick={handleMinimize}
                    title="Свернуть"
                    aria-label="Свернуть"
                    className="flex h-8 w-8 items-center justify-center rounded-[11px] transition-all duration-150 hover:rounded-full active:scale-90"
                    style={{
                      backgroundColor: 'var(--md-sys-color-surface-container)',
                      color: 'var(--md-sys-color-on-surface-variant)',
                    }}
                  >
                    <Minus className="h-3.5 w-3.5" />
                  </button>

                  <button
                    type="button"
                    onClick={handleToggleMaximize}
                    title={isMaximized ? 'Восстановить' : 'Развернуть'}
                    aria-label={isMaximized ? 'Восстановить' : 'Развернуть'}
                    className="flex h-8 w-8 items-center justify-center rounded-[11px] transition-all duration-150 hover:rounded-full active:scale-90"
                    style={{
                      backgroundColor: 'var(--md-sys-color-surface-container)',
                      color: 'var(--md-sys-color-on-surface-variant)',
                    }}
                  >
                    {isMaximized ? (
                      <Minimize2 className="h-3.5 w-3.5" />
                    ) : (
                      <Maximize2 className="h-3.5 w-3.5" />
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={handleCloseWindow}
                    title="Закрыть"
                    aria-label="Закрыть"
                    className="m3-close-btn flex h-8 w-8 items-center justify-center rounded-[11px] transition-all duration-150 hover:rounded-full active:scale-90"
                    style={{
                      backgroundColor: 'var(--md-sys-color-surface-container)',
                      color: 'var(--md-sys-color-on-surface-variant)',
                    }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.backgroundColor =
                        'var(--md-sys-color-error-container)';
                      e.currentTarget.style.color =
                        'var(--md-sys-color-on-error-container)';
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.backgroundColor =
                        'var(--md-sys-color-surface-container)';
                      e.currentTarget.style.color =
                        'var(--md-sys-color-on-surface-variant)';
                    }}
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </header>

            {/* Mobile View Mode Bar (< md) */}
            <div
              className="flex items-center justify-between gap-2 px-3.5 py-2 md:hidden"
              style={{
                backgroundColor: 'var(--md-sys-color-surface-container-low)',
                borderBottom: '1px solid var(--md-sys-color-outline-variant)',
              }}
            >
              <div
                className="flex flex-1 items-center gap-1 rounded-[12px] p-1"
                style={{backgroundColor: 'var(--md-sys-color-surface-container)'}}
              >
                {(
                  [
                    {id: 'write', label: 'Редактор'},
                    {id: 'split', label: 'Сплит'},
                    {id: 'preview', label: 'Просмотр'},
                  ] as const
                ).map((mode) => {
                  const active = viewMode === mode.id;
                  return (
                    <button
                      key={mode.id}
                      type="button"
                      onClick={() => setViewMode(mode.id)}
                      className="flex-1 whitespace-nowrap rounded-[9px] py-1 text-[11px] font-medium"
                      style={{
                        backgroundColor: active
                          ? 'var(--md-sys-color-secondary-container)'
                          : 'transparent',
                        color: active
                          ? 'var(--md-sys-color-on-secondary-container)'
                          : 'var(--md-sys-color-on-surface-variant)',
                      }}
                    >
                      {mode.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Main Workspace Body */}
            <div className="flex min-h-0 flex-1 overflow-hidden">
              {/* Collapsible Notes Sidebar */}
              <AnimatePresence initial={false}>
                {sidebarOpen && (
                  <motion.aside
                    key="notes-sidebar"
                    initial={settings.reducedMotion ? {opacity: 0} : {opacity: 0, x: -16}}
                    animate={{opacity: 1, x: 0}}
                    exit={settings.reducedMotion ? {opacity: 0} : {opacity: 0, x: -16}}
                    transition={{duration: settings.reducedMotion ? 0 : 0.16, ease: [0.16, 1, 0.3, 1]}}
                    aria-label="Список заметок"
                    className="flex w-[220px] shrink-0 flex-col overflow-hidden sm:w-[248px]"
                    style={{
                      backgroundColor: 'var(--md-sys-color-surface-container-low)',
                      borderRight: '1px solid var(--md-sys-color-outline-variant)',
                    }}
                  >
                    <div className="flex h-full w-full flex-col gap-3 p-3">
                      <button
                        type="button"
                        onClick={handleCreateNote}
                        className="flex w-full items-center justify-center gap-2 whitespace-nowrap rounded-[16px] px-4 py-2.5 text-xs font-semibold transition-transform active:scale-[0.98]"
                        style={{
                          backgroundColor: 'var(--md-sys-color-primary)',
                          color: 'var(--md-sys-color-on-primary)',
                        }}
                      >
                        <Plus className="h-4 w-4" />
                        <span>Новая заметка</span>
                      </button>

                      {/* Minimalist Search */}
                      <div
                        className="flex items-center gap-2 rounded-[14px] px-3 py-2"
                        style={{
                          backgroundColor:
                            'var(--md-sys-color-surface-container-highest)',
                        }}
                      >
                        <Search
                          className="h-3.5 w-3.5 shrink-0"
                          style={{color: 'var(--md-sys-color-on-surface-variant)'}}
                        />
                        <input
                          type="text"
                          value={noteQuery}
                          onChange={(e) => setNoteQuery(e.target.value)}
                          placeholder="Поиск заметок..."
                          aria-label="Поиск заметок"
                          className="min-w-0 flex-1 bg-transparent text-xs outline-none placeholder:opacity-65"
                          style={{color: 'var(--md-sys-color-on-surface)'}}
                        />
                        {noteQuery && (
                          <button
                            type="button"
                            onClick={() => setNoteQuery('')}
                            aria-label="Очистить поиск"
                            className="text-[11px] opacity-70 hover:opacity-100"
                          >
                            <X className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>

                      {/* Segmented M3 Note List */}
                      <div className="m3-scroll flex-1 space-y-[2px] overflow-y-auto pr-0.5">
                        {filteredNotes.length === 0 ? (
                          <div
                            className="py-8 text-center text-xs"
                            style={{color: 'var(--md-sys-color-on-surface-variant)'}}
                          >
                            Ничего не найдено
                          </div>
                        ) : (
                          filteredNotes.map((note, idx) => {
                            const active = note.id === activeNote?.id;
                            const isFirst = idx === 0;
                            const isLast = idx === filteredNotes.length - 1;
                            let radius = 'rounded-[6px]';
                            if (active || (isFirst && isLast)) {
                              radius = 'rounded-[16px]';
                            } else if (isFirst) {
                              radius = 'rounded-t-[16px] rounded-b-[6px]';
                            } else if (isLast) {
                              radius = 'rounded-t-[6px] rounded-b-[16px]';
                            }

                            return (
                              <div
                                key={note.id}
                                onClick={() => setActiveNoteId(note.id)}
                                role="button"
                                tabIndex={0}
                                onKeyDown={(e) => {
                                  if (e.key === 'Enter' || e.key === ' ') {
                                    e.preventDefault();
                                    setActiveNoteId(note.id);
                                  }
                                }}
                                className={`group flex cursor-pointer items-center justify-between gap-2 px-3 py-2.5 transition-colors ${radius}`}
                                style={{
                                  backgroundColor: active
                                    ? 'var(--md-sys-color-secondary-container)'
                                    : 'var(--md-sys-color-surface-container-lowest)',
                                  color: active
                                    ? 'var(--md-sys-color-on-secondary-container)'
                                    : 'var(--md-sys-color-on-surface)',
                                }}
                              >
                                <div className="min-w-0 flex-1">
                                  <div className="truncate text-xs font-semibold">
                                    {note.title || 'Без названия.md'}
                                  </div>
                                  <div
                                    className="mt-0.5 truncate text-[11px] tabular-nums"
                                    style={{
                                      color: active
                                        ? 'var(--md-sys-color-on-secondary-container)'
                                        : 'var(--md-sys-color-on-surface-variant)',
                                      opacity: 0.85,
                                    }}
                                  >
                                    {note.updatedAt} · {countWords(note.content)} сл.
                                  </div>
                                </div>

                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleDeleteNote(note.id);
                                  }}
                                  title="Удалить заметку"
                                  aria-label={`Удалить ${note.title}`}
                                  className="flex h-7 w-7 shrink-0 items-center justify-center rounded-[10px] opacity-0 transition-opacity group-hover:opacity-85 focus:opacity-100"
                                  style={{
                                    color: active
                                      ? 'var(--md-sys-color-on-secondary-container)'
                                      : 'var(--md-sys-color-on-surface-variant)',
                                  }}
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              </div>
                            );
                          })
                        )}
                      </div>
                    </div>
                  </motion.aside>
                )}
              </AnimatePresence>

              {/* Editor + Preview Area */}
              <div className="flex min-w-0 flex-1 overflow-hidden">
                {/* Markdown Write Pane */}
                {viewMode !== 'preview' && activeNote && (
                  <div
                    className={`flex min-w-0 flex-1 overflow-hidden ${
                      viewMode === 'split' ? 'border-r' : ''
                    }`}
                    style={{
                      backgroundColor:
                        'var(--md-sys-color-surface-container-lowest)',
                      borderColor: 'var(--md-sys-color-outline-variant)',
                    }}
                  >
                    {settings.lineNumbers && (
                      <div
                        ref={gutterRef}
                        aria-hidden="true"
                        className="hidden select-none overflow-hidden py-6 pl-4 pr-3 text-right tabular-nums sm:block"
                        style={{
                          fontSize: `${settings.fontSize}px`,
                          lineHeight: 1.65,
                          color: 'var(--md-sys-color-on-surface-variant)',
                          opacity: 0.5,
                        }}
                      >
                        {Array.from({length: linesCount}, (_, idx) => (
                          <div key={idx}>{idx + 1}</div>
                        ))}
                      </div>
                    )}

                    <textarea
                      ref={textareaRef}
                      value={activeNote.content}
                      onChange={(e) => handleUpdateNoteContent(e.target.value)}
                      onKeyDown={handleEditorKeyDown}
                      onScroll={(e) => {
                        if (gutterRef.current) {
                          gutterRef.current.scrollTop = e.currentTarget.scrollTop;
                        }
                      }}
                      spellCheck={false}
                      placeholder="# Начните писать в Markdown..."
                      aria-label="Редактор Markdown"
                      className={`m3-scroll h-full w-full flex-1 resize-none bg-transparent py-6 pr-6 outline-none ${
                        settings.lineNumbers ? 'pl-4 sm:pl-2' : 'pl-6'
                      } ${settings.wordWrap ? 'whitespace-pre-wrap' : 'whitespace-pre overflow-x-auto'}`}
                      style={{
                        fontSize: `${settings.fontSize}px`,
                        lineHeight: 1.65,
                        color: 'var(--md-sys-color-on-surface)',
                      }}
                    />
                  </div>
                )}

                {/* Markdown Preview Pane */}
                {viewMode !== 'write' && activeNote && (
                  <div
                    className="m3-scroll min-w-0 flex-1 overflow-y-auto px-6 py-6 sm:px-9"
                    style={{
                      backgroundColor:
                        viewMode === 'preview'
                          ? 'var(--md-sys-color-surface-container-lowest)'
                          : 'var(--md-sys-color-surface)',
                    }}
                  >
                    <MarkdownRenderer
                      content={activeNote.content}
                      fontSize={settings.fontSize}
                      onToggleTask={handleToggleTaskLine}
                    />
                  </div>
                )}
              </div>

              {/* M3 Settings Drawer */}
              <SettingsDrawer
                open={settingsOpen}
                onClose={() => setSettingsOpen(false)}
                settings={settings}
                onUpdateSettings={handleUpdateSettings}
                onOpenRustSource={() => setRustModalOpen(true)}
              />
            </div>

            {/* Quiet Minimalist Footer Bar inside Window */}
            <footer
              className="flex h-9 shrink-0 items-center justify-between gap-4 px-4 text-[11px]"
              style={{
                backgroundColor: 'var(--md-sys-color-surface-container-low)',
                borderTop: '1px solid var(--md-sys-color-outline-variant)',
                color: 'var(--md-sys-color-on-surface-variant)',
              }}
            >
              <div className="flex items-center gap-2 truncate tabular-nums">
                <span>{linesCount} стр.</span>
                <span aria-hidden="true">·</span>
                <span>{wordsCount} слов</span>
                <span aria-hidden="true">·</span>
                <span>{charsCount} симв.</span>
                <span className="hidden sm:inline" aria-hidden="true">
                  ·
                </span>
                <span className="hidden sm:inline">JetBrains Mono</span>
              </div>

              <button
                type="button"
                onClick={() => setSettingsOpen(true)}
                className="shrink-0 whitespace-nowrap transition-opacity hover:opacity-80"
              >
                {activePreset.name} · {settings.darkMode ? 'Тёмная' : 'Светлая'}
              </button>
            </footer>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Minimized State: M3 Expressive Dock Pill */}
      <AnimatePresence>
        {windowState === 'minimized' && (
          <motion.div
            key="m3-minimized-dock"
            initial={
              settings.reducedMotion
                ? {opacity: 0}
                : {opacity: 0, y: 24, scale: 0.94}
            }
            animate={{opacity: 1, y: 0, scale: 1}}
            exit={
              settings.reducedMotion
                ? {opacity: 0}
                : {opacity: 0, y: 16, scale: 0.96}
            }
            transition={springTransition}
            className="fixed bottom-6 left-1/2 z-40 flex -translate-x-1/2 items-center gap-3 rounded-[22px] p-2 pl-4"
            style={{
              backgroundColor: 'var(--md-sys-color-surface-container-low)',
              boxShadow:
                '0 18px 42px -12px rgba(10, 12, 24, 0.28), 0 0 0 1px var(--md-sys-color-outline-variant)',
            }}
          >
            <FileText
              className="h-4 w-4 shrink-0"
              style={{color: 'var(--md-sys-color-primary)'}}
            />
            <button
              type="button"
              onClick={handleRestoreWindow}
              className="max-w-[200px] truncate text-left text-xs font-semibold hover:opacity-80"
            >
              {activeNote?.title ?? 'Блокнот'}
            </button>

            <div className="flex items-center gap-1.5 pl-2">
              <button
                type="button"
                onClick={handleRestoreWindow}
                title="Развернуть из панели"
                className="whitespace-nowrap rounded-[12px] px-3 py-1.5 text-xs font-semibold transition-colors"
                style={{
                  backgroundColor: 'var(--md-sys-color-primary)',
                  color: 'var(--md-sys-color-on-primary)',
                }}
              >
                Открыть
              </button>
              <button
                type="button"
                onClick={handleCloseWindow}
                title="Закрыть"
                aria-label="Закрыть блокнот"
                className="flex h-8 w-8 items-center justify-center rounded-[12px] transition-colors"
                style={{
                  backgroundColor: 'var(--md-sys-color-surface-container)',
                  color: 'var(--md-sys-color-on-surface-variant)',
                }}
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Closed Window Launcher State */}
      <AnimatePresence>
        {windowState === 'closed' && (
          <motion.div
            key="m3-closed-launcher"
            initial={
              settings.reducedMotion
                ? {opacity: 0}
                : {opacity: 0, scale: 0.96, y: 10}
            }
            animate={{opacity: 1, scale: 1, y: 0}}
            exit={{opacity: 0}}
            transition={springTransition}
            className="flex max-w-sm flex-col items-center rounded-[28px] p-8 text-center"
            style={{
              backgroundColor: 'var(--md-sys-color-surface-container-low)',
              boxShadow:
                '0 18px 48px -16px rgba(10, 12, 24, 0.2), 0 0 0 1px var(--md-sys-color-outline-variant)',
            }}
          >
            <div
              className="mb-4 flex h-14 w-14 items-center justify-center rounded-[20px]"
              style={{
                backgroundColor: 'var(--md-sys-color-primary-container)',
                color: 'var(--md-sys-color-on-primary-container)',
              }}
            >
              <FileText className="h-6 w-6" />
            </div>
            <h1 className="text-base font-bold">Окно блокнота закрыто</h1>
            <p
              className="mt-1.5 text-xs leading-relaxed"
              style={{color: 'var(--md-sys-color-on-surface-variant)'}}
            >
              Все заметки сохранены локально. Вы можете вернуться к редактору или
              создать новый лист.
            </p>
            <div className="mt-6 flex w-full flex-col gap-2 sm:flex-row">
              <button
                type="button"
                onClick={handleRestoreWindow}
                className="flex-1 whitespace-nowrap rounded-[14px] px-4 py-2.5 text-xs font-semibold transition-transform active:scale-95"
                style={{
                  backgroundColor: 'var(--md-sys-color-primary)',
                  color: 'var(--md-sys-color-on-primary)',
                }}
              >
                Открыть блокнот
              </button>
              <button
                type="button"
                onClick={handleCreateNote}
                className="flex-1 whitespace-nowrap rounded-[14px] px-4 py-2.5 text-xs font-semibold transition-transform active:scale-95"
                style={{
                  backgroundColor: 'var(--md-sys-color-secondary-container)',
                  color: 'var(--md-sys-color-on-secondary-container)',
                }}
              >
                Новая заметка
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Rust Source Viewer Modal */}
      <RustSourceModal
        open={rustModalOpen}
        onClose={() => setRustModalOpen(false)}
        reducedMotion={settings.reducedMotion}
      />

      {/* M3 Inverse Surface Snackbar */}
      <AnimatePresence>
        {snackbar && (
          <motion.div
            initial={{opacity: 0, y: 16}}
            animate={{opacity: 1, y: 0}}
            exit={{opacity: 0, y: 12}}
            transition={{duration: settings.reducedMotion ? 0 : 0.16}}
            role="status"
            aria-live="polite"
            className="fixed bottom-5 left-1/2 z-50 flex -translate-x-1/2 items-center gap-3 whitespace-nowrap rounded-[16px] px-4 py-2.5 text-xs font-medium shadow-lg"
            style={{
              backgroundColor: 'var(--md-sys-color-inverse-surface)',
              color: 'var(--md-sys-color-inverse-on-surface)',
            }}
          >
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span>{snackbar.message}</span>
            {snackbar.undoNote && (
              <button
                type="button"
                onClick={handleUndoDelete}
                className="inline-flex items-center gap-1 font-semibold underline underline-offset-2"
                style={{color: 'var(--md-sys-color-primary-container)'}}
              >
                <Undo2 className="h-3.5 w-3.5" />
                <span>Отменить</span>
              </button>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
