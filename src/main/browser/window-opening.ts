/**
 * What happens when a page asks for a new window.
 */
export enum WindowOpening {
  /** A link with a target: a new tab, shown at once. */
  Tab = 'tab',
  /** A link opened behind the current tab (Command-click, middle click). */
  BackgroundTab = 'background-tab',
  /**
   * A pop-up the page will talk to (`window.open` with a size, or a blank window it fills in
   * later), as sign-in flows open. It becomes a real window that keeps `window.opener`.
   */
  SignInWindow = 'sign-in-window',
  /** Anything that is not a web address. */
  Refuse = 'refuse',
}
