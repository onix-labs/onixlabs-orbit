/**
 * One choice in a {@link SegmentedControl}.
 */
export interface SegmentedOption {
  readonly value: string;
  readonly label: string;
  readonly icon?: string | undefined;
}
