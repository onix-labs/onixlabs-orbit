/**
 * What Settings needs to offer spell-check languages.
 */
export interface SpellCheckOptions {
  /** The languages Orbit can check, as Electron names them (`en-GB`, `fr`). */
  readonly available: ReadonlyArray<string>;
  /** The languages checked when the user chose none: the system's, of those available. */
  readonly system: ReadonlyArray<string>;
  /**
   * Whether the system's own checker is used, which picks its languages itself (macOS: System
   * Settings › Keyboard › Text Input), so Orbit can't choose them.
   */
  readonly usesSystemChecker: boolean;
}
