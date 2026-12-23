import { expect, type Page } from '@playwright/test';

/**
 * Closes Settings with its × at the top right, as a user would, and waits for the side strip, which
 * Settings hides while it fills the window, to show again.
 * @param window Orbit's window.
 */
export async function closeSettings(window: Page): Promise<void> {
  await window.getByTestId('settings-close').click();
  await expect(window.getByTestId('side-strip')).toBeVisible();
}
