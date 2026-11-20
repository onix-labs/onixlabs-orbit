import { describe, expect, it } from 'vitest';

import { buildVTimeZone } from './build-vtimezone';
import type { IcsComponent } from './ics-component';
import type { IcsProperty } from './ics-property';

function values(component: IcsComponent | undefined): Record<string, string> {
  return Object.fromEntries(
    (component?.properties ?? []).map((property: IcsProperty): [string, string] => [property.name, property.value]),
  );
}

describe('buildVTimeZone', (): void => {
  it('describes London with its daylight saving rules', (): void => {
    const zone: IcsComponent = buildVTimeZone('Europe/London', 2026);
    expect(values(zone.components[0])).toEqual({
      DTSTART: '20260329T010000',
      TZOFFSETFROM: '+0000',
      TZOFFSETTO: '+0100',
      RRULE: 'FREQ=YEARLY;BYMONTH=3;BYDAY=-1SU',
    });
    expect(zone.components[0]?.name).toBe('DAYLIGHT');
    expect(values(zone.components[1])).toEqual({
      DTSTART: '20261025T020000',
      TZOFFSETFROM: '+0100',
      TZOFFSETTO: '+0000',
      RRULE: 'FREQ=YEARLY;BYMONTH=10;BYDAY=-1SU',
    });
  });

  it('describes New York, whose rules use the second Sunday', (): void => {
    const zone: IcsComponent = buildVTimeZone('America/New_York', 2026);
    expect(values(zone.components[0])['RRULE']).toBe('FREQ=YEARLY;BYMONTH=3;BYDAY=2SU');
    expect(values(zone.components[1])['RRULE']).toBe('FREQ=YEARLY;BYMONTH=11;BYDAY=1SU');
  });

  it('gives a zone without daylight saving one observance', (): void => {
    const zone: IcsComponent = buildVTimeZone('Asia/Tokyo', 2026);
    expect(zone.components).toHaveLength(1);
    expect(values(zone.components[0])['TZOFFSETTO']).toBe('+0900');
  });
});
