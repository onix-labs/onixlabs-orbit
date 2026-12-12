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
  readonly updatedAt: string;
}
