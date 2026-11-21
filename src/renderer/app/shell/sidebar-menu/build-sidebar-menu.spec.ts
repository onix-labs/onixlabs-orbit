import { MenuEntryKind } from '@shared/popups/menu-entry-kind';
import type { MenuEntry } from '@shared/popups/menu-entry';
import { describe, expect, it } from 'vitest';

import { buildSidebarMenu } from './build-sidebar-menu';

describe('buildSidebarMenu', (): void => {
  it('lists the apps, then downloads, then settings, divided', (): void => {
    expect(
      buildSidebarMenu(false).map((entry: MenuEntry): string =>
        entry.kind === MenuEntryKind.Separator ? '—' : entry.label,
      ),
    ).toEqual(['Add a New App', 'App Settings', '—', 'Downloads', '—', 'Settings']);
  });

  it('says when a download is running', (): void => {
    expect(buildSidebarMenu(true).some((entry: MenuEntry): boolean => entry.label === 'Downloads (in progress)')).toBe(
      true,
    );
  });
});
