/**
 * A file attached to an event, as Orbit lists it. The file itself stays on the server until the
 * user opens it.
 */
export interface EventAttachment {
  /** The server's id for it, or its place among the event's iCalendar attachments. */
  readonly id: string;
  readonly name: string;
  /** The type the server gives; Orbit judges the file by its content when it opens. */
  readonly contentType: string;
  /** In bytes; 0 when the server doesn't say. */
  readonly size: number;
  /**
   * For a link to a file kept elsewhere (Google Drive, a web address in iCalendar): where it is,
   * opened in the browser rather than fetched.
   */
  readonly url?: string | undefined;
}
