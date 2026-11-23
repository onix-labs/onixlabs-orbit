/**
 * What to do about a page that has stopped responding.
 */
export enum UnresponsiveChoice {
  /** Give it more time. */
  Wait = 'wait',
  /** Stop the page; the tab then offers to reload it. */
  Stop = 'stop',
}
