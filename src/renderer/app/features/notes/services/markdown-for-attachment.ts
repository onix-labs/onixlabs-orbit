import type { Attachment } from '@shared/notes/attachment';

/**
 * The Markdown that puts an attachment in a note: a picture shown in place, or any other file as a
 * link the preview shows as a chip. The name loses brackets, backslashes and line breaks, so it
 * cannot end the link early or start other Markdown.
 * @param attachment The attachment.
 * @returns Returns the Markdown.
 */
export function markdownForAttachment(attachment: Attachment): string {
  const name: string = attachment.fileName.replace(/[[\]\\\r\n]/g, ' ').trim();
  if (attachment.mediaType.startsWith('image/')) {
    return `![${name.replace(/\.[^.]+$/, '')}](attachment:${attachment.id})`;
  }
  return `[${name === '' ? 'File' : name}](attachment:${attachment.id})`;
}
