import type { GraphEmailAddressDto } from './graph-email-address-dto';

/**
 * Graph's `recipient`.
 */
export interface GraphRecipientDto {
  readonly emailAddress?: GraphEmailAddressDto | null | undefined;
}
