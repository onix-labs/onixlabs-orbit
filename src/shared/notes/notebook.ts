import type { NotebookId } from './notebook-id';

/**
 * A notebook: a named group of notes, optionally inside another notebook as a section.
 */
export interface Notebook {
  readonly id: NotebookId;
  readonly parentId: NotebookId | undefined;
  readonly name: string;
  /** Active and archived notes directly in this notebook (not its sections, not the trash). */
  readonly noteCount: number;
  readonly createdAt: string;
  readonly updatedAt: string;
}
