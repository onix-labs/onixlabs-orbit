import { PdfHandling } from '@shared/browser/pdf-handling';

/**
 * The response headers that make a PDF page download rather than open, when the user chose that:
 * the page's own response marked as an attachment, as a site does for a file to save. Only a page
 * the tab itself goes to is changed, never a PDF a page frames, so a page can't start downloads.
 * @param handling What the user chose for PDFs.
 * @param resourceType What Chromium is loading (`mainFrame` for the tab's own page).
 * @param headers The response's headers.
 * @returns Returns the changed headers, or `undefined` to leave the response as it is.
 */
export function pdfDownloadHeaders(
  handling: PdfHandling,
  resourceType: string,
  headers: Readonly<Record<string, ReadonlyArray<string>>> | undefined,
): Record<string, Array<string>> | undefined {
  if (handling !== PdfHandling.Download || resourceType !== 'mainFrame' || headers === undefined) {
    return undefined;
  }
  const entries: Array<[string, ReadonlyArray<string>]> = Object.entries(headers);
  const isPdf: boolean = entries.some(
    ([name, values]: [string, ReadonlyArray<string>]): boolean =>
      name.toLowerCase() === 'content-type' &&
      values.some((value: string): boolean => value.split(';')[0]?.trim().toLowerCase() === 'application/pdf'),
  );
  if (!isPdf) {
    return undefined;
  }
  const changed: Record<string, Array<string>> = {};
  for (const [name, values] of entries) {
    if (name.toLowerCase() !== 'content-disposition') {
      changed[name] = [...values];
    }
  }
  changed['Content-Disposition'] = ['attachment'];
  return changed;
}
