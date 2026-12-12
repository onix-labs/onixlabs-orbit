import type { CalDavServerSettings } from '@shared/calendar/caldav/caldav-server-settings';

import type { CalDavCalendarProvider } from '../../calendar/providers/caldav/caldav-calendar-provider';
import { calDavServerOf } from '../../calendar/providers/caldav/caldav-server-of';
import type { RemoteCalendar } from '../../calendar/providers/remote-calendar';
import { CalDavServerCheck } from './caldav-server-check';

/**
 * {@link CalDavServerCheck} against the real server, through the same discovery the calendar's
 * sync uses, so what is accepted here is what will sync.
 */
export class LiveCalDavServerCheck extends CalDavServerCheck {
  public constructor(private readonly provider: CalDavCalendarProvider) {
    super();
  }

  public async check(settings: CalDavServerSettings, password: string): Promise<number> {
    const calendars: ReadonlyArray<RemoteCalendar> = await this.provider.listCalendarsWith(
      calDavServerOf(settings),
      settings.username,
      password,
    );
    return calendars.length;
  }
}
