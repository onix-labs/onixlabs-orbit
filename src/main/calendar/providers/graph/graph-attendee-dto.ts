import type { GraphEmailAddressDto } from './graph-email-address-dto';
import type { GraphResponseStatusDto } from './graph-response-status-dto';

/**
 * Graph's `attendee`.
 */
export interface GraphAttendeeDto {
  readonly type?: string | null | undefined;
  readonly emailAddress?: GraphEmailAddressDto | null | undefined;
  readonly status?: GraphResponseStatusDto | null | undefined;
}
