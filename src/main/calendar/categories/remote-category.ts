/**
 * A category in an account's category list (Outlook's master categories).
 */
export interface RemoteCategory {
  readonly name: string;
  /** Outlook's colour: `preset0` to `preset24`, or `none`. */
  readonly preset: string;
}
