/**
 * Starts a new message from an email link another app handed Orbit.
 */
export abstract class MailLinkComposer {
  /**
   * @param mailto The link, already checked.
   */
  public abstract compose(mailto: string): Promise<void>;
}
