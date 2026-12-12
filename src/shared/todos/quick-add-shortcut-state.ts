/**
 * The shortcut that opens quick add over any app, and whether it works now: another app may
 * already have it, and then the system gives it to that app.
 */
export interface QuickAddShortcutState {
  /** As Electron spells it (`Ctrl+Alt+Space`); `''` when the user turned it off. */
  readonly shortcut: string;
  readonly isActive: boolean;
}
