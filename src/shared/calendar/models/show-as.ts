/**
 * How an event shows the user's time to anyone looking for a free slot.
 */
export enum ShowAs {
  Busy = 'busy',
  Free = 'free',
  Tentative = 'tentative',
  /** Out of office. */
  Away = 'away',
}
