import { useEffect, useMemo, useState } from 'react';
import {
  FACTORY_DEFAULTS,
  TUNING_CATEGORIES,
  TuningManager,
  type TuningCategory,
  type TuningConfig,
  type TuningFieldDescriptor,
} from '../../engine/config/TuningManager';
import { useGameStore } from '../../bridge/gameStore';
import { theme } from '../styles/theme';

const ACCENT_AMBER = '#e5b842';
const ACCENT_GREEN = '#48b878';
const ACCENT_RED = '#e05252';

export function TuningDeck() {
  const manager = useMemo(() => TuningManager.getInstance(), []);
  const isOpen = useGameStore((s) => s.tuningDeckOpen);
  const setOpen = useGameStore((s) => s.setTuningDeckOpen);
  const isFrozen = useGameStore((s) => s.simulationFrozen);
  const setFrozen = useGameStore((s) => s.setSimulationFrozen);

  const [config, setConfig] = useState<TuningConfig>(() => manager.getConfig());
  const [presets, setPresets] = useState(() => manager.getPresets());
  const [activePresetId, setActivePresetId] = useState(() => manager.getActivePresetId());
  const [activeTab, setActiveTab] = useState<TuningCategory>('world');

  const [showSaveBar, setShowSaveBar] = useState(false);
  const [presetNameInput, setPresetNameInput] = useState('');
  const [showShareTray, setShowShareTray] = useState(false);
  const [jsonBuffer, setJsonBuffer] = useState('');
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  useEffect(() => {
    return manager.subscribe((nextConfig) => {
      setConfig(nextConfig);
      setPresets(manager.getPresets());
      setActivePresetId(manager.getActivePresetId());
    });
  }, [manager]);

  const flashStatus = (msg: string) => {
    setStatusMessage(msg);
    window.setTimeout(() => {
      setStatusMessage((curr) => (curr === msg ? null : curr));
    }, 2400);
  };

  const currentTabDescriptor =
    TUNING_CATEGORIES.find((c) => c.id === activeTab) ?? TUNING_CATEGORIES[0];

  const selectedPreset = presets.find((p) => p.id === activePresetId) ?? null;

  const handleSavePreset = () => {
    const saved = manager.saveUserPreset(presetNameInput);
    if (!saved) return;
    setPresetNameInput('');
    setShowSaveBar(false);
    flashStatus(`Saved cartridge "${saved.name}"`);
  };

  const handleDeletePreset = () => {
    if (!selectedPreset || selectedPreset.builtIn) return;
    const deletedName = selectedPreset.name;
    if (manager.deleteUserPreset(selectedPreset.id)) {
      flashStatus(`Deleted "${deletedName}"`);
    }
  };

  const handleCopyJson = async () => {
    const exported = manager.exportBlueprintJson(selectedPreset?.name ?? 'Custom Loft Rules');
    setJsonBuffer(exported);
    try {
      await navigator.clipboard.writeText(exported);
      flashStatus('Copied JSON blueprint to clipboard');
    } catch {
      flashStatus('Blueprint generated — copy from box below');
    }
  };

  const handleImportJson = () => {
    const result = manager.importBlueprintJson(jsonBuffer);
    if (result.ok) {
      flashStatus(`Loaded "${result.name}"`);
    } else {
      flashStatus(`Import error: ${result.error}`);
    }
  };

  if (!isOpen) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        style={{
          position: 'fixed',
          top: '14px',
          right: '14px',
          zIndex: 40,
          display: 'flex',
          alignItems: 'center',
          gap: '8px',
          padding: '7px 12px',
          background: 'rgba(18, 18, 24, 0.84)',
          border: `1px solid ${theme.colors.border}`,
          borderRadius: '4px',
          color: theme.colors.textPrimary,
          fontFamily: theme.typography.monoFamily,
          fontSize: '11px',
          letterSpacing: '0.08em',
          cursor: 'pointer',
          backdropFilter: 'blur(8px)',
        }}
      >
        <span
          style={{
            width: '7px',
            height: '7px',
            borderRadius: '50%',
            background: isFrozen ? ACCENT_AMBER : ACCENT_GREEN,
            boxShadow: `0 0 6px ${isFrozen ? ACCENT_AMBER : ACCENT_GREEN}`,
          }}
        />
        <span>PATCH DECK</span>
        <span style={{ color: theme.colors.textMuted }}>[TAB / SEL]</span>
      </button>
    );
  }

  return (
    <aside
      aria-label="Live Tuning Deck"
      style={{
        position: 'fixed',
        top: '12px',
        right: '12px',
        bottom: '12px',
        width: 'min(400px, calc(100vw - 24px))',
        zIndex: 50,
        display: 'flex',
        flexDirection: 'column',
        background: 'rgba(15, 16, 22, 0.90)',
        border: '1px solid rgba(255, 255, 255, 0.16)',
        borderRadius: '6px',
        boxShadow: '0 16px 48px rgba(0, 0, 0, 0.65)',
        backdropFilter: 'blur(12px)',
        color: theme.colors.textPrimary,
        fontFamily: theme.typography.fontFamily,
        overflow: 'hidden',
        userSelect: 'none',
      }}
    >
      {/* Hardware Header Strip */}
      <header
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '10px 12px',
          borderBottom: `1px solid ${theme.colors.border}`,
          background: 'rgba(255, 255, 255, 0.03)',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <span
            style={{
              width: '8px',
              height: '8px',
              borderRadius: '50%',
              background: isFrozen ? ACCENT_AMBER : ACCENT_GREEN,
              boxShadow: `0 0 8px ${isFrozen ? ACCENT_AMBER : ACCENT_GREEN}`,
            }}
          />
          <span
            style={{
              fontFamily: theme.typography.monoFamily,
              fontSize: '12px',
              fontWeight: 700,
              letterSpacing: '0.1em',
            }}
          >
            PATCH BAY // TUNING DECK
          </span>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
          <button
            type="button"
            onClick={() => setFrozen(!isFrozen)}
            title="Toggle Live vs Frozen Physics"
            style={{
              padding: '4px 8px',
              borderRadius: '3px',
              border: `1px solid ${isFrozen ? ACCENT_AMBER : ACCENT_GREEN}`,
              background: isFrozen
                ? 'rgba(229, 184, 66, 0.14)'
                : 'rgba(72, 184, 120, 0.14)',
              color: isFrozen ? ACCENT_AMBER : ACCENT_GREEN,
              fontFamily: theme.typography.monoFamily,
              fontSize: '10px',
              fontWeight: 700,
              letterSpacing: '0.08em',
              cursor: 'pointer',
            }}
          >
            {isFrozen ? 'FROZEN' : 'LIVE'}
          </button>

          <button
            type="button"
            onClick={() => setOpen(false)}
            style={{
              padding: '4px 8px',
              borderRadius: '3px',
              border: `1px solid ${theme.colors.border}`,
              background: theme.colors.surface,
              color: theme.colors.textMuted,
              fontFamily: theme.typography.monoFamily,
              fontSize: '10px',
              cursor: 'pointer',
            }}
          >
            HIDE
          </button>
        </div>
      </header>

      {/* Preset Cartridge Bay */}
      <section
        style={{
          padding: '10px 12px',
          borderBottom: `1px solid ${theme.colors.border}`,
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
                manager.applyPreset(e.target.value);
                flashStatus('Cartridge loaded');
              }
            }}
            style={{
              flex: 1,
              padding: '6px 8px',
              background: theme.colors.surface,
              border: `1px solid ${theme.colors.border}`,
              borderRadius: '4px',
              color: theme.colors.textPrimary,
              fontFamily: theme.typography.monoFamily,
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
            style={smallBtnStyle}
          >
            SAVE
          </button>

          {selectedPreset && !selectedPreset.builtIn && (
            <button
              type="button"
              onClick={handleDeletePreset}
              style={{ ...smallBtnStyle, color: ACCENT_RED, borderColor: 'rgba(224,82,82,0.4)' }}
            >
              DEL
            </button>
          )}
        </div>

        {showSaveBar && (
          <div style={{ display: 'flex', gap: '6px' }}>
            <input
              type="text"
              value={presetNameInput}
              onChange={(e) => setPresetNameInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') handleSavePreset();
              }}
              placeholder="Name cartridge (e.g. Friday Chaos)"
              style={{
                flex: 1,
                padding: '5px 8px',
                background: '#0d0e14',
                border: `1px solid ${ACCENT_AMBER}`,
                borderRadius: '4px',
                color: theme.colors.textPrimary,
                fontFamily: theme.typography.monoFamily,
                fontSize: '11px',
              }}
            />
            <button type="button" onClick={handleSavePreset} style={smallBtnStyle}>
              OK
            </button>
          </div>
        )}
      </section>

      {/* 5-Tab Channel Selector */}
      <nav
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(5, 1fr)',
          borderBottom: `1px solid ${theme.colors.border}`,
          background: 'rgba(0, 0, 0, 0.25)',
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
              onClick={() => setActiveTab(cat.id)}
              style={{
                padding: '8px 4px',
                border: 'none',
                borderBottom: active ? `2px solid ${ACCENT_AMBER}` : '2px solid transparent',
                background: active ? 'rgba(229, 184, 66, 0.08)' : 'transparent',
                color: active ? theme.colors.textPrimary : theme.colors.textMuted,
                fontFamily: theme.typography.monoFamily,
                fontSize: '10px',
                letterSpacing: '0.06em',
                cursor: 'pointer',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: '2px',
              }}
            >
              <span style={{ opacity: 0.55, fontSize: '9px' }}>
                {cat.code}
                {hasMods ? ' •' : ''}
              </span>
              <span style={{ fontWeight: active ? 700 : 500 }}>{cat.label.toUpperCase()}</span>
            </button>
          );
        })}
      </nav>

      {/* Active Channel Sliders & Switches */}
      <div
        style={{
          flex: 1,
          overflowY: 'auto',
          padding: '12px',
          display: 'flex',
          flexDirection: 'column',
          gap: '12px',
        }}
      >
        {currentTabDescriptor.fields.map((field) => (
          <TuningFieldControl
            key={`${activeTab}.${field.key}`}
            category={activeTab}
            field={field}
            config={config}
            manager={manager}
          />
        ))}
      </div>

      {/* Share / JSON Import Tray */}
      {showShareTray && (
        <section
          style={{
            padding: '10px 12px',
            borderTop: `1px solid ${theme.colors.border}`,
            background: 'rgba(0, 0, 0, 0.35)',
            display: 'flex',
            flexDirection: 'column',
            gap: '6px',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span
              style={{
                fontFamily: theme.typography.monoFamily,
                fontSize: '10px',
                color: theme.colors.textMuted,
                letterSpacing: '0.08em',
              }}
            >
              BLUEPRINT JSON (COPY / PASTE)
            </span>
            <div style={{ display: 'flex', gap: '6px' }}>
              <button type="button" onClick={handleCopyJson} style={smallBtnStyle}>
                COPY
              </button>
              <button type="button" onClick={handleImportJson} style={smallBtnStyle}>
                APPLY
              </button>
            </div>
          </div>
          <textarea
            rows={3}
            value={jsonBuffer}
            onChange={(e) => setJsonBuffer(e.target.value)}
            placeholder="Click COPY to export current rules, or paste a friend's JSON blueprint here and hit APPLY..."
            style={{
              width: '100%',
              resize: 'none',
              padding: '6px 8px',
              background: '#0b0c12',
              border: `1px solid ${theme.colors.border}`,
              borderRadius: '4px',
              color: theme.colors.textPrimary,
              fontFamily: theme.typography.monoFamily,
              fontSize: '10px',
            }}
          />
        </section>
      )}

      {/* Footer Actions & Status */}
      <footer
        style={{
          padding: '8px 12px',
          borderTop: `1px solid ${theme.colors.border}`,
          background: 'rgba(255, 255, 255, 0.02)',
          display: 'flex',
          flexDirection: 'column',
          gap: '6px',
        }}
      >
        {statusMessage && (
          <div
            style={{
              fontFamily: theme.typography.monoFamily,
              fontSize: '10px',
              color: ACCENT_AMBER,
            }}
          >
            {statusMessage}
          </div>
        )}

        <div style={{ display: 'flex', justifyContent: 'space-between', gap: '6px' }}>
          <button
            type="button"
            onClick={() => {
              const next = !showShareTray;
              setShowShareTray(next);
              if (next && !jsonBuffer) {
                setJsonBuffer(manager.exportBlueprintJson(selectedPreset?.name ?? 'Custom Loft Rules'));
              }
            }}
            style={smallBtnStyle}
          >
            {showShareTray ? 'CLOSE JSON' : 'SHARE JSON'}
          </button>

          <div style={{ display: 'flex', gap: '6px' }}>
            <button
              type="button"
              onClick={() => {
                manager.resetCategory(activeTab);
                flashStatus(`Reset ${currentTabDescriptor.label} channel`);
              }}
              style={smallBtnStyle}
            >
              RESET TAB
            </button>
            <button
              type="button"
              onClick={() => {
                manager.resetAll();
                flashStatus('Factory defaults restored');
              }}
              style={{
                ...smallBtnStyle,
                color: ACCENT_RED,
                borderColor: 'rgba(224, 82, 82, 0.35)',
              }}
            >
              FACTORY RESET
            </button>
          </div>
        </div>
      </footer>
    </aside>
  );
}

interface FieldControlProps {
  category: TuningCategory;
  field: TuningFieldDescriptor;
  config: TuningConfig;
  manager: TuningManager;
}

function TuningFieldControl({ category, field, config, manager }: FieldControlProps) {
  const catValues = config[category] as unknown as Record<string, number | boolean>;
  const defaultValues = FACTORY_DEFAULTS[category] as unknown as Record<string, number | boolean>;
  const currentValue = catValues[field.key];
  const defaultValue = defaultValues[field.key];
  const isModified = currentValue !== defaultValue;

  const isDisabled =
    category === 'locomotion' &&
    field.key === 'maxAirJumps' &&
    config.locomotion.infiniteAirJumps;

  if (field.kind === 'toggle') {
    const checked = Boolean(currentValue);
    return (
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '8px 10px',
          borderRadius: '4px',
          background: 'rgba(255, 255, 255, 0.03)',
          border: `1px solid ${isModified ? 'rgba(229, 184, 66, 0.45)' : theme.colors.border}`,
        }}
      >
        <div>
          <div style={{ fontSize: '12px', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '6px' }}>
            {isModified && <span style={modDotStyle} />}
            <span>{field.label}</span>
          </div>
          {field.hint && (
            <div style={{ fontSize: '10px', color: theme.colors.textMuted, marginTop: '2px' }}>
              {field.hint}
            </div>
          )}
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
          <button
            type="button"
            onClick={() =>
              manager.setField(
                category,
                field.key as keyof TuningConfig[typeof category],
                (!checked) as never
              )
            }
            style={{
              padding: '4px 10px',
              borderRadius: '3px',
              border: `1px solid ${checked ? ACCENT_GREEN : theme.colors.border}`,
              background: checked ? 'rgba(72, 184, 120, 0.2)' : theme.colors.surface,
              color: checked ? ACCENT_GREEN : theme.colors.textMuted,
              fontFamily: theme.typography.monoFamily,
              fontSize: '11px',
              fontWeight: 700,
              cursor: 'pointer',
            }}
          >
            {checked ? 'ON' : 'OFF'}
          </button>

          {isModified && (
            <button
              type="button"
              title="Reset to default"
              onClick={() =>
                manager.resetField(category, field.key as keyof TuningConfig[typeof category])
              }
              style={resetIconBtnStyle}
            >
              ↺
            </button>
          )}
        </div>
      </div>
    );
  }

  const numValue = Number(currentValue);

  return (
    <div style={{ opacity: isDisabled ? 0.42 : 1 }}>
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: '4px',
        }}
      >
        <label
          style={{
            fontSize: '12px',
            color: theme.colors.textPrimary,
            display: 'flex',
            alignItems: 'center',
            gap: '6px',
          }}
        >
          {isModified && <span style={modDotStyle} />}
          <span>{field.label}</span>
        </label>

        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
          <span
            style={{
              fontFamily: theme.typography.monoFamily,
              fontSize: '11px',
              color: isModified ? ACCENT_AMBER : theme.colors.textMuted,
            }}
          >
            {isDisabled ? '∞' : `${numValue}${field.unit ? ` ${field.unit}` : ''}`}
          </span>

          {isModified && (
            <button
              type="button"
              title={`Reset to ${defaultValue}`}
              onClick={() =>
                manager.resetField(category, field.key as keyof TuningConfig[typeof category])
              }
              style={resetIconBtnStyle}
            >
              ↺
            </button>
          )}
        </div>
      </div>

      <input
        type="range"
        disabled={isDisabled}
        min={field.min}
        max={field.max}
        step={field.step}
        value={numValue}
        onDoubleClick={() =>
          manager.resetField(category, field.key as keyof TuningConfig[typeof category])
        }
        onChange={(e) =>
          manager.setField(
            category,
            field.key as keyof TuningConfig[typeof category],
            Number(e.target.value) as never
          )
        }
        style={{
          width: '100%',
          accentColor: ACCENT_AMBER,
          cursor: isDisabled ? 'not-allowed' : 'pointer',
        }}
      />
    </div>
  );
}

const smallBtnStyle = {
  padding: '5px 8px',
  borderRadius: '3px',
  border: `1px solid ${theme.colors.border}`,
  background: theme.colors.surface,
  color: theme.colors.textPrimary,
  fontFamily: theme.typography.monoFamily,
  fontSize: '10px',
  letterSpacing: '0.06em',
  cursor: 'pointer',
} as const;

const resetIconBtnStyle = {
  width: '20px',
  height: '20px',
  borderRadius: '3px',
  border: `1px solid ${theme.colors.border}`,
  background: theme.colors.surface,
  color: theme.colors.textMuted,
  fontSize: '11px',
  cursor: 'pointer',
  display: 'inline-flex',
  alignItems: 'center',
  justifyContent: 'center',
} as const;

const modDotStyle = {
  width: '6px',
  height: '6px',
  borderRadius: '50%',
  background: ACCENT_AMBER,
  display: 'inline-block',
} as const;