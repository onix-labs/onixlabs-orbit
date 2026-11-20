import type { CalDavResourceDto } from './caldav-resource-dto';

/**
 * A multistatus, and the address it finally came from (after redirects), which relative hrefs are
 * resolved against.
 */
export interface Multistatus {
  readonly url: string;
  readonly resources: ReadonlyArray<CalDavResourceDto>;
}
