import type { CalendarIdBrand } from './calendar-id-brand';

/**
 * Identifies one calendar in Orbit, whatever account it comes from. Not the provider's own id.
 */
export type CalendarId = string & CalendarIdBrand;
