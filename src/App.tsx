import { useEffect, useRef } from 'react';
import { GameEngine } from './engine/core/GameEngine';
import { deckNavBus } from './bridge/deckNavBus';
import { useGameStore } from './bridge/gameStore';
import { ThemeManager } from './ui/styles/theme';
import { TuningDeck } from './ui/components/tuning/TuningDeck';

export function App() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const simulationFrozen = useGameStore((s) => s.simulationFrozen);
  const deckOwnerSlot = useGameStore((s) => s.deckOwnerSlot);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const themeManager = ThemeManager.getInstance();
    const engine = GameEngine.getInstance();

    engine.setBackdropColor(themeManager.getTheme().colors.canvasBackdrop);
    const unsubscribeTheme = themeManager.subscribe((bp) => {
      engine.setBackdropColor(bp.colors.canvasBackdrop);
    });

    engine.setOnTuningToggle((slot) => {
      useGameStore.getState().toggleTuningDeckForSlot(slot);
    });
    engine.setOnPauseToggle(() => {
      useGameStore.getState().toggleSimulationFrozen();
    });
    engine.setOnDeckNavCommand((cmd) => {
      deckNavBus.emit(cmd);
    });

    const initial = useGameStore.getState();
    engine.setSimulationFrozen(initial.simulationFrozen);
    engine.setDeckOwnerSlot(initial.deckOwnerSlot);

    void engine.init(canvas);

    return () => {
      unsubscribeTheme();
      engine.setOnTuningToggle(null);
      engine.setOnPauseToggle(null);
      engine.setOnDeckNavCommand(null);
      engine.dispose();
    };
  }, []);

  useEffect(() => {
    GameEngine.getInstance().setSimulationFrozen(simulationFrozen);
  }, [simulationFrozen]);

  useEffect(() => {
    GameEngine.getInstance().setDeckOwnerSlot(deckOwnerSlot);
  }, [deckOwnerSlot]);

  return (
    <>
      <canvas
        ref={canvasRef}
        style={{ display: 'block', width: '100vw', height: '100vh' }}
      />
      <TuningDeck />
    </>
  );
}

export default App;