import { Injectable } from '@angular/core';
import { DomSanitizer, type SafeHtml } from '@angular/platform-browser';
import type { AttachmentId } from '@shared/notes/attachment-id';
import { NoteMarkdown } from '@shared/notes/markdown/note-markdown';
import DOMPurify from 'dompurify';

/** What a note's HTML may never contain, beyond what DOMPurify already removes (scripts, handlers). */
const forbiddenTags: Array<string> = [
  'style',
  'form',
  'iframe',
  'object',
  'embed',
  'base',
  'link',
  'meta',
  'audio',
  'video',
];

/**
 * Renders a note's Markdown for the preview: `marked` (through {@link NoteMarkdown}) and then
 * DOMPurify, so HTML written in a note can format text but never run a script, load a frame, post
 * a form or carry a `javascript:` link. Only after DOMPurify is the result marked as trusted for
 * Angular, whose own sanitizer would otherwise strip the checklist boxes and link data the
 * preview needs.
 */
@Injectable({ providedIn: 'root' })
export class NoteHtml {
  private readonly markdown: NoteMarkdown = new NoteMarkdown();

  public constructor(private readonly sanitizer: DomSanitizer) {}

  public render(body: string, images: ReadonlyMap<AttachmentId, string>): SafeHtml {
    const html: string = this.markdown.toHtml(body, {
      allowHtml: true,
      resolveAttachment: (id: AttachmentId): string | undefined => images.get(id),
    });
    return this.sanitizer.bypassSecurityTrustHtml(this.clean(html));
  }

  public clean(html: string): string {
    return DOMPurify.sanitize(html, {
      FORBID_TAGS: forbiddenTags,
      FORBID_ATTR: ['style'],
      // Addresses may be web, mail or in-page links, or plain values (a box's `type`); no other scheme.
      ALLOWED_URI_REGEXP: /^(?:(?:https?|mailto):|#|[^a-z]|[a-z+.-]+(?:[^a-z+.\-:]|$))/i,
    });
  }
}
