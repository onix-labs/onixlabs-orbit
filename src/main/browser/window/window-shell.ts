import type { WindowPlacement } from '../session/window-placement';
import type { FieldEdit } from './field-edit';

/**
 * The Orbit window a browser lives in, as far as the browser needs it. An abstraction over
 * Electron's `BrowserWindow`.
 */
export abstract class WindowShell {
  /** The id of the window's own page, which its messages come from. */
  public abstract readonly contentsId: number;

  /** Keeps the window above other apps' windows (the window lock's "keep on top"). */
  public abstract setKeepOnTop(keepOnTop: boolean): void;

  /** Stops the window moving or resizing (the window lock's "pin in place"). */
  public abstract setPinnedInPlace(isPinned: boolean): void;

  public abstract placement(): WindowPlacement | undefined;

  public abstract close(): void;

  /** Edits the text field the window's own page has focused, as its right-click menu asks. */
  public abstract edit(edit: FieldEdit): void;

  /** Brings the window in front of the user's others, as a link from another app does. */
  public abstract bringToFront(): void;
}
