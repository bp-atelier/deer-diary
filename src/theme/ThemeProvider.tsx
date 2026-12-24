import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import {
  DEFAULT_PREFERENCES,
  getStorageAdapter,
  type FontScale,
  type ThemeMode,
  type ThemePresetId,
  type UserPreferences,
} from '@/core';
import { THEME_BOOT_KEYS, THEME_PRESETS } from './presets';

interface ThemeContextValue {
  preferences: UserPreferences;
  resolvedThemeId: ThemePresetId;
  isDark: boolean;
  setThemeMode: (mode: ThemeMode) => Promise<void>;
  setFontScale: (scale: FontScale) => Promise<void>;
  updatePreferences: (patch: Partial<UserPreferences>) => Promise<void>;
  ready: boolean;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

function getSystemPrefersDark(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  return window.matchMedia('(prefers-color-scheme: dark)').matches;
}

function resolveTheme(mode: ThemeMode, systemDark: boolean): ThemePresetId {
  if (mode === 'dark') return 'moonlit-moss';
  if (mode === 'light') return 'meadow-light';
  return systemDark ? 'moonlit-moss' : 'meadow-light';
}

function applyThemeToDom(themeId: ThemePresetId, fontScale: FontScale, mode: ThemeMode): void {
  const root = document.documentElement;
  const themeColor = THEME_PRESETS[themeId].themeColor;
  root.setAttribute('data-theme', themeId);
  root.setAttribute('data-font-scale', fontScale);
  root.style.backgroundColor = themeColor;

  const metas = document.querySelectorAll('meta[name="theme-color"]');
  metas.forEach((meta) => {
    meta.setAttribute('content', themeColor);
  });

  // Keep localStorage strictly for synchronous pre-hydration boot (prevents theme flash).
  try {
    localStorage.setItem(THEME_BOOT_KEYS.mode, mode);
    localStorage.setItem(THEME_BOOT_KEYS.fontScale, fontScale);
  } catch {
    // Ignore storage quota or private browsing errors
  }
}

function getInitialMode(): ThemeMode {
  try {
    const stored = localStorage.getItem(THEME_BOOT_KEYS.mode);
    if (stored === 'light' || stored === 'dark' || stored === 'system') return stored;
  } catch {
    // Ignore
  }
  return DEFAULT_PREFERENCES.themeMode;
}

function getInitialFontScale(): FontScale {
  try {
    const stored = localStorage.getItem(THEME_BOOT_KEYS.fontScale);
    if (stored === 'compact' || stored === 'comfortable' || stored === 'relaxed') return stored;
  } catch {
    // Ignore
  }
  return DEFAULT_PREFERENCES.fontScale;
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [preferences, setPreferences] = useState<UserPreferences>(() => ({
    ...DEFAULT_PREFERENCES,
    themeMode: getInitialMode(),
    fontScale: getInitialFontScale(),
  }));
  const [systemDark, setSystemDark] = useState<boolean>(getSystemPrefersDark);
  const [ready, setReady] = useState(false);

  const storage = useMemo(() => getStorageAdapter(), []);

  useEffect(() => {
    let active = true;
    storage.preferences
      .get()
      .then((prefs) => {
        if (!active) return;
        setPreferences(prefs);
        setReady(true);
      })
      .catch((err) => {
        console.error('[deer-diary] failed to load preferences:', err);
        if (active) setReady(true);
      });
    return () => {
      active = false;
    };
  }, [storage]);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const onChange = (event: MediaQueryListEvent) => setSystemDark(event.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  const resolvedThemeId = useMemo(
    () => resolveTheme(preferences.themeMode, systemDark),
    [preferences.themeMode, systemDark]
  );

  useEffect(() => {
    applyThemeToDom(resolvedThemeId, preferences.fontScale, preferences.themeMode);
  }, [resolvedThemeId, preferences.fontScale, preferences.themeMode]);

  const updatePreferences = useCallback(
    async (patch: Partial<UserPreferences>) => {
      setPreferences((prev) => ({ ...prev, ...patch }));
      const persisted = await storage.preferences.update(patch);
      setPreferences(persisted);
    },
    [storage]
  );

  const setThemeMode = useCallback(
    async (themeMode: ThemeMode) => {
      await updatePreferences({ themeMode });
    },
    [updatePreferences]
  );

  const setFontScale = useCallback(
    async (fontScale: FontScale) => {
      await updatePreferences({ fontScale });
    },
    [updatePreferences]
  );

  const value = useMemo<ThemeContextValue>(
    () => ({
      preferences,
      resolvedThemeId,
      isDark: resolvedThemeId === 'moonlit-moss',
      setThemeMode,
      setFontScale,
      updatePreferences,
      ready,
    }),
    [preferences, resolvedThemeId, setThemeMode, setFontScale, updatePreferences, ready]
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme(): ThemeContextValue {
  const ctx = useContext(ThemeContext);
  if (!ctx) {
    throw new Error('useTheme must be used inside ThemeProvider');
  }
  return ctx;
}
