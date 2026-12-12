import type { EnexResource } from './enex-resource';

/**
 * One note from an Evernote export (`.enex`), as read: its text is still ENML, Evernote's XHTML.
 */
export interface EnexNote {
  readonly title: string;
  readonly enml: string;
  readonly tags: ReadonlyArray<string>;
  readonly createdAt: string | undefined;
  readonly updatedAt: string | undefined;
  readonly sourceUrl: string | undefined;
  readonly resources: ReadonlyArray<EnexResource>;
}
