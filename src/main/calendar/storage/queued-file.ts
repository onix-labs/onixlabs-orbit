/**
 * A file waiting to be added to an Outlook event, kept by `EventFileStaging` under its id.
 */
export interface QueuedFile {
  readonly id: string;
  readonly name: string;
  readonly contentType: string;
  readonly size: number;
}
