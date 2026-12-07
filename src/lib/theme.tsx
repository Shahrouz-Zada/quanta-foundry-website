'use client';
// =============================================================================
// ThemeProvider — Scientific Studio V3.1 themes & reading preferences
// Supports Focus Light, Dusk Slate, and Quanta Dark, plus optional Light
// sidebar, collapsible rail, session outline toggle, reading font/size/leading,
// spacing density, and shared Search / Settings dialog triggers.
// =============================================================================

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react';

export type WQTheme = 'focus-light' | 'dusk' | 'quanta-dark';
export type WQSidebarStyle = 'shell' | 'light';
export type WQReadingFont = 'sans' | 'serif';
export type WQDensity = 'compact' | 'normal' | 'spacious';

export const WQ_THEMES: readonly WQTheme[] = ['focus-light', 'dusk', 'quanta-dark'];

export interface StudioPrefs {
  theme: WQTheme;
  sidebarStyle: WQSidebarStyle;
  sidebarCollapsed: boolean;
  showOutline: boolean;
  maxToolsShown: 4 | 5 | 6;
  readingSize: number;
  readingFont: WQReadingFont;
  lineSpacing: number;
  density: WQDensity;
}

const DEFAULT_PREFS: StudioPrefs = {
  theme: 'focus-light',
  sidebarStyle: 'shell',
  sidebarCollapsed: false,
  showOutline: true,
  maxToolsShown: 5,
  readingSize: 16,
  readingFont: 'sans',
  lineSpacing: 1.65,
  density: 'normal',
};

interface ThemeContextValue extends StudioPrefs {
  setTheme: (t: WQTheme) => void;
  toggleTheme: () => void;
  updatePrefs: (patch: Partial<StudioPrefs>) => void;
  toggleSidebar: () => void;
  // Shared Studio dialogs & focus state
  searchOpen: boolean;
  searchToolsOnly: boolean;
  openSearch: (toolsOnly?: boolean) => void;
  closeSearch: () => void;
  settingsOpen: boolean;
  setSettingsOpen: (open: boolean) => void;
  labToolsOpen: boolean;
  setLabToolsOpen: (open: boolean) => void;
  deepFocus: boolean;
  setDeepFocus: (on: boolean) => void;
  expandedView: boolean;
  setExpandedView: (on: boolean) => void;
}

const ThemeContext = createContext<ThemeContextValue>({
  ...DEFAULT_PREFS,
  setTheme: () => {},
  toggleTheme: () => {},
  updatePrefs: () => {},
  toggleSidebar: () => {},
  searchOpen: false,
  searchToolsOnly: false,
  openSearch: () => {},
  closeSearch: () => {},
  settingsOpen: false,
  setSettingsOpen: () => {},
  labToolsOpen: false,
  setLabToolsOpen: () => {},
  deepFocus: false,
  setDeepFocus: () => {},
  expandedView: false,
  setExpandedView: () => {},
});

const LEGACY_THEME_KEY = 'wq-theme';
const PREFS_KEY = 'wq-studio-prefs-v1';

function isValidTheme(v: unknown): v is WQTheme {
  return v === 'focus-light' || v === 'dusk' || v === 'quanta-dark';
}

export function ThemeProvider({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  const [prefs, setPrefs] = useState<StudioPrefs>(DEFAULT_PREFS);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchToolsOnly, setSearchToolsOnly] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [labToolsOpen, setLabToolsOpen] = useState(false);
  const [deepFocus, setDeepFocus] = useState(false);
  const [expandedView, setExpandedView] = useState(false);
  const wrapperRef = useRef<HTMLDivElement>(null);

  // Restore saved preferences on mount (migrating legacy 'wq-theme' if present)
  useEffect(() => {
    try {
      const raw = localStorage.getItem(PREFS_KEY);
      const legacy = localStorage.getItem(LEGACY_THEME_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<StudioPrefs>;
        setPrefs((prev) => ({
          theme: isValidTheme(parsed.theme) ? parsed.theme : prev.theme,
          sidebarStyle: parsed.sidebarStyle === 'light' ? 'light' : 'shell',
          sidebarCollapsed: Boolean(parsed.sidebarCollapsed),
          showOutline: parsed.showOutline !== false,
          maxToolsShown: parsed.maxToolsShown === 4 || parsed.maxToolsShown === 6 ? parsed.maxToolsShown : 5,
          readingSize: typeof parsed.readingSize === 'number' ? Math.min(22, Math.max(15, parsed.readingSize)) : 16,
          readingFont: parsed.readingFont === 'serif' ? 'serif' : 'sans',
          lineSpacing: parsed.lineSpacing === 1.5 || parsed.lineSpacing === 1.7 || parsed.lineSpacing === 2 ? parsed.lineSpacing : 1.65,
          density: parsed.density === 'compact' || parsed.density === 'spacious' ? parsed.density : 'normal',
        }));
      } else if (isValidTheme(legacy)) {
        setPrefs((prev) => ({ ...prev, theme: legacy }));
      }
    } catch {
      /* storage blocked */
    }
  }, []);

  // Apply data attributes & CSS custom properties onto the theme wrapper
  useEffect(() => {
    const el = wrapperRef.current;
    if (!el) return;
    el.setAttribute('data-wq-theme', prefs.theme);
    el.setAttribute('data-wq-sidebar', prefs.sidebarStyle);
    el.setAttribute('data-wq-density', prefs.density);
    el.style.setProperty('--wq-read-size', `${prefs.readingSize}px`);
    el.style.setProperty('--wq-read-leading', String(prefs.lineSpacing));
    el.style.setProperty(
      '--wq-read-font',
      prefs.readingFont === 'serif' ? 'var(--wq-font-serif)' : 'inherit',
    );
  }, [prefs]);

  const updatePrefs = useCallback((patch: Partial<StudioPrefs>) => {
    setPrefs((prev) => {
      const next = { ...prev, ...patch };
      try {
        localStorage.setItem(PREFS_KEY, JSON.stringify(next));
        localStorage.setItem(LEGACY_THEME_KEY, next.theme);
      } catch {
        /* storage blocked */
      }
      return next;
    });
  }, []);

  const setTheme = useCallback(
    (theme: WQTheme) => updatePrefs({ theme }),
    [updatePrefs],
  );

  const toggleTheme = useCallback(() => {
    setPrefs((prev) => {
      const idx = WQ_THEMES.indexOf(prev.theme);
      const theme = WQ_THEMES[(idx + 1) % WQ_THEMES.length];
      const next = { ...prev, theme };
      try {
        localStorage.setItem(PREFS_KEY, JSON.stringify(next));
        localStorage.setItem(LEGACY_THEME_KEY, theme);
      } catch {
        /* storage blocked */
      }
      return next;
    });
  }, []);

  const toggleSidebar = useCallback(() => {
    setPrefs((prev) => {
      const next = { ...prev, sidebarCollapsed: !prev.sidebarCollapsed };
      try {
        localStorage.setItem(PREFS_KEY, JSON.stringify(next));
      } catch {
        /* storage blocked */
      }
      return next;
    });
  }, []);

  const openSearch = useCallback((toolsOnly = false) => {
    setSearchToolsOnly(toolsOnly);
    setSearchOpen(true);
  }, []);

  const closeSearch = useCallback(() => {
    setSearchOpen(false);
    setSearchToolsOnly(false);
  }, []);

  return (
    <ThemeContext.Provider
      value={{
        ...prefs,
        setTheme,
        toggleTheme,
        updatePrefs,
        toggleSidebar,
        searchOpen,
        searchToolsOnly,
        openSearch,
        closeSearch,
        settingsOpen,
        setSettingsOpen,
        labToolsOpen,
        setLabToolsOpen,
        deepFocus,
        setDeepFocus,
        expandedView,
        setExpandedView,
      }}
    >
      <div
        ref={wrapperRef}
        data-wq-theme={prefs.theme}
        data-wq-sidebar={prefs.sidebarStyle}
        data-wq-density={prefs.density}
        className={className}
      >
        {children}
      </div>
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  return useContext(ThemeContext);
}
