import { calendarSettingsSchema } from '@shared/calendar/models/calendar-settings-schema';
import type { CalendarEvent } from '@shared/calendar/models/calendar-event';
import type { CalendarSettings } from '@shared/calendar/models/calendar-settings';
import type { DeleteEventRequest } from '@shared/calendar/requests/delete-event-request';
import { deleteEventRequestSchema } from '@shared/calendar/requests/delete-event-request-schema';
import type { CalendarSummary } from '@shared/calendar/models/calendar-summary';
import type { EventRequest } from '@shared/calendar/requests/event-request';
import { eventRequestSchema } from '@shared/calendar/requests/event-request-schema';
import type { KeptSeriesResult } from '@shared/calendar/requests/kept-series-result';
import { keptSeriesResultSchema } from '@shared/calendar/requests/kept-series-result-schema';
import type { RestoreSeriesRequest } from '@shared/calendar/requests/restore-series-request';
import { restoreSeriesRequestSchema } from '@shared/calendar/requests/restore-series-request-schema';
import type { MoveTodoRequest } from '@shared/calendar/requests/move-todo-request';
import { moveTodoRequestSchema } from '@shared/calendar/requests/move-todo-request-schema';
import type { PrintCalendarRequest } from '@shared/calendar/requests/print-calendar-request';
import { printCalendarRequestSchema } from '@shared/calendar/requests/print-calendar-request-schema';
import type { ResolveUnsentRequest } from '@shared/calendar/requests/resolve-unsent-request';
import type { SavedPdfResult } from '@shared/calendar/requests/saved-pdf-result';
import { resolveUnsentRequestSchema } from '@shared/calendar/requests/resolve-unsent-request-schema';
import type { RespondRequest } from '@shared/calendar/requests/respond-request';
import { respondRequestSchema } from '@shared/calendar/requests/respond-request-schema';
import type { RespondResult } from '@shared/calendar/requests/respond-result';
import type { SaveEventRequest } from '@shared/calendar/requests/save-event-request';
import { saveEventRequestSchema } from '@shared/calendar/requests/save-event-request-schema';
import type { SearchEventsRequest } from '@shared/calendar/requests/search-events-request';
import { searchEventsRequestSchema } from '@shared/calendar/requests/search-events-request-schema';
import type { SearchEventsResult } from '@shared/calendar/requests/search-events-result';
import type { UpdateCalendarRequest } from '@shared/calendar/requests/update-calendar-request';
import { updateCalendarRequestSchema } from '@shared/calendar/requests/update-calendar-request-schema';

import { PreviewCalendar } from '../renderer/app/core/platform/preview-calendar';

/**
 * A {@link PreviewCalendar} that checks every change with the real contracts' schemas, so a test
 * fails where the app's preload would refuse the request. Kept out of the app, whose bundle should
 * not carry zod for the preview.
 */
export class CheckedPreviewCalendar extends PreviewCalendar {
  public override async saveEvent(request: SaveEventRequest): Promise<CalendarEvent> {
    return super.saveEvent(saveEventRequestSchema.parse(request));
  }

  public override async deleteEvent(request: DeleteEventRequest): Promise<void> {
    await super.deleteEvent(deleteEventRequestSchema.parse(request));
  }

  public override async keepSeries(request: EventRequest): Promise<KeptSeriesResult> {
    return keptSeriesResultSchema.parse(await super.keepSeries(eventRequestSchema.parse(request)));
  }

  public override async restoreSeries(request: RestoreSeriesRequest): Promise<void> {
    await super.restoreSeries(restoreSeriesRequestSchema.parse(request));
  }

  public override async respond(request: RespondRequest): Promise<RespondResult> {
    return super.respond(respondRequestSchema.parse(request));
  }

  public override async updateCalendar(request: UpdateCalendarRequest): Promise<CalendarSummary> {
    return super.updateCalendar(updateCalendarRequestSchema.parse(request));
  }

  public override async resolveUnsent(request: ResolveUnsentRequest): Promise<void> {
    await super.resolveUnsent(resolveUnsentRequestSchema.parse(request));
  }

  public override async moveTodo(request: MoveTodoRequest): Promise<void> {
    await super.moveTodo(moveTodoRequestSchema.parse(request));
  }

  public override async searchEvents(request: SearchEventsRequest): Promise<SearchEventsResult> {
    return super.searchEvents(searchEventsRequestSchema.parse(request));
  }

  public override async searchAccounts(request: SearchEventsRequest): Promise<SearchEventsResult> {
    return super.searchAccounts(searchEventsRequestSchema.parse(request));
  }

  public override async print(request: PrintCalendarRequest): Promise<void> {
    await super.print(printCalendarRequestSchema.parse(request));
  }

  public override async savePdf(request: PrintCalendarRequest): Promise<SavedPdfResult> {
    return super.savePdf(printCalendarRequestSchema.parse(request));
  }

  public override async updateSettings(settings: CalendarSettings): Promise<CalendarSettings> {
    return super.updateSettings(calendarSettingsSchema.parse(settings));
  }
}
