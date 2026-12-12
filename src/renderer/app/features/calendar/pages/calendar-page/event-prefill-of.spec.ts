import { convertToParamMap } from '@angular/router';
import { describe, expect, it } from 'vitest';

import { eventPrefillOf } from './event-prefill-of';

describe('eventPrefillOf', (): void => {
  it('reads the title, notes and person handed over with newEvent=1', (): void => {
    expect(
      eventPrefillOf(
        convertToParamMap({
          newEvent: '1',
          title: '  Budget   review ',
          notes: 'From Sam\norbit://mail/message?account=a&message=m',
          attendee: 'Sam@Example.com',
          attendeeName: 'Sam Lee',
        }),
      ),
    ).toEqual({
      title: 'Budget review',
      notes: 'From Sam\norbit://mail/message?account=a&message=m',
      attendees: [{ email: 'sam@example.com', name: 'Sam Lee', isOptional: false }],
    });
  });

  it('leaves out a person whose address is not an email address', (): void => {
    expect(eventPrefillOf(convertToParamMap({ newEvent: '1', title: 'x', attendee: 'not an address' }))).toEqual({
      title: 'x',
      notes: '',
      attendees: [],
    });
  });

  it('reads nothing without newEvent=1', (): void => {
    expect(eventPrefillOf(convertToParamMap({ title: 'x' }))).toBeUndefined();
  });
});
