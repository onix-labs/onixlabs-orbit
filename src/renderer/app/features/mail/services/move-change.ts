import type { UndoMove } from './undo-move';

/**
 * Moves the open message somewhere (archives or deletes it), answering how to undo it.
 */
export type MoveChange = () => Promise<UndoMove | undefined>;
