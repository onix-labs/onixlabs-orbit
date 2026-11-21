import { expect, type Locator, type Page } from '@playwright/test';

/**
 * Presses a button in a pop-up dialog, which closes the dialog's window, without waiting on it.
 * @param popup The pop-up window's page.
 * @param button The button's id, without the `dialog-` prefix.
 */
export async function pressDialogButton(popup: Page, button: string): Promise<void> {
  const choice: Locator = popup.getByTestId(`dialog-${button}`);
  await expect(choice).toBeVisible();
  await choice.dispatchEvent('click');
}
