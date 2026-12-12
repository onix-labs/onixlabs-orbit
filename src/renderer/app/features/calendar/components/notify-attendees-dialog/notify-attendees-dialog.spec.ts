import type { DialogRef } from '@angular/cdk/dialog';
import { TestBed } from '@angular/core/testing';
import { PebbleDialog } from '@pebble/services/pebble-dialog';
import { firstValueFrom } from 'rxjs';
import { afterEach, describe, expect, it } from 'vitest';

import { NotifyAttendeesAnswer } from './notify-attendees-answer';
import type { NotifyAttendeesData } from './notify-attendees-data';
import { NotifyAttendeesDialog } from './notify-attendees-dialog';

function open(data: NotifyAttendeesData): DialogRef<NotifyAttendeesAnswer, NotifyAttendeesDialog> {
  return TestBed.inject(PebbleDialog).open<NotifyAttendeesAnswer, NotifyAttendeesData, NotifyAttendeesDialog>(
    NotifyAttendeesDialog,
    { data, label: data.heading },
  );
}

function button(testId: string): HTMLButtonElement | null {
  return document.querySelector<HTMLButtonElement>(`[data-testid="${testId}"]`);
}

const question: NotifyAttendeesData = {
  heading: 'Send an update to attendees?',
  message: '2 people will get the meeting as it now is.',
  sendLabel: 'Send',
  canSkip: true,
  isDestructive: false,
};

describe('NotifyAttendeesDialog', (): void => {
  afterEach((): void => {
    TestBed.inject(PebbleDialog).closeAll();
  });

  it('answers Send', async (): Promise<void> => {
    const ref: DialogRef<NotifyAttendeesAnswer, NotifyAttendeesDialog> = open(question);
    const answer: Promise<NotifyAttendeesAnswer | undefined> = firstValueFrom(ref.closed);
    await Promise.resolve();
    TestBed.tick();

    expect(document.body.textContent).toContain('2 people will get the meeting as it now is.');
    button('notify-send')?.click();

    await expect(answer).resolves.toBe(NotifyAttendeesAnswer.Send);
  });

  it('answers Don’t Send', async (): Promise<void> => {
    const ref: DialogRef<NotifyAttendeesAnswer, NotifyAttendeesDialog> = open(question);
    const answer: Promise<NotifyAttendeesAnswer | undefined> = firstValueFrom(ref.closed);
    TestBed.tick();

    button('notify-skip')?.click();

    await expect(answer).resolves.toBe(NotifyAttendeesAnswer.DoNotSend);
  });

  it('answers nothing when cancelled, and offers no Don’t Send where the calendar always tells', async (): Promise<void> => {
    const ref: DialogRef<NotifyAttendeesAnswer, NotifyAttendeesDialog> = open({
      ...question,
      canSkip: false,
      isDestructive: true,
    });
    const answer: Promise<NotifyAttendeesAnswer | undefined> = firstValueFrom(ref.closed);
    TestBed.tick();

    expect(button('notify-skip')).toBeNull();
    button('notify-cancel')?.click();

    await expect(answer).resolves.toBeUndefined();
  });
});
