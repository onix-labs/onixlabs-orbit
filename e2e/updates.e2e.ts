import { expect, test } from '@playwright/test';

import { OrbitApp } from './orbit-app';
import { OrbitUi } from './orbit-ui';

// A real update needs two signed releases on a Mac. What can be checked here is the way in, and that
// a copy that isn't a release says so rather than asking GitHub.
// The items macOS puts under Orbit sit under File on Linux, where these tests run.
test('Check for Updates opens Settings and answers, each time it is chosen', async (): Promise<void> => {
  const orbit: OrbitApp = await OrbitApp.launch();
  const ui: OrbitUi = new OrbitUi(orbit);
  try {
    await ui.chooseMenuItem('File', 'Check for Updates…');
    await expect(orbit.window.getByTestId('update-status')).toContainText('isn’t an ONIXLabs release');
    await expect(orbit.window.getByTestId('restart-to-update')).toHaveCount(0);

    await orbit.window.getByRole('tab', { name: 'Appearance' }).click();
    await expect(orbit.window.getByTestId('update-status')).toBeHidden();
    await ui.chooseMenuItem('File', 'Check for Updates…');
    await expect(orbit.window.getByTestId('update-status')).toBeVisible();

    await orbit.window.getByTestId('updates-automatically').click();
    await expect(orbit.window.getByTestId('updates-automatically').locator('input')).not.toBeChecked();
  } finally {
    await orbit.dispose();
  }
});
