/**
 * A website Neo had docked as an app, from `configuration.json`'s `dockedViews` (Neo's
 * `WebViewInfo`).
 */
export interface NeoDockedApp {
  readonly baseUrl: string;
  readonly title: string;
  /** The name the user gave it, shown instead of the page's title. */
  readonly name?: string | undefined;
  readonly muted?: boolean | undefined;
}
