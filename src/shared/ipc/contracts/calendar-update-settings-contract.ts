import type { CalendarSettings } from '../../calendar/models/calendar-settings';
import { calendarSettingsSchema } from '../../calendar/models/calendar-settings-schema';
import type { InvokeContract } from '../invoke-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Changes the calendar's settings.
 */
export const calendarUpdateSettingsContract: InvokeContract<CalendarSettings, CalendarSettings> = {
  channel: IpcChannel.CalendarUpdateSettings,
  request: calendarSettingsSchema,
  response: calendarSettingsSchema,
};
