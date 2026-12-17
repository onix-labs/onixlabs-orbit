import { AttachmentKind } from '@shared/ai/attachment-kind';
import { describe, expect, it } from 'vitest';

import { sampleOccurrence } from '../../../../../testing/sample-occurrence';
import { attachedEvent } from './attached-event';

describe('attachedEvent', (): void => {
  it('names a single event by its id and title', (): void => {
    expect(attachedEvent(sampleOccurrence())).toEqual({
      kind: AttachmentKind.Event,
      id: 'event-1',
      accountId: undefined,
      title: 'Lunch',
    });
  });

  it('names one date of a repeating event by its original start', (): void => {
    expect(
      attachedEvent(sampleOccurrence({ isRecurring: true, occurrenceStart: '2026-12-11T12:00:00.000Z' })),
    ).toMatchObject({ id: 'event-1', occurrenceStart: '2026-12-11T12:00:00.000Z' });
  });

  it('attaches nothing when no event is being looked at', (): void => {
    expect(attachedEvent(undefined)).toBeUndefined();
  });
});
