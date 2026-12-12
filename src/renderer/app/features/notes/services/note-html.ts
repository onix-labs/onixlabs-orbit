import { Injectable } from '@angular/core';
import { DomSanitizer } from '@angular/platform-browser';
import type { Attachment } from '@shared/notes/attachment';
import type { AttachmentId } from '@shared/notes/attachment-id';
import { NoteMarkdown } from '@shared/notes/markdown/note-markdown';
import createDOMPurify, { type DOMPurify, type UponSanitizeAttributeHookEvent } from 'dompurify';

import type { RenderedNote } from './rendered-note';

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

// The classes note rendering adds itself, and code blocks' languages. Any other class could borrow
// Orbit's global styles to fake its buttons and notices inside the note.
const ownClasses: ReadonlySet<string> = new Set<string>([
  'wiki-link',
  'unsafe-link',
  'missing-image',
  'attachment-chip',
  'attachment-chip--pdf',
  'attachment-chip--file',
  'attachment-chip__name',
  'attachment-chip__size',
]);

function isOwnClass(name: string): boolean {
  return ownClasses.has(name) || /^language-[\w-]+$/.test(name);
}

/**
 * Renders a note's Markdown for the preview: `marked` (through {@link NoteMarkdown}) and then
 * DOMPurify, so HTML written in a note can format text but never run a script, load a frame, post
 * a form, carry a `javascript:` link or dress up as Orbit's own controls, and pictures from the
 * internet wait until the user asks. Only after DOMPurify is the result marked as trusted for
 * Angular, whose own sanitizer would otherwise strip the checklist boxes and link data the
 * preview needs.
 */
@Injectable({ providedIn: 'root' })
export class NoteHtml {
  private readonly markdown: NoteMarkdown = new NoteMarkdown();
  // Notes' own instance, so the class rule below applies to nothing else.
  private readonly purify: DOMPurify = createDOMPurify(globalThis);

  public constructor(private readonly sanitizer: DomSanitizer) {
    this.purify.addHook('uponSanitizeAttribute', (_node: Element, data: UponSanitizeAttributeHookEvent): void => {
      if (data.attrName === 'class') {
        data.attrValue = data.attrValue.split(/\s+/).filter(isOwnClass).join(' ');
        data.keepAttr = data.attrValue !== '';
      }
    });
  }

  /**
   * @param body The note's Markdown.
   * @param images The note's own pictures, as `data:` addresses.
   * @param allowRemoteImages Whether pictures from the internet may load.
   * @param files The note's other files, for their chips.
   * @returns Returns the HTML and how many pictures were held back.
   */
  public render(
    body: string,
    images: ReadonlyMap<AttachmentId, string>,
    allowRemoteImages: boolean,
    files: ReadonlyMap<AttachmentId, Attachment> = new Map<AttachmentId, Attachment>(),
  ): RenderedNote {
    const html: string = this.markdown.toHtml(body, {
      allowHtml: true,
      resolveAttachment: (id: AttachmentId): string | undefined => images.get(id),
      describeAttachment: (id: AttachmentId): Attachment | undefined => files.get(id),
    });
    const document: Document = new DOMParser().parseFromString(this.clean(html), 'text/html');
    const blockedImages: number = allowRemoteImages ? 0 : this.holdBackImages(document.body);
    return { html: this.sanitizer.bypassSecurityTrustHtml(document.body.innerHTML), blockedImages };
  }

  public clean(html: string): string {
    return this.purify.sanitize(html, {
      FORBID_TAGS: forbiddenTags,
      FORBID_ATTR: ['style', 'id'],
      // Addresses may be web, mail or in-page links, or plain values (a box's `type`); no other scheme.
      ALLOWED_URI_REGEXP: /^(?:(?:https?|mailto):|#|[^a-z]|[a-z+.-]+(?:[^a-z+.\-:]|$))/i,
    });
  }

  // A note's own pictures are `data:` addresses. Anything else would be fetched from the internet
  // as soon as the note is shown, which tells that site the note was read and can carry whatever
  // was written into the address, so it waits until the user asks for it.
  private holdBackImages(root: HTMLElement): number {
    let blocked: number = 0;
    for (const element of Array.from(root.querySelectorAll('[src], [srcset], [poster], [background]'))) {
      for (const name of ['src', 'srcset', 'poster', 'background']) {
        const value: string | null = element.getAttribute(name);
        if (value !== null && !/^\s*data:image\//i.test(value)) {
          element.removeAttribute(name);
          blocked++;
        }
      }
    }
    for (const element of Array.from(root.querySelectorAll('image, feImage, use'))) {
      for (const name of ['href', 'xlink:href']) {
        if (element.hasAttribute(name)) {
          element.removeAttribute(name);
          blocked++;
        }
      }
    }
    return blocked;
  }
}
