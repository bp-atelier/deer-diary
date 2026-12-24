/**
 * Extension point reserved for Deer Diary Plus.
 *
 * Future modules (streaks, mood trends, stickers, plugin hooks) should subscribe
 * to `diaryEvents` from `@/core` rather than coupling into `src/core/indexedDbAdapter.ts`.
 */
import { diaryEvents, type EntryEvent } from '@/core';

export type ExtensionHandler = (event: EntryEvent) => void;

export function registerExtension(handler: ExtensionHandler): () => void {
  return diaryEvents.subscribe(handler);
}
