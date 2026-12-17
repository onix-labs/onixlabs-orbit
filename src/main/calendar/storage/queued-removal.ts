/**
 * A file to remove from an Outlook event: its id as listed, and its name and size, by which the
 * series' own copy is found when the id was an occurrence's.
 */
export interface QueuedRemoval {
  readonly id: string;
  readonly name: string;
  readonly size: number;
}
