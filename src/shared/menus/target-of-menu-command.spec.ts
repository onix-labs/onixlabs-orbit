import { describe, expect, it } from 'vitest';

import { MenuCommand } from './menu-command';
import { targetOfMenuCommand } from './target-of-menu-command';

describe('targetOfMenuCommand', (): void => {
  it('goes to each part, and to mail with a new message', (): void => {
    expect(targetOfMenuCommand(MenuCommand.GoCalendar)).toEqual({ path: 'calendar', query: {} });
    expect(targetOfMenuCommand(MenuCommand.OpenSettings)).toEqual({ path: 'settings', query: {} });
    expect(targetOfMenuCommand(MenuCommand.NewMessage)).toEqual({ path: 'mail', query: { compose: 'new' } });
  });
});
