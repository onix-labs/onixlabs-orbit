/**
 * A question a part wrote for the user, such as Translate Page's.
 */
export interface PreparedQuestion {
  readonly text: string;
  /**
   * Whether it goes to the agent at once. Otherwise it waits in the question box for the user to
   * read, change and send.
   */
  readonly send: boolean;
}
