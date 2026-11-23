/**
 * Leaves a mailing list the one-click way (RFC 8058): a POST to the list's own address.
 */
export abstract class OneClickUnsubscriber {
  /**
   * @param url The list's HTTPS address, from its own `List-Unsubscribe` header.
   * @throws Error when the list doesn't answer that it worked.
   */
  public abstract post(url: string): Promise<void>;
}
