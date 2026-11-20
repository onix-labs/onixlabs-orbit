import { MenuCommand } from '@shared/menus/menu-command';
import { describe, expect, it } from 'vitest';

import type { AppMenuExtension } from './app-menu-extension';
import { AppMenuExtensions } from './app-menu-extensions';
import { AppMenuSection } from './app-menu-section';
import { shellMenuExtensions } from './shell-menu-extensions';

describe('AppMenuExtensions', (): void => {
  it('lists additions by section and tells the menu owner of each', (): void => {
    const extensions: AppMenuExtensions = new AppMenuExtensions();
    let changes: number = 0;
    extensions.onChanged((): void => {
      changes++;
    });
    for (const extension of shellMenuExtensions) {
      extensions.add(extension);
    }
    expect(extensions.list(AppMenuSection.Go).map((extension: AppMenuExtension): string => extension.label)).toEqual([
      'Browser',
      'Mail',
      'Calendar',
      'To-dos',
      'Notes',
      'Assistant',
      'Downloads',
    ]);
    expect(changes).toBe(shellMenuExtensions.length);
  });

  it('refuses a shortcut the browser or another part already has', (): void => {
    const extensions: AppMenuExtensions = new AppMenuExtensions();
    extensions.reserve(['CmdOrCtrl+N', 'CmdOrCtrl+1']);
    expect((): void => {
      extensions.add({
        section: AppMenuSection.File,
        label: 'New Message',
        accelerator: 'CmdOrCtrl+N',
        command: MenuCommand.NewMessage,
      });
    }).toThrow('already used');
    extensions.add({ section: AppMenuSection.Go, label: 'Mail', accelerator: 'Ctrl+2', command: MenuCommand.GoMail });
    expect((): void => {
      extensions.reserve(['Ctrl+2']);
    }).toThrow('already used');
  });
});
