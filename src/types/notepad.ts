import {M3SeedTheme} from './palette';

export type ViewMode = 'write' | 'split' | 'preview';

export type WindowState = 'normal' | 'maximized' | 'minimized' | 'closed';

export interface NoteItem {
  id: string;
  title: string;
  content: string;
  updatedAt: string;
}

export interface NotepadSettings {
  darkMode: boolean;
  seedTheme: M3SeedTheme;
  fontSize: 13 | 14 | 16;
  lineNumbers: boolean;
  wordWrap: boolean;
  reducedMotion: boolean;
}
