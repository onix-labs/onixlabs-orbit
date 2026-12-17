import { isAttachmentId } from '@shared/notes/is-attachment-id';

import type { NotePdfs } from './note-pdfs';
import { PdfBox } from './pdf-box';

/** A PDF's chip in the rendered note (see `NoteMarkdown`). */
const pdfChip: string = 'a.attachment-chip[data-attachment-file$=".pdf"]';

/**
 * Draws the PDFs in a rendered note in place of their chips. A paragraph holding only the chip
 * becomes the PDF; a chip among other text keeps its place and the PDF follows its paragraph (or
 * ends its list item or cell). The boxes outlive each render: the note is rendered afresh as it
 * changes, and the same PDF, by its place among the note's PDFs, gets its same box back, pages
 * and all, rather than loading again. Exports and printing render the note elsewhere and keep
 * the chips.
 */
export class PreviewPdfs {
  private boxes: Map<string, PdfBox> = new Map<string, PdfBox>();

  public constructor(private readonly pdfs: NotePdfs) {}

  /**
   * Puts a box in place of each PDF chip under `root`.
   * @param root The rendered note.
   */
  public place(root: HTMLElement): void {
    const kept: Map<string, PdfBox> = new Map<string, PdfBox>();
    const seen: Map<string, number> = new Map<string, number>();
    for (const chip of Array.from(root.querySelectorAll<HTMLAnchorElement>(pdfChip))) {
      const id: string = chip.dataset['attachmentFile'] ?? '';
      if (!isAttachmentId(id)) {
        continue;
      }
      const nth: number = seen.get(id) ?? 0;
      seen.set(id, nth + 1);
      const name: string = chip.querySelector('.attachment-chip__name')?.textContent ?? '';
      const key: string = `${id}#${String(nth)}#${name}`;
      const box: PdfBox = this.boxes.get(key) ?? new PdfBox(id, name, this.pdfs);
      this.boxes.delete(key);
      kept.set(key, box);
      put(chip, box.element);
    }
    for (const gone of this.boxes.values()) {
      gone.destroy();
    }
    this.boxes = kept;
  }

  public destroy(): void {
    for (const box of this.boxes.values()) {
      box.destroy();
    }
    this.boxes.clear();
  }
}

function put(chip: HTMLAnchorElement, box: HTMLElement): void {
  const block: Element | null = chip.closest('p, li, td, th, blockquote');
  if (block === null) {
    chip.replaceWith(box);
  } else if (block.tagName !== 'P') {
    block.append(box);
  } else if (block.textContent.trim() === chip.textContent.trim() && block.children.length === 1) {
    block.replaceWith(box);
  } else {
    block.after(box);
  }
}
