export type ThemeMode = 'light' | 'dark';
export type ThemePreference = 'system' | ThemeMode;
export type LegendaryTheme = 'palkia' | 'dialga';

export const themeStorageKey = 'routedex-theme';

export function loadThemePreference(storage: Pick<Storage, 'getItem'>): ThemePreference {
  try {
    const saved = storage.getItem(themeStorageKey);
    if (saved === 'light' || saved === 'dark' || saved === 'system') {
      return saved;
    }
    return 'system';
  } catch {
    return 'system';
  }
}

export function loadStoredTheme(storage: Pick<Storage, 'getItem'>): ThemeMode | null {
  const preference = loadThemePreference(storage);
  if (preference === 'light' || preference === 'dark') {
    return preference;
  }
  return null;
}

export function saveThemePreference(storage: Pick<Storage, 'setItem'>, preference: ThemePreference): void {
  try {
    storage.setItem(themeStorageKey, preference);
  } catch {
    // Ignore storage errors (e.g. private mode or disabled storage)
  }
}

export function saveStoredTheme(storage: Pick<Storage, 'setItem'>, theme: ThemeMode): void {
  saveThemePreference(storage, theme);
}

export function resolveTheme(preference: ThemePreference, prefersDark: boolean): ThemeMode {
  if (preference === 'system') {
    return prefersDark ? 'dark' : 'light';
  }
  return preference;
}

export function resolveInitialTheme(storage: Pick<Storage, 'getItem'>, prefersDark: boolean): ThemeMode {
  return resolveTheme(loadThemePreference(storage), prefersDark);
}

export function getLegendaryTheme(mode: ThemeMode): LegendaryTheme {
  return mode === 'dark' ? 'dialga' : 'palkia';
}

export function cycleThemePreference(current: ThemePreference, prefersDark: boolean): ThemePreference {
  if (prefersDark) {
    if (current === 'system') return 'light';
    if (current === 'light') return 'dark';
    return 'system';
  }
  if (current === 'system') return 'dark';
  if (current === 'dark') return 'light';
  return 'system';
}
