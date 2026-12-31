import {
  FACTORY_DEFAULTS,
  TUNING_CATEGORIES,
  type TuningCategory,
  type TuningConfig,
} from '../../../engine/config/TuningManager';
import { uiVars } from '../../styles/theme';

interface ChannelTabsProps {
  activeTab: TuningCategory;
  config: TuningConfig;
  onSelectTab: (tab: TuningCategory) => void;
}

/**
 * Five-channel selector strip switchable by click or gamepad LB / RB bumpers.
 */
export function ChannelTabs({ activeTab, config, onSelectTab }: ChannelTabsProps) {
  return (
    <nav
      aria-label="Tuning Channels"
      style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(5, 1fr)',
        borderBottom: `1px solid ${uiVars.border}`,
        background: uiVars.surfaceRecessed,
      }}
    >
      {TUNING_CATEGORIES.map((cat) => {
        const active = cat.id === activeTab;
        const catConfig = config[cat.id] as unknown as Record<string, unknown>;
        const catDefault = FACTORY_DEFAULTS[cat.id] as unknown as Record<string, unknown>;
        const hasMods = cat.fields.some((f) => catConfig[f.key] !== catDefault[f.key]);

        return (
          <button
            key={cat.id}
            type="button"
            onClick={() => onSelectTab(cat.id)}
            style={{
              padding: '8px 4px',
              border: 'none',
              borderBottom: active
                ? `2px solid ${uiVars.accentPrimary}`
                : '2px solid transparent',
              background: active ? uiVars.surface : 'transparent',
              color: active ? uiVars.ink : uiVars.inkMuted,
              cursor: 'pointer',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: '2px',
            }}
          >
            <span
              style={{
                fontFamily: uiVars.fontMono,
                fontSize: '9px',
                color: hasMods ? uiVars.accentPrimary : uiVars.inkMuted,
                fontWeight: hasMods ? 600 : 400,
              }}
            >
              {cat.code}
              {hasMods ? ' •' : ''}
            </span>
            <span
              style={{
                fontFamily: uiVars.fontDisplay,
                fontSize: '14px',
                fontWeight: active ? 700 : 600,
                letterSpacing: '0.06em',
                lineHeight: 1.1,
              }}
            >
              {cat.label.toUpperCase()}
            </span>
          </button>
        );
      })}
    </nav>
  );
}