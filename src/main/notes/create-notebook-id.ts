import { randomUUID } from 'node:crypto';

import { isNotebookId } from '@shared/notes/is-notebook-id';
import type { NotebookId } from '@shared/notes/notebook-id';

/**
 * Makes a new, unique notebook id.
 * @returns Returns the id.
 */
export function createNotebookId(): NotebookId {
  const id: string = `notebook-${randomUUID()}`;
  if (!isNotebookId(id)) {
    throw new Error('A new notebook id did not have the expected shape.');
  }
  return id;
}
