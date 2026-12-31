import type { DeckNavCommand } from '../engine/core/DeckNavigator';

type DeckNavListener = (command: DeckNavCommand) => void;

const listeners = new Set<DeckNavListener>();

export const deckNavBus = {
  emit(command: DeckNavCommand): void {
    for (const listener of listeners) {
      listener(command);
    }
  },
  subscribe(listener: DeckNavListener): () => void {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  },
};