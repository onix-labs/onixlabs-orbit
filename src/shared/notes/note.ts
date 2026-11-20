import type { NoteSummary } from './note-summary';

/**
 * A whole note.
 */
export interface Note extends NoteSummary {
  /** The title exactly as typed; empty when the title comes from the body. */
  readonly customTitle: string;
  /** The Markdown source. */
  readonly body: string;
}
