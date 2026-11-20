import type { GoogleEntryPointDto } from './google-entry-point-dto';

/**
 * A Google event's conference (Meet, or a third-party add-on).
 */
export interface GoogleConferenceDataDto {
  readonly entryPoints?: ReadonlyArray<GoogleEntryPointDto> | null | undefined;
}
