import { create } from 'zustand';
import { MATCH_RULES } from '../engine/config/constants';

export type PlacementMode = 'open' | 'hidden' | 'mixed';
export type AppScreen = 'character-select' | 'stage-select' | 'in-match' | 'results';

export interface MatchConfig {
  stocks: number;
  items: {
    food: number;
    sword: number;
    audioDevice: number;
  };
  placementMode: PlacementMode;
}

interface GameStoreState {
  screen: AppScreen;
  matchConfig: MatchConfig;
  tuningDeckOpen: boolean;
  simulationFrozen: boolean;
  setScreen: (screen: AppScreen) => void;
  updateMatchConfig: (partial: Partial<MatchConfig>) => void;
  toggleTuningDeck: () => void;
  setTuningDeckOpen: (open: boolean) => void;
  setSimulationFrozen: (frozen: boolean) => void;
}

export const useGameStore = create<GameStoreState>((set) => ({
  screen: 'in-match',
  matchConfig: {
    stocks: MATCH_RULES.DEFAULT_STOCKS,
    items: { food: 4, sword: 1, audioDevice: 1 },
    placementMode: 'mixed',
  },
  tuningDeckOpen: false,
  simulationFrozen: false,
  setScreen: (screen) => set({ screen }),
  updateMatchConfig: (partial) =>
    set((state) => ({
      matchConfig: { ...state.matchConfig, ...partial },
    })),
  toggleTuningDeck: () =>
    set((state) => ({ tuningDeckOpen: !state.tuningDeckOpen })),
  setTuningDeckOpen: (open) => set({ tuningDeckOpen: open }),
  setSimulationFrozen: (frozen) => set({ simulationFrozen: frozen }),
}));