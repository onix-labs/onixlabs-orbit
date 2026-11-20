import type { CalendarEventIdBrand } from './calendar-event-id-brand';

/**
 * Identifies one event in Orbit. Not the provider's own id, and not the iCalendar UID (an
 * invitation's UID is shared by everyone invited).
 */
export type CalendarEventId = string & CalendarEventIdBrand;
