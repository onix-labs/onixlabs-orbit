/**
 * The small quick-add window, shown over whatever app is in front.
 */
export abstract class QuickAddWindow {
  /** Shows it, or brings it forward when it is already showing. */
  public abstract show(): void;

  /** Closes it, leaving the keyboard with the app the user was in. */
  public abstract close(): void;
}
