import { describe, expect, it } from 'vitest';
import {
  cycleThemePreference,
  getLegendaryTheme,
  loadStoredTheme,
  loadThemePreference,
  resolveInitialTheme,
  resolveTheme,
  saveStoredTheme,
  saveThemePreference,
  themeStorageKey,
} from './theme';

function createMemoryStorage(initial: Record<string, string> = {}) {
  const data = new Map(Object.entries(initial));
  return {
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => {
      data.set(key, value);
    },
  };
}

describe('theme helpers', () => {
  it('loads and saves valid themes and system preference cleanly', () => {
    const storage = createMemoryStorage();
    expect(loadStoredTheme(storage)).toBeNull();
    expect(loadThemePreference(storage)).toBe('system');

    saveStoredTheme(storage, 'dark');
    expect(loadStoredTheme(storage)).toBe('dark');
    expect(loadThemePreference(storage)).toBe('dark');

    saveStoredTheme(storage, 'light');
    expect(loadStoredTheme(storage)).toBe('light');
    expect(loadThemePreference(storage)).toBe('light');

    saveThemePreference(storage, 'system');
    expect(loadStoredTheme(storage)).toBeNull();
    expect(loadThemePreference(storage)).toBe('system');
  });

  it('ignores invalid stored values and storage errors', () => {
    const invalidStorage = createMemoryStorage({ [themeStorageKey]: 'sepia' });
    expect(loadStoredTheme(invalidStorage)).toBeNull();
    expect(loadThemePreference(invalidStorage)).toBe('system');

    const throwingStorage = {
      getItem: () => {
        throw new Error('blocked');
      },
      setItem: () => {
        throw new Error('blocked');
      },
    };
    expect(loadStoredTheme(throwingStorage)).toBeNull();
    expect(loadThemePreference(throwingStorage)).toBe('system');
    expect(() => saveStoredTheme(throwingStorage, 'dark')).not.toThrow();
    expect(() => saveThemePreference(throwingStorage, 'system')).not.toThrow();
  });

  it('resolves initial theme from storage first and falls back to system preference', () => {
    expect(resolveInitialTheme(createMemoryStorage({ [themeStorageKey]: 'light' }), true)).toBe('light');
    expect(resolveInitialTheme(createMemoryStorage({ [themeStorageKey]: 'dark' }), false)).toBe('dark');
    expect(resolveInitialTheme(createMemoryStorage({ [themeStorageKey]: 'system' }), true)).toBe('dark');
    expect(resolveInitialTheme(createMemoryStorage({ [themeStorageKey]: 'invalid' }), true)).toBe('dark');
    expect(resolveInitialTheme(createMemoryStorage(), true)).toBe('dark');
    expect(resolveInitialTheme(createMemoryStorage(), false)).toBe('light');

    expect(resolveTheme('system', true)).toBe('dark');
    expect(resolveTheme('system', false)).toBe('light');
    expect(resolveTheme('light', true)).toBe('light');
    expect(resolveTheme('dark', false)).toBe('dark');
  });

  it('maps modes to Dialga/Palkia and cycles preferences immediately from device mode', () => {
    expect(getLegendaryTheme('dark')).toBe('dialga');
    expect(getLegendaryTheme('light')).toBe('palkia');

    expect(cycleThemePreference('system', false)).toBe('dark');
    expect(cycleThemePreference('dark', false)).toBe('light');
    expect(cycleThemePreference('light', false)).toBe('system');

    expect(cycleThemePreference('system', true)).toBe('light');
    expect(cycleThemePreference('light', true)).toBe('dark');
    expect(cycleThemePreference('dark', true)).toBe('system');
  });
});
