/**
 * A saved shape for new notes, such as meeting notes or a daily log. `{{date}}`, `{{today}}` and
 * `{{time}}` in its title and text are filled in when a note is made from it.
 */
export interface NoteTemplate {
  readonly id: number;
  readonly name: string;
  readonly title: string;
  readonly body: string;
  readonly tags: ReadonlyArray<string>;
  /** Whether the daily note is made from this one; at most one template is. */
  readonly isDaily: boolean;
  readonly updatedAt: string;
}
