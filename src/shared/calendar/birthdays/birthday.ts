/**
 * Someone's birthday, as a contacts file gives it.
 */
export interface Birthday {
  readonly name: string;
  readonly month: number;
  readonly day: number;
  /** The year they were born, when the contact has one. */
  readonly year?: number | undefined;
}
