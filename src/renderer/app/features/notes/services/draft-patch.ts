/**
 * A change typed into the editor.
 */
export interface DraftPatch {
  readonly title?: string | undefined;
  readonly body?: string | undefined;
  readonly tags?: ReadonlyArray<string> | undefined;
}
