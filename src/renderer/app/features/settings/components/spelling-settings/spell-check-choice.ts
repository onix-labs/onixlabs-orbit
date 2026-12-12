/** One language in the spelling card's list. */
export interface SpellCheckChoice {
  /** As Electron names it (`en-GB`). */
  readonly language: string;
  /** As people say it (`British English`). */
  readonly name: string;
  readonly isChosen: boolean;
  /** Enough are chosen already. */
  readonly isDisabled: boolean;
}
