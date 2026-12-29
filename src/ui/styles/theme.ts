export const theme = {
  colors: {
    bgOverlay: 'rgba(12, 12, 16, 0.82)',
    surface: '#18181f',
    surfaceHover: '#24242e',
    border: 'rgba(255, 255, 255, 0.12)',
    textPrimary: '#ececf1',
    textMuted: '#8e8ea0',
    meterFill: '#d8dce3',
    meterNotch: '#0c0c10',
    meterTrack: 'rgba(20, 20, 26, 0.55)',
    players: ['#e05252', '#4c8bf5', '#e5b842', '#48b878'] as const,
  },
  typography: {
    fontFamily: 'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
    monoFamily: 'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace',
  },
  spacing: {
    xs: '4px',
    sm: '8px',
    md: '16px',
    lg: '24px',
  },
  transitions: {
    hudFade: '220ms ease-out',
  },
} as const;