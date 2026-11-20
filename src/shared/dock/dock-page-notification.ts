/**
 * A notification a docked app's page asked to show.
 */
export interface DockPageNotification {
  /** The page's own id for it, so a click can be passed back to the right one. */
  readonly id: string;
  readonly title: string;
  readonly body: string;
  readonly isSilent: boolean;
}
