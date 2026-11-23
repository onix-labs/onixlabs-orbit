import { simpleParser } from 'mailparser';

/**
 * A line of preview from the start of a message (its first couple of kilobytes): its text, or its
 * HTML as text, with runs of space made one. Empty when nothing readable is there.
 * @param head The start of the message.
 * @returns Returns the preview.
 */
export async function previewOfHead(head: Uint8Array): Promise<string> {
  if (head.length === 0) {
    return '';
  }
  try {
    const parsed: Awaited<ReturnType<typeof simpleParser>> = await simpleParser(Buffer.from(head), {
      skipImageLinks: true,
      skipTextLinks: true,
      skipTextToHtml: true,
    });
    const text: string = parsed.text ?? (typeof parsed.html === 'string' ? parsed.html.replace(/<[^>]*>/g, ' ') : '');
    return text.replace(/\s+/g, ' ').trim().slice(0, 200);
  } catch {
    return '';
  }
}
