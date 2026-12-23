import { expect, type Locator, test } from '@playwright/test';

import { OrbitApp } from './orbit-app';
import { chooseFromSidebarMenu } from './sidebar-menu';

// New-mail notifications and the quicker checks, against the pretend inbox. The main process's
// Notification is replaced with a recorder, as the container has no desktop to show one on.

async function recordNotifications(orbit: OrbitApp): Promise<void> {
  await orbit.application.evaluate(({ Notification }): void => {
    const shown: Array<unknown> = [];
    Reflect.set(globalThis, 'orbitNotices', shown);
    Object.defineProperty(Notification, 'isSupported', { value: (): boolean => true, configurable: true });
    Notification.prototype.show = function show(this: Electron.Notification): void {
      shown.push(this);
    };
  });
}

async function notices(orbit: OrbitApp): Promise<ReadonlyArray<string>> {
  return orbit.application.evaluate((): Array<string> => {
    const shown: unknown = Reflect.get(globalThis, 'orbitNotices');
    return Array.isArray(shown)
      ? shown.map((notice: unknown): string =>
          notice instanceof Object
            ? `${String(Reflect.get(notice, 'title'))}|${String(Reflect.get(notice, 'body'))}`
            : '',
        )
      : [];
  });
}

test('notifies of new mail while another part shows, and opens it when clicked', async (): Promise<void> => {
  const orbit: OrbitApp = await OrbitApp.launch();
  try {
    await orbit.window.getByTestId('part-mail').click();
    await expect(orbit.window.getByTestId('message-row').first()).toBeVisible();
    await recordNotifications(orbit);
    await orbit.window.getByTestId('part-calendar').click();

    // Waking the computer checks for mail at once.
    await orbit.application.evaluate(({ powerMonitor }): void => {
      powerMonitor.emit('resume');
    });

    await expect.poll(async (): Promise<number> => (await notices(orbit)).length, { timeout: 15_000 }).toBe(1);
    expect((await notices(orbit))[0]).toContain('Priya Natarajan|Quick question about the budget');

    await orbit.application.evaluate((): void => {
      const shown: unknown = Reflect.get(globalThis, 'orbitNotices');
      const first: unknown = Array.isArray(shown) ? shown[0] : undefined;
      if (first instanceof Object) {
        Reflect.apply(Reflect.get(first, 'emit'), first, ['click']);
      }
    });

    await expect(orbit.window.getByTestId('reading-pane')).toContainText('Quick question about the budget');
  } finally {
    await orbit.dispose();
  }
});

test('stays quiet once notifications are turned off in Settings', async (): Promise<void> => {
  const orbit: OrbitApp = await OrbitApp.launch();
  try {
    await orbit.window.getByTestId('part-mail').click();
    await expect(orbit.window.getByTestId('message-row').first()).toBeVisible();
    await recordNotifications(orbit);
    expect(await notices(orbit)).toEqual([]);

    await chooseFromSidebarMenu(orbit.window, 'part-settings');
    await orbit.window.getByRole('tab', { name: 'Accounts' }).click();
    const panel: Locator = orbit.window.getByTestId('mail-notification-settings');
    await panel.getByText('Notify me when new mail arrives').click();
    await expect(panel.getByTestId('notify-new-mail').getByRole('switch')).not.toBeChecked();
    await expect(panel.getByTestId('notify-preview')).toHaveCount(0);

    await orbit.application.evaluate(({ powerMonitor }): void => {
      powerMonitor.emit('resume');
    });
    await orbit.window.getByTestId('settings-close').click();
    await orbit.window.getByTestId('part-mail').click();
    await expect(
      orbit.window.getByTestId('message-row').filter({ hasText: 'Quick question about the budget' }),
    ).toHaveCount(1);
    expect(await notices(orbit)).toEqual([]);
  } finally {
    await orbit.dispose();
  }
});
