import type { CalendarSettings } from '../../calendar/models/calendar-settings';
import { calendarSettingsSchema } from '../../calendar/models/calendar-settings-schema';
import type { EmptyRequest } from '../empty-request';
import { emptyRequestSchema } from '../empty-request-schema';
import type { InvokeContract } from '../invoke-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Reads the calendar's settings.
 */
export const calendarGetSettingsContract: InvokeContract<EmptyRequest, CalendarSettings> = {
  channel: IpcChannel.CalendarGetSettings,
  request: emptyRequestSchema,
  response: calendarSettingsSchema,
};
