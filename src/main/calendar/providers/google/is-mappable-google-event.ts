import type { GoogleEventDto } from './google-event-dto';
import { googleTimeOf } from './google-time-of';

/**
 * Whether a Google event is one to show: not cancelled, and with a start and an end (a deleted one
 * in an incremental sync may have no times at all).
 * @param dto The event.
 * @returns Returns `true` when it is.
 */
export function isMappableGoogleEvent(dto: GoogleEventDto): boolean {
  return dto.status !== 'cancelled' && googleTimeOf(dto.start) !== '' && googleTimeOf(dto.end) !== '';
}
