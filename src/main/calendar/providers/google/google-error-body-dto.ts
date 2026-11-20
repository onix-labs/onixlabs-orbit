import type { GoogleErrorReasonDto } from './google-error-reason-dto';

/**
 * What Google says went wrong.
 */
export interface GoogleErrorBodyDto {
  readonly message?: string | null | undefined;
  readonly errors?: ReadonlyArray<GoogleErrorReasonDto> | null | undefined;
}
