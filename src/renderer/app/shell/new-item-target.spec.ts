import { describe, expect, it } from 'vitest';

import { newItemTarget } from './new-item-target';

describe('newItemTarget', (): void => {
  it('makes something new in mail, the calendar, to-dos and notes', (): void => {
    expect(newItemTarget('/mail')).toEqual({ path: 'mail', query: { compose: 'new' } });
    expect(newItemTarget('/calendar?view=week')).toEqual({ path: 'calendar', query: { new: '1' } });
    expect(newItemTarget('/todos')).toEqual({ path: 'todos', query: { new: '1' } });
    expect(newItemTarget('/notes')).toEqual({ path: 'notes', query: { new: '1' } });
  });

  it('opens a new window from the browser and anywhere with nothing to make', (): void => {
    expect(newItemTarget('/browser')).toBeUndefined();
    expect(newItemTarget('/browser?private=1')).toBeUndefined();
    expect(newItemTarget('/apps/0b7c')).toBeUndefined();
    expect(newItemTarget('/settings')).toBeUndefined();
  });
});
