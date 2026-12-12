/**
 * What the note's editor asks of the page around it. The event handlers return `true` when they
 * dealt with the event, so the editor does nothing more with it.
 */
export interface SurfaceHandlers {
  /** The user changed the text (not called for changes passed in with `show`). */
  readonly changed: (text: string) => void;
  /** The caret moved or the text changed. */
  readonly caretMoved: () => void;
  readonly keydown: (event: KeyboardEvent) => boolean;
  readonly paste: (event: ClipboardEvent) => boolean;
  readonly drop: (event: DragEvent) => boolean;
  readonly blurred: () => void;
  /** A `[[link]]` was ⌘-clicked. */
  readonly linkOpened: (title: string) => void;
}
