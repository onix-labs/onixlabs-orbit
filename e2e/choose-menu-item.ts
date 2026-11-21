import { expect, type Locator, type Page } from '@playwright/test';

/**
 * Chooses an item in a pop-up menu. Choosing closes the pop-up's window, and a normal click can
 * wait on that closed window for navigations that never come, so the click is sent without waiting.
 * @param popup The pop-up window's page.
 * @param item The item's id, without the `menu-item-` prefix.
 */
export async function chooseMenuItem(popup: Page, item: string): Promise<void> {
  const choice: Locator = popup.getByTestId(`menu-item-${item}`);
  await expect(choice).toBeVisible();
  await choice.dispatchEvent('click');
}
