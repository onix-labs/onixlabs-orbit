import { systemPreferences } from 'electron';

const preference: string = 'AppleEnableSwipeNavigateWithScrolls';

/**
 * macOS's own "Swipe between pages" choice (System Settings › Trackpad › More Gestures), read each
 * time so a change takes effect at once. It is on until the user turns it off, and macOS stores
 * nothing until then, so that default is registered first. Elsewhere there is no such choice.
 */
export class SwipePreference {
  public constructor(private readonly platform: NodeJS.Platform = process.platform) {
    if (this.platform === 'darwin') {
      systemPreferences.registerDefaults({ [preference]: true });
    }
  }

  public isOn(): boolean {
    return this.platform !== 'darwin' || systemPreferences.getUserDefault(preference, 'boolean');
  }
}
