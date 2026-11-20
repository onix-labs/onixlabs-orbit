/**
 * Where in the application menu a contributed item goes.
 */
export enum AppMenuSection {
  /** The macOS app menu, under About (Settings…); the File menu elsewhere. */
  App = 'app',
  File = 'file',
  /** A Go menu for moving between Orbit's parts. */
  Go = 'go',
}
