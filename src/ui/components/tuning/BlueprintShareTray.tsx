import { uiVars } from '../../styles/theme';

interface BlueprintShareTrayProps {
  jsonBuffer: string;
  onChangeBuffer: (value: string) => void;
  onCopy: () => void;
  onApply: () => void;
}

/**
 * Copy/paste JSON blueprint exchange drawer for sharing TuningConfig rulesets.
 */
export function BlueprintShareTray({
  jsonBuffer,
  onChangeBuffer,
  onCopy,
  onApply,
}: BlueprintShareTrayProps) {
  return (
    <section
      style={{
        padding: '10px 14px',
        borderTop: `1px solid ${uiVars.border}`,
        background: uiVars.surfaceRecessed,
        display: 'flex',
        flexDirection: 'column',
        gap: '6px',
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <span
          style={{
            fontFamily: uiVars.fontMono,
            fontSize: '10px',
            fontWeight: 600,
            color: uiVars.inkMuted,
            letterSpacing: '0.07em',
          }}
        >
          BLUEPRINT JSON
        </span>

        <div style={{ display: 'flex', gap: '6px' }}>
          <button type="button" onClick={onCopy} style={trayBtnStyle}>
            COPY
          </button>
          <button type="button" onClick={onApply} style={trayBtnStyle}>
            APPLY
          </button>
        </div>
      </div>

      <textarea
        rows={3}
        value={jsonBuffer}
        onChange={(e) => onChangeBuffer(e.target.value)}
        placeholder="Click COPY to export rules, or paste a JSON blueprint and hit APPLY..."
        style={{
          width: '100%',
          resize: 'none',
          padding: '6px 8px',
          background: uiVars.surfaceElevated,
          border: `1px solid ${uiVars.border}`,
          borderRadius: uiVars.radiusSm,
          color: uiVars.ink,
          fontFamily: uiVars.fontMono,
          fontSize: '10px',
        }}
      />
    </section>
  );
}

const trayBtnStyle = {
  padding: '4px 8px',
  borderRadius: uiVars.radiusSm,
  border: `1px solid ${uiVars.border}`,
  background: uiVars.surfaceElevated,
  color: uiVars.ink,
  fontFamily: uiVars.fontMono,
  fontSize: '10px',
  fontWeight: 600,
  cursor: 'pointer',
} as const;