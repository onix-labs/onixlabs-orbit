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
  /** Page to main process: the user sent a sign-in form, with what it held. */
  SignInSubmitted = 'page:sign-in-submitted',
  /** Page to main process: the sign-in form sent went away without a new page loading. */
  SignInSettled = 'page:sign-in-settled',
  /** Page to main process: the user moved into a sign-in field. */
  SignInFocused = 'page:sign-in-focused',
  /** Main process to page: put the saved sign-in the user chose into the field they are in. */
  FillSignIn = 'page:fill-sign-in',
  /** Main process to page: pull the article out of the page, quoting the token. */
  ReadArticle = 'page:read-article',
  /** Page to main process: the article, with the token it was asked with. */
  Article = 'page:article',
  /** Page to main process: whether the page looks like an article. */
  Readerable = 'page:readerable',
  /** Page to main process: the mouse's back or forward button was pressed in the page. */
  HistoryButton = 'page:history-button',
  /** Page to main process: the user swiped sideways with two fingers past the page's edge. */
  HistorySwipe = 'page:history-swipe',
  /** Main process to page: play, pause, mute or loop the video or sound last right-clicked. */
  MediaAction = 'page:media-action',
  /** Page to main process: what the page's Media Session says it plays, and which actions it answers. */
  MediaSession = 'page:media-session',
  /** Main process to page: play, pause, or go to the next or previous track (the media player). */
  MediaCommand = 'page:media-command',
  /** Docked app's page to main process: the site showed a notification. */
  DockPageNotification = 'dock-page:notification',
  /** Docked app's page to main process: the site set or cleared its app badge. */
  DockPageBadge = 'dock-page:badge',
  /** Main process to docked app's page: the user clicked one of its notifications. */
  DockPageNotificationClicked = 'dock-page:notification-clicked',
}
