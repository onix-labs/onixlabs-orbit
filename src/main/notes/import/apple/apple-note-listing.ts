/**
 * One note as Apple Notes lists it, before its text is read.
 */
export interface AppleNoteListing {
  readonly id: string;
  readonly name: string;
  readonly account: string;
  /** The folders it is in, the top one first. */
  readonly folder: ReadonlyArray<string>;
  readonly isLocked: boolean;
  readonly createdAt: string;
  readonly updatedAt: string;
}
