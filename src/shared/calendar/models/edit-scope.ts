/**
 * Which part of a repeating event a change applies to.
 */
export enum EditScope {
  /** Only the one occurrence the user picked. */
  Occurrence = 'occurrence',
  /** Every occurrence. */
  Series = 'series',
}
