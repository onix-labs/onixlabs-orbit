import type { NotesChanged } from './notes-changed';

/**
 * Receives word that notes changed outside this window.
 */
export type NotesChangedListener = (change: NotesChanged) => void;
