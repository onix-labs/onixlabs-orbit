import { OrbitPartName } from '@shared/actions/orbit-part-name';
import type { OrbitEvent } from '@shared/events/orbit-event';
import { describe, expect, it } from 'vitest';

import { OrbitEvents } from './orbit-events';

function mailReceived(): OrbitEvent {
  return {
    part: OrbitPartName.Mail,
    kind: 'mail.message-received',
    subjectKey: 'message-1',
    summary: 'New mail from Sam',
    details: {},
    occurredAt: '2026-11-20T09:00:00.000Z',
  };
}

describe('OrbitEvents', (): void => {
  it('tells listeners of the event part, and of every part', (): void => {
    const seen: Array<string> = [];
    const events: OrbitEvents = new OrbitEvents((): void => undefined);
    events.listen(OrbitPartName.Mail, (): void => {
      seen.push('mail');
    });
    events.listen(OrbitPartName.Calendar, (): void => {
      seen.push('calendar');
    });
    events.listen(undefined, (): void => {
      seen.push('all');
    });
    events.post(mailReceived());
    expect(seen).toEqual(['mail', 'all']);
  });

  it('keeps going when a listener fails', (): void => {
    const errors: Array<unknown> = [];
    const seen: Array<string> = [];
    const events: OrbitEvents = new OrbitEvents((error: unknown): void => {
      errors.push(error);
    });
    events.listen(OrbitPartName.Mail, (): void => {
      throw new Error('broken');
    });
    events.listen(OrbitPartName.Mail, (): void => {
      seen.push('second');
    });
    events.post(mailReceived());
    expect(seen).toEqual(['second']);
    expect(errors).toHaveLength(1);
  });
});
