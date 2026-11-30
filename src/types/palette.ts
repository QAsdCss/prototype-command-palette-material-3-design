export type M3SeedTheme =
  | 'baseline'
  | 'indigo'
  | 'cobalt'
  | 'teal'
  | 'sage'
  | 'olive'
  | 'amber'
  | 'terracotta'
  | 'rose'
  | 'monochrome';

export type PaletteCategory = 'all' | 'actions' | 'navigation' | 'files' | 'settings';

export type DensityMode = 'comfortable' | 'compact';

export interface CommandItem {
  id: string;
  title: string;
  subtitle: string;
  category: Exclude<PaletteCategory, 'all'>;
  groupLabel: string;
  iconName: string;
  shortcut?: string[];
  keywords: string[];
  meta?: string;
  kind: 'action' | 'toggle' | 'submenu' | 'file' | 'theme';
  toggleKey?: 'darkMode' | 'reducedMotion' | 'previewPane' | 'focusMode';
  submenuId?: string;
  seedValue?: M3SeedTheme;
  previewTokens?: {
    label: string;
    detail: string;
    swatches?: string[];
    snippet?: string;
  };
}

export interface SubmenuDefinition {
  id: string;
  title: string;
  placeholder: string;
  items: CommandItem[];
}

export interface ExecutionEntry {
  id: string;
  commandTitle: string;
  detail: string;
  timestamp: string;
  category: string;
}

export interface SeedPreset {
  id: M3SeedTheme;
  name: string;
  lightSwatch: string;
  darkSwatch: string;
  containerSwatch: string;
  note: string;
}
