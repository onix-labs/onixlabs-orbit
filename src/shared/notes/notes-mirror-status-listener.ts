import type { NotesMirrorStatus } from './notes-mirror-status';

/**
 * Receives the plain-file copy's status each time it changes.
 */
export type NotesMirrorStatusListener = (status: NotesMirrorStatus) => void;
