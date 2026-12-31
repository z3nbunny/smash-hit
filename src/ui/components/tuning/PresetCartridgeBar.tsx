import { useState } from 'react';
import type { TuningPreset } from '../../../engine/config/TuningManager';
import { uiVars } from '../../styles/theme';

interface PresetCartridgeBarProps {
  presets: readonly TuningPreset[];
  activePresetId: string | null;
  onSelectPreset: (presetId: string) => void;
  onSavePreset: (name: string) => void;
  onDeletePreset: (presetId: string) => void;
}

/**
 * Cartridge selector for built-in and custom saved House Rules presets.
 */
export function PresetCartridgeBar({
  presets,
  activePresetId,
  onSelectPreset,
  onSavePreset,
  onDeletePreset,
}: PresetCartridgeBarProps) {
  const [showSaveBar, setShowSaveBar] = useState(false);
  const [nameInput, setNameInput] = useState('');

  const selectedPreset = presets.find((p) => p.id === activePresetId) ?? null;

  const submitSave = () => {
    const trimmed = nameInput.trim();
    if (!trimmed) return;
    onSavePreset(trimmed);
    setNameInput('');
    setShowSaveBar(false);
  };

  return (
    <section
      style={{
        padding: '10px 14px',
        borderBottom: `1px solid ${uiVars.border}`,
        display: 'flex',
        flexDirection: 'column',
        gap: '8px',
      }}
    >
      <div style={{ display: 'flex', gap: '6px', alignItems: 'center' }}>
        <select
          aria-label="House Rules Preset"
          value={activePresetId ?? '__custom__'}
          onChange={(e) => {
            if (e.target.value !== '__custom__') {
              onSelectPreset(e.target.value);
            }
          }}
          style={{
            flex: 1,
            padding: '6px 8px',
            background: uiVars.surfaceElevated,
            border: `1px solid ${uiVars.border}`,
            borderRadius: uiVars.radiusSm,
            color: uiVars.ink,
            fontFamily: uiVars.fontMono,
            fontSize: '11px',
          }}
        >
          {activePresetId === null && (
            <option value="__custom__">* Unsaved Patch (Modified)</option>
          )}
          <optgroup label="Built-In Cartridges">
            {presets
              .filter((p) => p.builtIn)
              .map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
          </optgroup>
          {presets.some((p) => !p.builtIn) && (
            <optgroup label="Saved House Rules">
              {presets
                .filter((p) => !p.builtIn)
                .map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
            </optgroup>
          )}
        </select>

        <button
          type="button"
          onClick={() => setShowSaveBar((v) => !v)}
          style={actionBtnStyle}
        >
          SAVE
        </button>

        {selectedPreset && !selectedPreset.builtIn && (
          <button
            type="button"
            onClick={() => onDeletePreset(selectedPreset.id)}
            style={{
              ...actionBtnStyle,
              color: uiVars.accentDanger,
              borderColor: uiVars.accentDanger,
            }}
          >
            DEL
          </button>
        )}
      </div>

      {showSaveBar && (
        <div style={{ display: 'flex', gap: '6px' }}>
          <input
            type="text"
            value={nameInput}
            onChange={(e) => setNameInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') submitSave();
            }}
            placeholder="Name cartridge (e.g. Loft Chaos)"
            style={{
              flex: 1,
              padding: '6px 8px',
              background: uiVars.surfaceElevated,
              border: `1px solid ${uiVars.accentPrimary}`,
              borderRadius: uiVars.radiusSm,
              color: uiVars.ink,
              fontFamily: uiVars.fontMono,
              fontSize: '11px',
            }}
          />
          <button type="button" onClick={submitSave} style={actionBtnStyle}>
            OK
          </button>
        </div>
      )}
    </section>
  );
}

const actionBtnStyle = {
  padding: '6px 9px',
  borderRadius: uiVars.radiusSm,
  border: `1px solid ${uiVars.border}`,
  background: uiVars.surfaceElevated,
  color: uiVars.ink,
  fontFamily: uiVars.fontMono,
  fontSize: '10px',
  fontWeight: 600,
  letterSpacing: '0.05em',
  cursor: 'pointer',
} as const;