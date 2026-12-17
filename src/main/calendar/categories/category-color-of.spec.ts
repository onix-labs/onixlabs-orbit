import type { EventCategory } from '@shared/calendar/models/event-category';
import { describe, expect, it } from 'vitest';

import { categoryColorOf } from './category-color-of';

const list: ReadonlyArray<EventCategory> = [
  { name: 'Plain' },
  { name: 'Work', color: '#3e7bd6' },
  { name: 'Home', color: '#4caf6a' },
];

describe('categoryColorOf', (): void => {
  it('takes the first of the event’s categories that has a colour, whatever its case', (): void => {
    expect(categoryColorOf(['plain', 'HOME', 'Work'], list)).toBe('#4caf6a');
  });

  it('falls back to the calendar’s colour for a category the list lacks', (): void => {
    expect(categoryColorOf(['Travel'], list)).toBeUndefined();
  });

  it('falls back when there is no list, as for an account without the permission', (): void => {
    expect(categoryColorOf(['Work'], undefined)).toBeUndefined();
  });

  it('falls back for an event without categories', (): void => {
    expect(categoryColorOf(undefined, list)).toBeUndefined();
  });
});
