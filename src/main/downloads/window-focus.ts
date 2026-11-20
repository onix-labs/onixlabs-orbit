/**
 * Which of Orbit's windows the user is in, if any.
 */
export abstract class WindowFocus {
  /** The id of the focused window's own page, or `undefined` when no Orbit window has focus. */
  public abstract focusedWindowId(): number | undefined;
}
