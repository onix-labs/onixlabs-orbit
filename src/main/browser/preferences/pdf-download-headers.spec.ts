import { PdfHandling } from '@shared/browser/pdf-handling';
import { describe, expect, it } from 'vitest';

import { pdfDownloadHeaders } from './pdf-download-headers';

const pdf: Readonly<Record<string, ReadonlyArray<string>>> = {
  'Content-Type': ['application/pdf; charset=binary'],
  'content-disposition': ['inline; filename="a.pdf"'],
};

describe('pdfDownloadHeaders', (): void => {
  it('leaves PDFs to open when the user chose that', (): void => {
    expect(pdfDownloadHeaders(PdfHandling.Open, 'mainFrame', pdf)).toBeUndefined();
  });

  it('makes the tab’s own PDF page download when the user chose that', (): void => {
    expect(pdfDownloadHeaders(PdfHandling.Download, 'mainFrame', pdf)).toEqual({
      'Content-Type': ['application/pdf; charset=binary'],
      'Content-Disposition': ['attachment'],
    });
  });

  it('never changes a PDF a page frames, so a page can’t start downloads', (): void => {
    expect(pdfDownloadHeaders(PdfHandling.Download, 'subFrame', pdf)).toBeUndefined();
    expect(pdfDownloadHeaders(PdfHandling.Download, 'object', pdf)).toBeUndefined();
  });

  it('leaves anything but a PDF alone', (): void => {
    expect(pdfDownloadHeaders(PdfHandling.Download, 'mainFrame', { 'content-type': ['text/html'] })).toBeUndefined();
    expect(pdfDownloadHeaders(PdfHandling.Download, 'mainFrame', undefined)).toBeUndefined();
  });
});
