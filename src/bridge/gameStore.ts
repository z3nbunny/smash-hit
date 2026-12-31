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
  /** Controller slot (0–3) currently steering the Tuning Deck, or null if mouse-only/closed. */
  deckOwnerSlot: number | null;
  simulationFrozen: boolean;
  setScreen: (screen: AppScreen) => void;
  updateMatchConfig: (partial: Partial<MatchConfig>) => void;
  toggleTuningDeckForSlot: (slot: number | null) => void;
  closeTuningDeck: () => void;
  setSimulationFrozen: (frozen: boolean) => void;
  toggleSimulationFrozen: () => void;
}

export const useGameStore = create<GameStoreState>((set) => ({
  screen: 'in-match',
  matchConfig: {
    stocks: MATCH_RULES.DEFAULT_STOCKS,
    items: { food: 4, sword: 1, audioDevice: 1 },
    placementMode: 'mixed',
  },
  tuningDeckOpen: false,
  deckOwnerSlot: null,
  simulationFrozen: false,
  setScreen: (screen) => set({ screen }),
  updateMatchConfig: (partial) =>
    set((state) => ({
      matchConfig: { ...state.matchConfig, ...partial },
    })),
  toggleTuningDeckForSlot: (slot) =>
    set((state) => {
      // Closing if already open (and triggered by the same slot, or mouse click)
      if (state.tuningDeckOpen && (slot === null || state.deckOwnerSlot === slot || state.deckOwnerSlot === null)) {
        return { tuningDeckOpen: false, deckOwnerSlot: null };
      }
      // Open (or transfer controller focus if another player explicitly presses Select)
      return { tuningDeckOpen: true, deckOwnerSlot: slot };
    }),
  closeTuningDeck: () => set({ tuningDeckOpen: false, deckOwnerSlot: null }),
  setSimulationFrozen: (frozen) => set({ simulationFrozen: frozen }),
  toggleSimulationFrozen: () =>
    set((state) => ({ simulationFrozen: !state.simulationFrozen })),
}));