import type { GraphDeltaState } from './graph-delta-state';

/**
 * Writes a Microsoft calendar's delta state for its `syncToken` column.
 * @param state The state.
 * @returns Returns the text.
 */
export function writeGraphDeltaState(state: GraphDeltaState): string {
  return `gd1:${String(state.fullSyncAt)}:${state.link}`;
}
