/**
 * A notification Orbit shows on a docked app's behalf.
 */
export interface DesktopNotification {
  readonly title: string;
  readonly body: string;
  readonly isSilent: boolean;
  /** The app's icon, as a `data:` address, when it has one. */
  readonly iconUrl: string | undefined;
  readonly onClick: () => void;
}
