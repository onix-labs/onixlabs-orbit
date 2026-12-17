/**
 * A series kept as it was, before a change to it, so that the change can be undone exactly.
 */
export interface KeptSeriesResult {
  /**
   * Names what was kept. Absent for an event Orbit can't put back whole: one that stands alone, or
   * one of a series Outlook or Google expands.
   */
  readonly keptId?: string | undefined;
}
