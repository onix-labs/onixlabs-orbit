/**
 * Puts what the user wrote at the top of the draft Microsoft made for a reply or forward, above
 * the original it quotes. Microsoft's draft is a whole HTML document, so the text goes just inside
 * its `<body>`; a draft with no body tag gets it in front.
 * @param written The user's message, as HTML.
 * @param draftHtml The draft's body as Microsoft wrote it, or `undefined` when it had none.
 * @returns Returns the body to send.
 */
export function putBeforeQuote(written: string, draftHtml: string | undefined): string {
  if (draftHtml === undefined || draftHtml === '') {
    return written;
  }
  const bodyTag: RegExpExecArray | null = /<body\b[^>]*>/i.exec(draftHtml);
  if (bodyTag === null) {
    return `${written}${draftHtml}`;
  }
  const at: number = bodyTag.index + bodyTag[0].length;
  return `${draftHtml.slice(0, at)}${written}${draftHtml.slice(at)}`;
}
