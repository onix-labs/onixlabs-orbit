/**
 * What {@link NotifyAttendeesDialog} asks.
 */
export interface NotifyAttendeesData {
  readonly heading: string;
  readonly message: string;
  /** The sending button's label: "Send", "Delete and tell them". */
  readonly sendLabel: string;
  /** The calendar lets Orbit change or delete the meeting without telling anyone. */
  readonly canSkip: boolean;
  /** Deleting: the sending button is drawn in danger red. */
  readonly isDestructive: boolean;
}
