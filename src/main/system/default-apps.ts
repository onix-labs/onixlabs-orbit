/**
 * Whether Orbit is the computer's app for a kind of link, and making it so. The browser asks about
 * `http:` and `https:`; mail can ask about `mailto:`.
 */
export abstract class DefaultApps {
  /** Whether Orbit opens links of a scheme, such as `https`, for the whole computer. */
  public abstract isDefaultFor(scheme: string): boolean;

  /**
   * Asks the system to make Orbit the app for links of a scheme. The system may ask the user first
   * (macOS does), so the answer may change only later.
   * @returns Returns `false` when the system refused at once.
   */
  public abstract makeDefaultFor(scheme: string): boolean;
}
