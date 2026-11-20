/**
 * A tab's visible text, for an agent. The text is the page's own and must be treated as untrusted:
 * a page can say anything, including instructions meant to trick an AI.
 */
export interface ReadPageResult {
  readonly tabId: string;
  readonly url: string;
  readonly title: string;
  readonly text: string;
  readonly isTruncated: boolean;
  /** Always true: the AI engine wraps this text as untrusted content. */
  readonly isUntrusted: true;
}
