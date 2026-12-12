/**
 * A view of the calendar to print or keep as a PDF: a self-contained document with no script, and
 * the view's heading, used to name the file.
 */
export interface PrintCalendarRequest {
  readonly html: string;
  readonly title: string;
}
