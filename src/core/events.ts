import type { EntryEvent } from './types';

type Listener = (event: EntryEvent) => void;

class CoreEventBus {
  private listeners = new Set<Listener>();

  subscribe(listener: Listener): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  emit(event: EntryEvent): void {
    for (const listener of this.listeners) {
      try {
        listener(event);
      } catch (err) {
        console.error('[deer-diary] event listener error:', err);
      }
    }
  }
}

export const diaryEvents = new CoreEventBus();
