/**
 * What `browser.read-page` reads.
 */
export interface ReadPageInput {
  readonly tabId: string;
  /** The most text to read; 20,000 characters when not given. */
  readonly maxLength?: number | undefined;
}
