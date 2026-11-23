/**
 * One line of the Scheduled or Snoozed list.
 */
export interface LaterLine {
  readonly id: string;
  readonly title: string;
  readonly detail: string;
  readonly when: string;
}
