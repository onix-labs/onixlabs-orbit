import { calendarChangeSchema } from '../../calendar/requests/calendar-change-schema';
import type { CalendarChange } from '../../calendar/requests/calendar-change';
import type { EventContract } from '../event-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Tells every window that calendars, events or calendar settings changed, so each fetches what it
 * shows again.
 */
export const calendarChangedContract: EventContract<CalendarChange> = {
  channel: IpcChannel.CalendarChanged,
  payload: calendarChangeSchema,
};
