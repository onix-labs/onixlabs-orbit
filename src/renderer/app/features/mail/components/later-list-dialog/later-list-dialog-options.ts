import type { LaterLine } from './later-list-dialog-data';

/**
 * What the later list shows: its heading, its lines, what each line offers, and what to say when empty.
 */
export interface LaterListDialogData {
  readonly heading: string;
  readonly lines: ReadonlyArray<LaterLine>;
  readonly actions: ReadonlyArray<{ readonly action: string; readonly label: string }>;
  readonly empty: string;
}
