import { EditorSelection } from '@codemirror/state';
import type { AttachmentId } from '@shared/notes/attachment-id';
import { isAttachmentId } from '@shared/notes/is-attachment-id';
import { afterEach, describe, expect, it, vi } from 'vitest';

import type { NotePdfs } from '../pdfs/note-pdfs';
import { RecordingPdfs } from '../pdfs/testing/recording-pdfs';
import type { FoundPdf } from './found-pdf';
import { findPdfs } from './inline-pdfs';
import { MarkdownSurface } from './markdown-surface';
import type { SurfaceHandlers } from './surface-handlers';

function idOf(value: string): AttachmentId {
  if (!isAttachmentId(value)) {
    throw new Error(`Not an attachment id: ${value}`);
  }
  return value;
}

const plan: AttachmentId = idOf(`${'a'.repeat(64)}.pdf`);
const budget: AttachmentId = idOf(`${'b'.repeat(64)}.pdf`);
const minutes: AttachmentId = idOf(`${'c'.repeat(64)}.txt`);

describe('inline PDFs', (): void => {
  const surfaces: Array<MarkdownSurface> = [];

  const handlers: SurfaceHandlers = {
    changed: (): void => undefined,
    caretMoved: (): void => undefined,
    keydown: (): boolean => false,
    paste: (): boolean => false,
    drop: (): boolean => false,
    blurred: (): void => undefined,
    linkOpened: (): void => undefined,
  };

  function open(text: string, pdfs: NotePdfs | false = new RecordingPdfs()): MarkdownSurface {
    const parent: HTMLDivElement = document.createElement('div');
    document.body.appendChild(parent);
    const surface: MarkdownSurface = new MarkdownSurface({
      parent,
      text,
      livePreview: true,
      placeholder: '',
      label: 'Note',
      handlers,
      ...(pdfs === false ? {} : { pdfs }),
    });
    surfaces.push(surface);
    return surface;
  }

  function shown(surface: MarkdownSurface): ReadonlyArray<string> {
    return [...surface.view.dom.querySelectorAll<HTMLElement>('[data-testid="note-pdf"]')].map(
      (box: HTMLElement): string => box.querySelector('.note-pdf__name')?.textContent ?? '',
    );
  }

  /**
   * Focuses the editor as a person would, and waits for CodeMirror to tell the state (it does so
   * a moment later). jsdom never reports the document as focused, so it is told to.
   */
  async function focusOn(surface: MarkdownSurface): Promise<void> {
    vi.spyOn(document, 'hasFocus').mockReturnValue(true);
    surface.focus();
    await settle();
  }

  async function settle(): Promise<void> {
    await new Promise<void>((resolve: () => void): void => {
      setTimeout(resolve, 20);
    });
  }

  afterEach((): void => {
    vi.restoreAllMocks();
    for (const surface of surfaces.splice(0)) {
      surface.view.dom.parentElement?.remove();
      surface.destroy();
    }
  });

  it('finds links to the note’s PDFs, but not pictures, other files, code or tables', (): void => {
    const surface: MarkdownSurface = open(
      [
        `[Plan.pdf](attachment:${plan}) and [Budget](<attachment:${budget}>)`,
        `[Minutes](attachment:${minutes}) ![Not a PDF](attachment:${plan})`,
        `\`[Code](attachment:${plan})\``,
        '',
        '| File |',
        '| --- |',
        `| [Plan.pdf](attachment:${plan}) |`,
      ].join('\n'),
    );

    const found: ReadonlyArray<FoundPdf> = findPdfs(surface.view.state);

    expect(found.map((pdf: FoundPdf): string => `${pdf.name}:${pdf.id}`)).toEqual([
      `Plan.pdf:${plan}`,
      `Budget:${budget}`,
    ]);
  });

  it('draws a PDF in place of a line that holds only its link, while the caret is elsewhere', (): void => {
    const surface: MarkdownSurface = open(`# Trip\n\n[Plan.pdf](attachment:${plan})\n\nAfter`);

    expect(shown(surface)).toEqual(['Plan.pdf']);
    expect(surface.view.contentDOM.textContent).not.toContain('attachment:');
  });

  it('keeps the Markdown on the caret’s line, with the PDF still below it', async (): Promise<void> => {
    const text: string = `# Trip\n\n[Plan.pdf](attachment:${plan})\n\nAfter`;
    const surface: MarkdownSurface = open(text);

    await focusOn(surface);
    surface.view.dispatch({ selection: EditorSelection.cursor(text.indexOf('](') - 1) });

    const lines: ReadonlyArray<string> = [...surface.view.contentDOM.querySelectorAll('.cm-line')].map(
      (line: Element): string => line.textContent,
    );
    expect(lines).toContain(`[Plan.pdf](attachment:${plan})`);
    expect(shown(surface)).toEqual(['Plan.pdf']);
  });

  it('draws the PDFs of a line with other text below it', (): void => {
    const surface: MarkdownSurface = open(`See [Plan.pdf](attachment:${plan}) and [Budget](attachment:${budget}).`);

    expect(shown(surface)).toEqual(['Plan.pdf', 'Budget']);
    expect(surface.view.contentDOM.textContent).toContain('See ');
  });

  it('leaves PDF links as links when it has nowhere to read PDFs from', (): void => {
    const surface: MarkdownSurface = open(`[Plan.pdf](attachment:${plan})`, false);

    expect(shown(surface)).toEqual([]);
  });

  it('keeps the same box as the caret moves, and lets go of the PDF when the link is deleted', (): void => {
    const pdfs: RecordingPdfs = new RecordingPdfs();
    const text: string = `[Plan.pdf](attachment:${plan}) here\n\nAfter`;
    const surface: MarkdownSurface = open(text, pdfs);
    const box: Element | null = surface.view.dom.querySelector('[data-testid="note-pdf"]');

    surface.view.dispatch({ selection: EditorSelection.cursor(text.length) });
    expect(surface.view.dom.querySelector('[data-testid="note-pdf"]')).toBe(box);

    surface.view.dispatch({ changes: { from: 0, to: text.indexOf(' here') } });
    expect(shown(surface)).toEqual([]);
  });
});
