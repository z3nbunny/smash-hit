import { uiVars } from '../../styles/theme';

interface DeckHeaderProps {
  ownerSlot: number | null;
  isFrozen: boolean;
  onToggleFreeze: () => void;
  onClose: () => void;
}

/**
 * Top hardware bar displaying deck title, active controller owner badge,
 * dedicated LIVE/FROZEN breaker switch, and dismiss control.
 */
export function DeckHeader({
  ownerSlot,
  isFrozen,
  onToggleFreeze,
  onClose,
}: DeckHeaderProps) {
  return (
    <header
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: '10px 14px',
        borderBottom: `1px solid ${uiVars.border}`,
        background: uiVars.surfaceElevated,
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
        <span
          style={{
            width: '8px',
            height: '8px',
            borderRadius: '50%',
            background: isFrozen ? uiVars.accentWarning : uiVars.accentPositive,
          }}
        />
        <span
          style={{
            fontFamily: uiVars.fontDisplay,
            fontSize: '18px',
            fontWeight: 700,
            letterSpacing: '0.07em',
            color: uiVars.ink,
            lineHeight: 1,
          }}
        >
          TUNING DECK
        </span>
        {ownerSlot !== null && (
          <span
            style={{
              padding: '2px 6px',
              borderRadius: uiVars.radiusSm,
              background: uiVars.surfaceRecessed,
              color: uiVars.accentSecondary,
              fontFamily: uiVars.fontMono,
              fontSize: '10px',
              fontWeight: 600,
            }}
          >
            P{ownerSlot + 1} CTRL
          </span>
        )}
      </div>

      <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
        <button
          type="button"
          onClick={onToggleFreeze}
          title="Pause or Resume Physics (Start / Esc)"
          style={{
            padding: '4px 9px',
            borderRadius: uiVars.radiusSm,
            border: `1px solid ${isFrozen ? uiVars.accentWarning : uiVars.accentPositive}`,
            background: uiVars.surfaceElevated,
            color: isFrozen ? uiVars.accentWarning : uiVars.accentPositive,
            fontFamily: uiVars.fontMono,
            fontSize: '10px',
            fontWeight: 600,
            letterSpacing: '0.06em',
            cursor: 'pointer',
          }}
        >
          {isFrozen ? 'PAUSED' : 'LIVE'}
        </button>

        <button
          type="button"
          onClick={onClose}
          style={{
            padding: '4px 9px',
            borderRadius: uiVars.radiusSm,
            border: `1px solid ${uiVars.border}`,
            background: uiVars.surface,
            color: uiVars.inkMuted,
            fontFamily: uiVars.fontMono,
            fontSize: '10px',
            fontWeight: 500,
            cursor: 'pointer',
          }}
        >
          HIDE
        </button>
      </div>
    </header>
  );
}