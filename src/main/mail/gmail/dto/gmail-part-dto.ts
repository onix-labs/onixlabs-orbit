import type { GmailHeaderDto } from './gmail-header-dto';
import type { GmailPartBodyDto } from './gmail-part-body-dto';

/**
 * A MIME part of a Gmail message, with its child parts.
 */
export interface GmailPartDto {
  readonly partId?: string | undefined;
  readonly mimeType?: string | undefined;
  readonly filename?: string | undefined;
  readonly headers?: ReadonlyArray<GmailHeaderDto> | undefined;
  readonly body?: GmailPartBodyDto | undefined;
  readonly parts?: ReadonlyArray<GmailPartDto> | undefined;
}
