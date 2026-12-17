import { RecurrenceFrequency } from '@shared/calendar/models/recurrence-frequency';
import type { RecurrenceRule } from '@shared/calendar/models/recurrence-rule';
import { Weekday } from '@shared/calendar/time/weekday';
import { describe, expect, it } from 'vitest';

import { sampleEvent } from '../../../../../testing/sample-event';
import { isKeptWhole } from './is-kept-whole';

const weekly: RecurrenceRule = {
  frequency: RecurrenceFrequency.Weekly,
  interval: 1,
  byDay: [],
  byMonthDay: [],
  byMonth: [],
  bySetPosition: [],
  weekStart: Weekday.Monday,
};

describe('isKeptWhole', (): void => {
  it('keeps a series Orbit expands, and a changed date of one', (): void => {
    expect(isKeptWhole(sampleEvent({ recurrence: weekly }))).toBe(true);
    expect(isKeptWhole(sampleEvent({ recurrenceId: '2026-12-11T12:00:00.000Z' }))).toBe(true);
  });

  it('leaves an event standing alone to be saved or made again', (): void => {
    expect(isKeptWhole(sampleEvent())).toBe(false);
  });

  it('can’t keep an Outlook or Google occurrence, nor someone else’s meeting', (): void => {
    expect(isKeptWhole(sampleEvent({ isSeriesInstance: true }))).toBe(false);
    expect(isKeptWhole(sampleEvent({ recurrence: weekly, isInvitation: true }))).toBe(false);
  });
});
