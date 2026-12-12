/**
 * Shortcuts registered with the operating system, which work whatever app is in front. Behind an
 * abstraction so the quick-add shortcut's rules are tested without Electron.
 */
export abstract class GlobalShortcuts {
  /**
   * @param accelerator The shortcut, as Electron spells it.
   * @param run What it does.
   * @returns Returns `false` when the system refused it, as when another app has it.
   */
  public abstract register(accelerator: string, run: () => void): boolean;

  public abstract unregister(accelerator: string): void;
}
