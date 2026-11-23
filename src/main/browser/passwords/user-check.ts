import { systemPreferences } from 'electron';

/**
 * Proves the user at the computer is its owner before a saved password is shown.
 */
export abstract class UserCheck {
  /** Whether this computer can check (Touch ID set up on a Mac). */
  public abstract isAvailable(): boolean;

  /**
   * Asks the user to prove who they are.
   * @param reason What for, shown by the system ("Orbit wants to show a saved password").
   * @returns Returns `true` once they did.
   */
  public abstract confirm(reason: string): Promise<boolean>;
}

/**
 * {@link UserCheck} by Touch ID, through Electron. Electron has no way to ask for the Mac's own
 * password instead, so on a Mac without Touch ID (and on Windows and Linux) passwords can be
 * filled in, changed and deleted, but not shown.
 */
export class TouchIdUserCheck extends UserCheck {
  public isAvailable(): boolean {
    return process.platform === 'darwin' && systemPreferences.canPromptTouchID();
  }

  public async confirm(reason: string): Promise<boolean> {
    if (!this.isAvailable()) {
      return false;
    }
    try {
      await systemPreferences.promptTouchID(reason);
      return true;
    } catch {
      return false;
    }
  }
}

/** The end-to-end tests' stand-in: says yes, in an unpackaged Orbit only (see the browser module). */
export class TestUserCheck extends UserCheck {
  public isAvailable(): boolean {
    return true;
  }

  public async confirm(): Promise<boolean> {
    return Promise.resolve(true);
  }
}
