/**
 * The only messages that pass between the main process and web pages, through Orbit's page
 * preloads. Web pages are never trusted: these carry no Orbit API, and what they bring is checked
 * and treated as untrusted text.
 */
export enum PageChannel {
  /** Main process to page: send the page's visible text, quoting the token. */
  ReadText = 'page:read-text',
  /** Page to main process: the visible text, with the token it was asked with. */
  Text = 'page:text',
  /**
   * Page to main process: the user pressed a key or the pointer in the page (a real input event,
   * which the page's own scripts can't make), so a link to another app may follow from it.
   */
  Activated = 'page:activated',
  /** Page to main process: the user typed into the page, so its tab mustn't sleep. */
  Typed = 'page:typed',
  /** Page to main process, waiting for the answer: the page called `prompt()`. */
  Prompt = 'page:prompt',
  /** Page to main process: a passkey request was declined because Orbit can't use passkeys yet. */
  PasskeyDeclined = 'page:passkey-declined',
  /** Docked app's page to main process: the site showed a notification. */
  DockPageNotification = 'dock-page:notification',
  /** Docked app's page to main process: the site set or cleared its app badge. */
  DockPageBadge = 'dock-page:badge',
  /** Main process to docked app's page: the user clicked one of its notifications. */
  DockPageNotificationClicked = 'dock-page:notification-clicked',
}
