/**
 * What a page's preload answered: its visible text, and whether it was cut short.
 */
export interface PageTextResult {
  readonly text: string;
  readonly isTruncated: boolean;
}
