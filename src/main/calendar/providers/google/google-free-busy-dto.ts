import type { GoogleBusyDto } from './google-busy-dto';
import type { GoogleFreeBusyErrorDto } from './google-free-busy-error-dto';

/**
 * One calendar in Google's `freeBusy` answer: its busy times, or the errors that hid them
 * (`notFound`, `internalError`, `groupTooBig`, `tooManyCalendarsRequested`).
 */
export interface GoogleFreeBusyDto {
  readonly busy?: ReadonlyArray<GoogleBusyDto> | null | undefined;
  readonly errors?: ReadonlyArray<GoogleFreeBusyErrorDto> | null | undefined;
}
