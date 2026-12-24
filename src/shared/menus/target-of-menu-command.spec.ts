import { describe, expect, it } from 'vitest';

import { MenuCommand } from './menu-command';
import { targetOfMenuCommand } from './target-of-menu-command';

describe('targetOfMenuCommand', (): void => {
  it('goes to each part, and to mail with a new message', (): void => {
    expect(targetOfMenuCommand(MenuCommand.GoCalendar)).toEqual({ path: 'calendar', query: {} });
    expect(targetOfMenuCommand(MenuCommand.OpenSettings)).toEqual({ path: 'settings', query: {} });
    expect(targetOfMenuCommand(MenuCommand.NewMessage)).toEqual({ path: 'mail', query: { compose: 'new' } });
  });

  it('goes to the assistant’s usage page for the background budget', (): void => {
    expect(targetOfMenuCommand(MenuCommand.ShowBackgroundBudget)).toEqual({ path: 'assistant/usage', query: {} });
  });

  it('asks Settings to look for an update, and only shows one that is ready', (): void => {
    expect(targetOfMenuCommand(MenuCommand.CheckForUpdates)).toEqual({
      path: 'settings',
      query: { section: 'general', updates: 'check' },
    });
    expect(targetOfMenuCommand(MenuCommand.ShowUpdate)).toEqual({ path: 'settings', query: { section: 'general' } });
  });

  it("asks notes for today's daily note", (): void => {
    expect(targetOfMenuCommand(MenuCommand.TodaysNote)).toEqual({ path: 'notes', query: { today: '1' } });
  });

  it('fills a new message from a mailto link, and gives other commands none', (): void => {
    expect(targetOfMenuCommand(MenuCommand.NewMessage, 'mailto:ada@example.com')).toEqual({
      path: 'mail',
      query: { compose: 'new', mailto: 'mailto:ada@example.com' },
    });
    expect(targetOfMenuCommand(MenuCommand.GoMail, 'mailto:ada@example.com')).toEqual({ path: 'mail', query: {} });
  });
});
