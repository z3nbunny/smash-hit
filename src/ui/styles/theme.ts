/**
 * Centralized UI & Canvas Theme system.
 *
 * All interface colors, surfaces, radii, and font stacks are stored in a
 * versioned {@link ThemeBlueprint} and injected as CSS Custom Properties on
 * `document.documentElement`. Future Theme Editors and mod packs swap themes
 * live by calling {@link ThemeManager.applyBlueprint} with zero component edits.
 */

export const THEME_SCHEMA_VERSION = 1;

export interface ThemeColors {
  /** 3D scene void color behind the arena (hex string). */
  canvasBackdrop: string;
  /** Primary solid panel background (warm oat cream). */
  surface: string;
  /** Translucent floating panel background for in-battle HUD/Deck. */
  surfaceTranslucent: string;
  /** Elevated cards, buttons, and inputs (alabaster linen). */
  surfaceElevated: string;
  /** Recessed tracks, slider rails, and code boxes (putty sand). */
  surfaceRecessed: string;
  /** Subtle control divider border. */
  border: string;
  /** Emphasized active/focused border. */
  borderStrong: string;
  /** Primary high-contrast ink (deep espresso charcoal). */
  ink: string;
  /** Secondary caption/unit ink (warm umber gray). */
  inkMuted: string;
  /** Primary interactive accent (terracotta persimmon). */
  accentPrimary: string;
  /** Secondary highlight & controller focus accent (slate cobalt). */
  accentSecondary: string;
  /** Modified-field indicator & frozen-state badge (ochre mustard). */
  accentWarning: string;
  /** Live/active switch indicator (sage moss). */
  accentPositive: string;
  /** Destructive reset/delete accent (muted brick crimson). */
  accentDanger: string;
  /** Distinct warm, medium-saturation player identification colors (P1–P4). */
  players: readonly [string, string, string, string];
}

export interface ThemeTypography {
  /** High-visibility narrow sans-serif for headers, titles, and tabs. */
  displayFamily: string;
  /** Clean readable sans-serif for labels and prose. */
  bodyFamily: string;
  /** Tabular monospace for numeric readouts, frame counts, and JSON. */
  monoFamily: string;
}

export interface ThemeBlueprint {
  schemaVersion: number;
  type: 'theme';
  name: string;
  colors: ThemeColors;
  typography: ThemeTypography;
}

/**
 * Default "Warm Oat Studio" theme: open, light, understated warm off-whites
 * with grounded terracotta, cobalt, ochre, and sage accents.
 */
export const WARM_OAT_STUDIO_THEME: ThemeBlueprint = {
  schemaVersion: THEME_SCHEMA_VERSION,
  type: 'theme',
  name: 'Warm Oat Studio',
  colors: {
    canvasBackdrop: '#e6e0d5',
    surface: '#f5f1e8',
    surfaceTranslucent: 'rgba(245, 241, 232, 0.93)',
    surfaceElevated: '#faf8f3',
    surfaceRecessed: '#e5dec9',
    border: 'rgba(38, 35, 31, 0.14)',
    borderStrong: 'rgba(38, 35, 31, 0.30)',
    ink: '#26231f',
    inkMuted: '#6e685e',
    accentPrimary: '#c85a32',
    accentSecondary: '#3e6990',
    accentWarning: '#b8821d',
    accentPositive: '#447654',
    accentDanger: '#b84237',
    players: ['#c85a32', '#3e6990', '#b8821d', '#447654'],
  },
  typography: {
    displayFamily: '"Barlow Condensed", "Arial Narrow", system-ui, sans-serif',
    bodyFamily: '"Plus Jakarta Sans", system-ui, -apple-system, sans-serif',
    monoFamily: '"IBM Plex Mono", ui-monospace, SFMono-Regular, monospace',
  },
};

export type ThemeListener = (blueprint: ThemeBlueprint) => void;

export class ThemeManager {
  private static instance: ThemeManager | null = null;

  private activeTheme: ThemeBlueprint = WARM_OAT_STUDIO_THEME;
  private readonly listeners = new Set<ThemeListener>();

  private constructor() {
    this.injectCssVariables(this.activeTheme);
  }

  public static getInstance(): ThemeManager {
    if (!ThemeManager.instance) {
      ThemeManager.instance = new ThemeManager();
    }
    return ThemeManager.instance;
  }

  public getTheme(): ThemeBlueprint {
    return this.activeTheme;
  }

  public applyBlueprint(blueprint: ThemeBlueprint): void {
    this.activeTheme = blueprint;
    this.injectCssVariables(blueprint);
    for (const listener of this.listeners) {
      listener(blueprint);
    }
  }

  public resetToDefault(): void {
    this.applyBlueprint(WARM_OAT_STUDIO_THEME);
  }

  public subscribe(listener: ThemeListener): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  private injectCssVariables(bp: ThemeBlueprint): void {
    if (typeof document === 'undefined') return;
    const root = document.documentElement.style;
    const { colors, typography } = bp;

    root.setProperty('--ui-canvas-backdrop', colors.canvasBackdrop);
    root.setProperty('--ui-surface', colors.surface);
    root.setProperty('--ui-surface-translucent', colors.surfaceTranslucent);
    root.setProperty('--ui-surface-elevated', colors.surfaceElevated);
    root.setProperty('--ui-surface-recessed', colors.surfaceRecessed);
    root.setProperty('--ui-border', colors.border);
    root.setProperty('--ui-border-strong', colors.borderStrong);
    root.setProperty('--ui-ink', colors.ink);
    root.setProperty('--ui-ink-muted', colors.inkMuted);
    root.setProperty('--ui-accent-primary', colors.accentPrimary);
    root.setProperty('--ui-accent-secondary', colors.accentSecondary);
    root.setProperty('--ui-accent-warning', colors.accentWarning);
    root.setProperty('--ui-accent-positive', colors.accentPositive);
    root.setProperty('--ui-accent-danger', colors.accentDanger);

    root.setProperty('--ui-player-1', colors.players[0]);
    root.setProperty('--ui-player-2', colors.players[1]);
    root.setProperty('--ui-player-3', colors.players[2]);
    root.setProperty('--ui-player-4', colors.players[3]);

    root.setProperty('--font-display', typography.displayFamily);
    root.setProperty('--font-body', typography.bodyFamily);
    root.setProperty('--font-mono', typography.monoFamily);

    root.setProperty('--ui-radius-sm', '4px');
    root.setProperty('--ui-radius-md', '8px');
    root.setProperty('--ui-shadow-panel', '0 14px 36px rgba(38, 35, 31, 0.16)');
  }
}

/**
 * Semantic CSS variable reference helpers so React components never embed
 * raw hex codes or font names directly in style objects.
 */
export const uiVars = {
  surface: 'var(--ui-surface)',
  surfaceTranslucent: 'var(--ui-surface-translucent)',
  surfaceElevated: 'var(--ui-surface-elevated)',
  surfaceRecessed: 'var(--ui-surface-recessed)',
  border: 'var(--ui-border)',
  borderStrong: 'var(--ui-border-strong)',
  ink: 'var(--ui-ink)',
  inkMuted: 'var(--ui-ink-muted)',
  accentPrimary: 'var(--ui-accent-primary)',
  accentSecondary: 'var(--ui-accent-secondary)',
  accentWarning: 'var(--ui-accent-warning)',
  accentPositive: 'var(--ui-accent-positive)',
  accentDanger: 'var(--ui-accent-danger)',
  fontDisplay: 'var(--font-display)',
  fontBody: 'var(--font-body)',
  fontMono: 'var(--font-mono)',
  radiusSm: 'var(--ui-radius-sm)',
  radiusMd: 'var(--ui-radius-md)',
  shadowPanel: 'var(--ui-shadow-panel)',
} as const;