/**
 * A message to print or keep as a PDF: the reading pane's sanitised document, and its subject.
 */
export interface PrintRequest {
  readonly html: string;
  readonly title: string;
}
