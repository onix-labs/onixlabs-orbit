import type { FolderChoice } from './folder-choice';

/**
 * What the move picker offers, and its heading.
 */
export interface MovePickerData {
  readonly heading: string;
  readonly choices: ReadonlyArray<FolderChoice>;
}
