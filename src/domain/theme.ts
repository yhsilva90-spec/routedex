export type ThemeMode = 'light' | 'dark';

export const themeStorageKey = 'routedex-theme';

export function loadStoredTheme(storage: Pick<Storage, 'getItem'>): ThemeMode | null {
  try {
    const saved = storage.getItem(themeStorageKey);
    if (saved === 'light' || saved === 'dark') {
      return saved;
    }
    return null;
  } catch {
    return null;
  }
}

export function saveStoredTheme(storage: Pick<Storage, 'setItem'>, theme: ThemeMode): void {
  try {
    storage.setItem(themeStorageKey, theme);
  } catch {
    // Ignore storage errors (e.g. private mode or disabled storage)
  }
}

export function resolveInitialTheme(storage: Pick<Storage, 'getItem'>, prefersDark: boolean): ThemeMode {
  const stored = loadStoredTheme(storage);
  if (stored) {
    return stored;
  }
  return prefersDark ? 'dark' : 'light';
}
