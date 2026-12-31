import { useEffect, useRef } from 'react';
import { GameEngine } from './engine/core/GameEngine';
import { useGameStore } from './bridge/gameStore';
import { TuningDeck } from './ui/components/TuningDeck';

export function App() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const simulationFrozen = useGameStore((s) => s.simulationFrozen);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const engine = GameEngine.getInstance();
    engine.setOnTuningToggle(() => {
      useGameStore.getState().toggleTuningDeck();
    });
    engine.setSimulationFrozen(useGameStore.getState().simulationFrozen);
    void engine.init(canvas);

    return () => {
      engine.setOnTuningToggle(null);
      engine.dispose();
    };
  }, []);

  useEffect(() => {
    GameEngine.getInstance().setSimulationFrozen(simulationFrozen);
  }, [simulationFrozen]);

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