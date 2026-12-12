/**
 * A file name for a PDF of a calendar view, from its heading, with nothing a file system or a
 * reader could take for something else.
 * @param title The view's heading, such as "16 – 22 November 2026".
 * @returns Returns the name, ending in `.pdf`.
 */
export function pdfFileName(title: string): string {
  const clean: string = title
    .replace(/[/\\:*?"<>|\u0000-\u001f\u007f]/g, '-')
    // Direction and zero-width marks could disguise the name.
    .replace(/[​-‏‪-‮⁦-⁩﻿]/g, '')
    .replace(/\s+/g, ' ')
    .replace(/^[\s.]+|[\s.]+$/g, '')
    .slice(0, 120)
    .trim();
  return `${clean === '' ? 'Calendar' : `Calendar ${clean}`}.pdf`;
}
