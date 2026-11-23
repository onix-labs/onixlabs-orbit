/**
 * Which part of a repeating event a change applies to.
 */
export enum EditScope {
  /** Only the one occurrence the user picked. */
  Occurrence = 'occurrence',
  /**
   * The occurrence the user picked and every later one: the series ends before it, and a new
   * series starts from it with the change.
   */
  Following = 'following',
  /** Every occurrence. */
  Series = 'series',
}
