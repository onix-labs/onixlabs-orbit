import { EditorSelection } from '@codemirror/state';
import { type EditorView, WidgetType } from '@codemirror/view';

import type { NotePdfs } from '../pdfs/note-pdfs';
import { PdfBox } from '../pdfs/pdf-box';
import type { FoundPdf } from './found-pdf';

/** The space between two PDFs on one line, and above and below them (as `.cm-lp-pdfs` draws it). */
const gap: number = 8;

/**
 * The PDFs linked on one line, each drawn as a {@link PdfBox} below the line (or in its place,
 * while the caret is elsewhere and the line holds nothing else). Pressing on a PDF's bar puts the
 * caret at the end of its line, which shows the Markdown again; its pages scroll, and "Open full
 * size" opens Orbit's PDF window, without the editor taking the events.
 */
export class PdfWidget extends WidgetType {
  private static readonly boxes: WeakMap<HTMLElement, ReadonlyArray<PdfBox>> = new WeakMap<
    HTMLElement,
    ReadonlyArray<PdfBox>
  >();

  public constructor(
    private readonly found: ReadonlyArray<FoundPdf>,
    private readonly pdfs: NotePdfs,
  ) {
    super();
  }

  public override get estimatedHeight(): number {
    return this.found.length * (PdfBox.estimatedHeight + gap) + gap;
  }

  public override eq(other: PdfWidget): boolean {
    return (
      other.pdfs === this.pdfs &&
      other.found.length === this.found.length &&
      other.found.every((pdf: FoundPdf, index: number): boolean => {
        const mine: FoundPdf | undefined = this.found[index];
        return mine?.id === pdf.id && mine.name === pdf.name;
      })
    );
  }

  public toDOM(view: EditorView): HTMLElement {
    const wrapper: HTMLDivElement = document.createElement('div');
    wrapper.className = 'cm-lp-pdfs';
    const boxes: ReadonlyArray<PdfBox> = this.found.map(
      (pdf: FoundPdf): PdfBox =>
        new PdfBox(pdf.id, pdf.name, this.pdfs, (): void => {
          view.requestMeasure();
        }),
    );
    wrapper.append(...boxes.map((box: PdfBox): HTMLElement => box.element));
    PdfWidget.boxes.set(wrapper, boxes);
    wrapper.addEventListener('mousedown', (event: MouseEvent): void => {
      const target: EventTarget | null = event.target;
      if (!(target instanceof Element) || target.closest('button, .note-pdf__pages') !== null) {
        return;
      }
      event.preventDefault();
      const line: { readonly to: number } = view.state.doc.lineAt(view.posAtDOM(wrapper));
      view.dispatch({ selection: EditorSelection.cursor(line.to), scrollIntoView: true });
      view.focus();
    });
    return wrapper;
  }

  public override destroy(dom: HTMLElement): void {
    for (const box of PdfWidget.boxes.get(dom) ?? []) {
      box.destroy();
    }
    PdfWidget.boxes.delete(dom);
  }

  public override ignoreEvent(): boolean {
    return true;
  }
}
