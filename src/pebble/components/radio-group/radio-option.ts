/**
 * One choice in a {@link RadioGroup}.
 */
export interface RadioOption {
  readonly value: string;
  readonly label: string;
  readonly hint?: string | undefined;
  readonly disabled?: boolean | undefined;
}
