import { useEffect, useRef } from 'react';
import {
  FACTORY_DEFAULTS,
  type TuningCategory,
  type TuningConfig,
  type TuningFieldDescriptor,
} from '../../../engine/config/TuningManager';
import { uiVars } from '../../styles/theme';

interface TuningFieldRowProps {
  category: TuningCategory;
  field: TuningFieldDescriptor;
  config: TuningConfig;
  isFocused: boolean;
  onFocus: () => void;
  onChange: (value: number | boolean) => void;
  onReset: () => void;
}

/**
 * Single slider or toggle row supporting mouse scrubbing and gamepad focus.
 */
export function TuningFieldRow({
  category,
  field,
  config,
  isFocused,
  onFocus,
  onChange,
  onReset,
}: TuningFieldRowProps) {
  const rowRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (isFocused && rowRef.current) {
      rowRef.current.scrollIntoView({ block: 'nearest' });
    }
  }, [isFocused]);

  const catValues = config[category] as unknown as Record<string, number | boolean>;
  const defaultValues = FACTORY_DEFAULTS[category] as unknown as Record<string, number | boolean>;
  const currentValue = catValues[field.key];
  const defaultValue = defaultValues[field.key];
  const isModified = currentValue !== defaultValue;

  const isOverriddenByInfinite =
    (category === 'locomotion' &&
      field.key === 'maxAirJumps' &&
      config.locomotion.infiniteAirJumps) ||
    (category === 'combat' &&
      (field.key === 'tuningShieldHp' || field.key === 'tuningShieldRechargeSec') &&
      config.combat.tuningShieldInfinite);

  const containerStyle = {
    padding: '8px 10px',
    borderRadius: uiVars.radiusSm,
    background: isFocused ? uiVars.surfaceElevated : 'transparent',
    border: `1px solid ${
      isFocused
        ? uiVars.accentSecondary
        : isModified
          ? uiVars.borderStrong
          : 'transparent'
    }`,
    opacity: isOverriddenByInfinite ? 0.45 : 1,
    transition: 'background-color 120ms ease, border-color 120ms ease',
  } as const;

  if (field.kind === 'toggle') {
    const checked = Boolean(currentValue);
    return (
      <div ref={rowRef} onMouseEnter={onFocus} style={containerStyle}>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '8px',
          }}
        >
          <div>
            <div
              style={{
                fontSize: '12px',
                fontWeight: 600,
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                color: uiVars.ink,
              }}
            >
              {isModified && <span style={modDotStyle} />}
              <span>{field.label}</span>
            </div>
            {field.hint && (
              <div style={{ fontSize: '10px', color: uiVars.inkMuted, marginTop: '2px' }}>
                {field.hint}
              </div>
            )}
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            <button
              type="button"
              onClick={() => onChange(!checked)}
              style={{
                padding: '4px 10px',
                borderRadius: uiVars.radiusSm,
                border: `1px solid ${checked ? uiVars.accentPositive : uiVars.borderStrong}`,
                background: checked ? uiVars.accentPositive : uiVars.surfaceElevated,
                color: checked ? uiVars.surfaceElevated : uiVars.inkMuted,
                fontFamily: uiVars.fontMono,
                fontSize: '10px',
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              {checked ? 'ON' : 'OFF'}
            </button>

            {isModified && (
              <button
                type="button"
                title="Reset to default (X)"
                onClick={onReset}
                style={resetBtnStyle}
              >
                ↺
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  const numValue = Number(currentValue);

  return (
    <div ref={rowRef} onMouseEnter={onFocus} style={containerStyle}>
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: '6px',
        }}
      >
        <label
          style={{
            fontSize: '12px',
            fontWeight: isFocused ? 600 : 500,
            color: uiVars.ink,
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
              fontFamily: uiVars.fontMono,
              fontSize: '11px',
              fontWeight: 500,
              color: isModified ? uiVars.accentPrimary : uiVars.inkMuted,
            }}
          >
            {isOverriddenByInfinite
              ? '∞'
              : `${numValue}${field.unit ? ` ${field.unit}` : ''}`}
          </span>

          {isModified && (
            <button
              type="button"
              title={`Reset to ${defaultValue} (X)`}
              onClick={onReset}
              style={resetBtnStyle}
            >
              ↺
            </button>
          )}
        </div>
      </div>

      <input
        type="range"
        className="tuning-slider"
        disabled={isOverriddenByInfinite}
        min={field.min}
        max={field.max}
        step={field.step}
        value={numValue}
        onDoubleClick={onReset}
        onChange={(e) => onChange(Number(e.target.value))}
      />
    </div>
  );
}

const resetBtnStyle = {
  width: '20px',
  height: '20px',
  borderRadius: uiVars.radiusSm,
  border: `1px solid ${uiVars.border}`,
  background: uiVars.surfaceElevated,
  color: uiVars.inkMuted,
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
  background: uiVars.accentPrimary,
  display: 'inline-block',
} as const;