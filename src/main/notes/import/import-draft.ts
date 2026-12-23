/**
 * A file read for import, before it is written as a note.
 */
export interface ImportDraft {
  /** The file's path inside the imported folder, with `/` between folders. */
  readonly path: string;
  readonly customTitle: string;
  readonly body: string;
  readonly tags: ReadonlyArray<string>;
  /** Other names its links may use, from the front matter Obsidian writes. */
  readonly aliases: ReadonlyArray<string>;
  readonly createdAt: string;
  readonly updatedAt: string;
}
