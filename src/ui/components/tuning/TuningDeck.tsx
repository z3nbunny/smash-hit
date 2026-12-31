import { useEffect, useMemo, useRef, useState } from 'react';
import {
  TUNING_CATEGORIES,
  TuningManager,
  type TuningCategory,
  type TuningConfig,
} from '../../../engine/config/TuningManager';
import { deckNavBus } from '../../../bridge/deckNavBus';
import { useGameStore } from '../../../bridge/gameStore';
import { uiVars } from '../../styles/theme';
import { BlueprintShareTray } from './BlueprintShareTray';
import { ChannelTabs } from './ChannelTabs';
import { DeckHeader } from './DeckHeader';
import { PresetCartridgeBar } from './PresetCartridgeBar';
import { TuningFieldRow } from './TuningFieldRow';

/**
 * In-battle Live Tuning Deck.
 *
 * Supports both mouse interaction and full gamepad navigation via {@link deckNavBus}.
 * Opening the deck keeps the arena running live unless the user explicitly pauses
 * with Start/Esc or the header breaker switch.
 */
export function TuningDeck() {
  const manager = useMemo(() => TuningManager.getInstance(), []);

  const isOpen = useGameStore((s) => s.tuningDeckOpen);
  const ownerSlot = useGameStore((s) => s.deckOwnerSlot);
  const isFrozen = useGameStore((s) => s.simulationFrozen);
  const toggleForSlot = useGameStore((s) => s.toggleTuningDeckForSlot);
  const closeDeck = useGameStore((s) => s.closeTuningDeck);
  const toggleFreeze = useGameStore((s) => s.toggleSimulationFrozen);

  const [config, setConfig] = useState<TuningConfig>(() => manager.getConfig());
  const [presets, setPresets] = useState(() => manager.getPresets());
  const [activePresetId, setActivePresetId] = useState(() => manager.getActivePresetId());
  const [activeTab, setActiveTab] = useState<TuningCategory>('world');
  const [focusedIndex, setFocusedIndex] = useState(0);

  const [showShareTray, setShowShareTray] = useState(false);
  const [jsonBuffer, setJsonBuffer] = useState('');
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  // Refs keep the 60Hz controller nav subscriber synchronized with latest React state
  const activeTabRef = useRef(activeTab);
  const focusedIndexRef = useRef(focusedIndex);
  activeTabRef.current = activeTab;
  focusedIndexRef.current = focusedIndex;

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
    }, 2200);
  };

  // Subscribe to controller navigation commands emitted by GameEngine -> DeckNavigator
  useEffect(() => {
    if (!isOpen) return;

    return deckNavBus.subscribe((cmd) => {
      const tabIdx = TUNING_CATEGORIES.findIndex((c) => c.id === activeTabRef.current);
      const currentCat = TUNING_CATEGORIES[tabIdx] ?? TUNING_CATEGORIES[0];
      const fields = currentCat.fields;
      const clampedIdx = Math.min(focusedIndexRef.current, fields.length - 1);
      const field = fields[clampedIdx];

      if (cmd === 'prevTab' || cmd === 'nextTab') {
        const delta = cmd === 'nextTab' ? 1 : -1;
        const nextIdx = (tabIdx + delta + TUNING_CATEGORIES.length) % TUNING_CATEGORIES.length;
        setActiveTab(TUNING_CATEGORIES[nextIdx].id);
        setFocusedIndex(0);
        return;
      }

      if (cmd === 'up' || cmd === 'down') {
        const delta = cmd === 'down' ? 1 : -1;
        setFocusedIndex((clampedIdx + delta + fields.length) % fields.length);
        return;
      }

      if (!field) return;
      const liveConfig = manager.getConfig();
      const catValues = liveConfig[currentCat.id] as unknown as Record<string, number | boolean>;

      if (cmd === 'resetField') {
        manager.resetField(
          currentCat.id,
          field.key as keyof TuningConfig[typeof currentCat.id]
        );
        return;
      }

      if (cmd === 'activate') {
        if (field.kind === 'toggle') {
          const nextVal = !Boolean(catValues[field.key]);
          manager.setField(
            currentCat.id,
            field.key as keyof TuningConfig[typeof currentCat.id],
            nextVal as never
          );
        }
        return;
      }

      if (cmd === 'left' || cmd === 'right') {
        const dir = cmd === 'right' ? 1 : -1;
        if (field.kind === 'toggle') {
          manager.setField(
            currentCat.id,
            field.key as keyof TuningConfig[typeof currentCat.id],
            (dir === 1) as never
          );
        } else {
          const curr = Number(catValues[field.key]);
          const next = curr + dir * field.step;
          manager.setField(
            currentCat.id,
            field.key as keyof TuningConfig[typeof currentCat.id],
            next as never
          );
        }
      }
    });
  }, [isOpen, manager]);

  const currentTabDescriptor =
    TUNING_CATEGORIES.find((c) => c.id === activeTab) ?? TUNING_CATEGORIES[0];

  const selectedPreset = presets.find((p) => p.id === activePresetId) ?? null;

  const handleCopyJson = async () => {
    const exported = manager.exportBlueprintJson(selectedPreset?.name ?? 'Custom Loft Rules');
    setJsonBuffer(exported);
    try {
      await navigator.clipboard.writeText(exported);
      flashStatus('Copied JSON blueprint');
    } catch {
      flashStatus('Blueprint generated below');
    }
  };

  const handleImportJson = () => {
    const result = manager.importBlueprintJson(jsonBuffer);
    flashStatus(result.ok ? `Loaded "${result.name}"` : `Error: ${result.error}`);
  };

  if (!isOpen) {
    return (
      <div
        style={{
          position: 'fixed',
          top: '14px',
          right: '14px',
          zIndex: 40,
          display: 'flex',
          alignItems: 'center',
          gap: '8px',
        }}
      >
        {isFrozen && (
          <button
            type="button"
            onClick={toggleFreeze}
            style={{
              padding: '7px 11px',
              background: uiVars.surfaceTranslucent,
              border: `1px solid ${uiVars.accentWarning}`,
              borderRadius: uiVars.radiusSm,
              color: uiVars.accentWarning,
              fontFamily: uiVars.fontMono,
              fontSize: '11px',
              fontWeight: 600,
              letterSpacing: '0.07em',
              cursor: 'pointer',
              boxShadow: uiVars.shadowPanel,
            }}
          >
            PAUSED [START / ESC]
          </button>
        )}

        <button
          type="button"
          onClick={() => toggleForSlot(null)}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            padding: '7px 12px',
            background: uiVars.surfaceTranslucent,
            border: `1px solid ${uiVars.borderStrong}`,
            borderRadius: uiVars.radiusSm,
            color: uiVars.ink,
            fontFamily: uiVars.fontDisplay,
            fontSize: '15px',
            fontWeight: 600,
            letterSpacing: '0.07em',
            cursor: 'pointer',
            backdropFilter: 'blur(8px)',
            boxShadow: uiVars.shadowPanel,
          }}
        >
          <span
            style={{
              width: '7px',
              height: '7px',
              borderRadius: '50%',
              background: isFrozen ? uiVars.accentWarning : uiVars.accentPositive,
            }}
          />
          <span>TUNING DECK</span>
          <span
            style={{
              fontFamily: uiVars.fontMono,
              fontSize: '10px',
              color: uiVars.inkMuted,
            }}
          >
            [SEL / TAB]
          </span>
        </button>
      </div>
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
        width: 'min(410px, calc(100vw - 24px))',
        zIndex: 50,
        display: 'flex',
        flexDirection: 'column',
        background: uiVars.surfaceTranslucent,
        border: `1px solid ${uiVars.borderStrong}`,
        borderRadius: uiVars.radiusMd,
        boxShadow: uiVars.shadowPanel,
        backdropFilter: 'blur(12px)',
        color: uiVars.ink,
        fontFamily: uiVars.fontBody,
        overflow: 'hidden',
        userSelect: 'none',
      }}
    >
      <DeckHeader
        ownerSlot={ownerSlot}
        isFrozen={isFrozen}
        onToggleFreeze={toggleFreeze}
        onClose={closeDeck}
      />

      <PresetCartridgeBar
        presets={presets}
        activePresetId={activePresetId}
        onSelectPreset={(id) => {
          manager.applyPreset(id);
          flashStatus('Cartridge loaded');
        }}
        onSavePreset={(name) => {
          const saved = manager.saveUserPreset(name);
          if (saved) flashStatus(`Saved "${saved.name}"`);
        }}
        onDeletePreset={(id) => {
          if (manager.deleteUserPreset(id)) flashStatus('Cartridge deleted');
        }}
      />

      <ChannelTabs
        activeTab={activeTab}
        config={config}
        onSelectTab={(tab) => {
          setActiveTab(tab);
          setFocusedIndex(0);
        }}
      />

      <div
        style={{
          flex: 1,
          overflowY: 'auto',
          padding: '10px 12px',
          display: 'flex',
          flexDirection: 'column',
          gap: '4px',
        }}
      >
        {currentTabDescriptor.fields.map((field, idx) => (
          <TuningFieldRow
            key={`${activeTab}.${field.key}`}
            category={activeTab}
            field={field}
            config={config}
            isFocused={idx === focusedIndex}
            onFocus={() => setFocusedIndex(idx)}
            onChange={(val) =>
              manager.setField(
                activeTab,
                field.key as keyof TuningConfig[typeof activeTab],
                val as never
              )
            }
            onReset={() =>
              manager.resetField(
                activeTab,
                field.key as keyof TuningConfig[typeof activeTab]
              )
            }
          />
        ))}
      </div>

      {showShareTray && (
        <BlueprintShareTray
          jsonBuffer={jsonBuffer}
          onChangeBuffer={setJsonBuffer}
          onCopy={handleCopyJson}
          onApply={handleImportJson}
        />
      )}

      <footer
        style={{
          padding: '8px 14px',
          borderTop: `1px solid ${uiVars.border}`,
          background: uiVars.surfaceElevated,
          display: 'flex',
          flexDirection: 'column',
          gap: '6px',
        }}
      >
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            fontFamily: uiVars.fontMono,
            fontSize: '9px',
            color: statusMessage ? uiVars.accentPrimary : uiVars.inkMuted,
            letterSpacing: '0.04em',
          }}
        >
          <span>
            {statusMessage ?? 'LB/RB Tabs • D-Pad Edit • A Toggle • X Reset • SEL Exit'}
          </span>
        </div>

        <div style={{ display: 'flex', justifyContent: 'space-between', gap: '6px' }}>
          <button
            type="button"
            onClick={() => {
              const next = !showShareTray;
              setShowShareTray(next);
              if (next && !jsonBuffer) {
                setJsonBuffer(
                  manager.exportBlueprintJson(selectedPreset?.name ?? 'Custom Loft Rules')
                );
              }
            }}
            style={footerBtnStyle}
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
              style={footerBtnStyle}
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
                ...footerBtnStyle,
                color: uiVars.accentDanger,
                borderColor: uiVars.accentDanger,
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

const footerBtnStyle = {
  padding: '5px 8px',
  borderRadius: uiVars.radiusSm,
  border: `1px solid ${uiVars.border}`,
  background: uiVars.surface,
  color: uiVars.ink,
  fontFamily: uiVars.fontMono,
  fontSize: '10px',
  fontWeight: 600,
  letterSpacing: '0.05em',
  cursor: 'pointer',
} as const;