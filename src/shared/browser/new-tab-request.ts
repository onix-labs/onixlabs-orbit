/**
 * A request to open a tab. Without an input, the tab opens the home page.
 */
export interface NewTabRequest {
  readonly input?: string | undefined;
}
