import { describe, expect, it } from 'vitest';
import { loadStoredTheme, resolveInitialTheme, saveStoredTheme, themeStorageKey } from './theme';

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
  it('loads and saves valid themes cleanly', () => {
    const storage = createMemoryStorage();
    expect(loadStoredTheme(storage)).toBeNull();

    saveStoredTheme(storage, 'dark');
    expect(loadStoredTheme(storage)).toBe('dark');

    saveStoredTheme(storage, 'light');
    expect(loadStoredTheme(storage)).toBe('light');
  });

  it('ignores invalid stored values and storage errors', () => {
    const invalidStorage = createMemoryStorage({ [themeStorageKey]: 'sepia' });
    expect(loadStoredTheme(invalidStorage)).toBeNull();

    const throwingStorage = {
      getItem: () => {
        throw new Error('blocked');
      },
      setItem: () => {
        throw new Error('blocked');
      },
    };
    expect(loadStoredTheme(throwingStorage)).toBeNull();
    expect(() => saveStoredTheme(throwingStorage, 'dark')).not.toThrow();
  });

  it('resolves initial theme from storage first and falls back to system preference', () => {
    expect(resolveInitialTheme(createMemoryStorage({ [themeStorageKey]: 'light' }), true)).toBe('light');
    expect(resolveInitialTheme(createMemoryStorage({ [themeStorageKey]: 'dark' }), false)).toBe('dark');
    expect(resolveInitialTheme(createMemoryStorage({ [themeStorageKey]: 'invalid' }), true)).toBe('dark');
    expect(resolveInitialTheme(createMemoryStorage(), true)).toBe('dark');
    expect(resolveInitialTheme(createMemoryStorage(), false)).toBe('light');
  });
});
