/**
 * One choice in a {@link SegmentedControl}.
 */
export interface SegmentedOption {
  readonly value: string;
  readonly label: string;
  readonly icon?: string | undefined;
  /** Shown as a tooltip, such as the label with its keyboard shortcut; most needed when only the icon shows. */
  readonly hint?: string | undefined;
}
