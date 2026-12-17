import type { GraphDateTimeZoneDto } from './graph-date-time-zone-dto';

/**
 * Graph's `automaticRepliesSetting`, an account's out-of-office reply.
 */
export interface GraphAutomaticRepliesDto {
  /** `disabled`, `alwaysEnabled` or `scheduled`. */
  readonly status?: string | null | undefined;
  /** `none`, `contactsOnly` or `all`. */
  readonly externalAudience?: string | null | undefined;
  readonly scheduledStartDateTime?: GraphDateTimeZoneDto | null | undefined;
  readonly scheduledEndDateTime?: GraphDateTimeZoneDto | null | undefined;
  readonly internalReplyMessage?: string | null | undefined;
  readonly externalReplyMessage?: string | null | undefined;
}
