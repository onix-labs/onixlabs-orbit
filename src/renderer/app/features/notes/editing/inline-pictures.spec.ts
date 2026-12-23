import { EditorSelection } from '@codemirror/state';
import type { AttachmentId } from '@shared/notes/attachment-id';
import { isAttachmentId } from '@shared/notes/is-attachment-id';
import { afterEach, describe, expect, it, vi } from 'vitest';

import type { FoundPicture } from './found-picture';
import { findPictures } from './inline-pictures';
import { MarkdownSurface } from './markdown-surface';
import type { NotePictures } from './note-pictures';
import type { SurfaceHandlers } from './surface-handlers';

function idOf(value: string): AttachmentId {
  if (!isAttachmentId(value)) {
    throw new Error(`Not an attachment id: ${value}`);
  }
  return value;
}

const chart: AttachmentId = idOf(`${'a'.repeat(64)}.png`);
const photo: AttachmentId = idOf(`${'b'.repeat(64)}.jpg`);
const chartUrl: string = 'data:image/png;base64,AAAA';
const loaded: NotePictures = {
  urls: new Map<AttachmentId, string>([[chart, chartUrl]]),
  missing: new Set<AttachmentId>(),
};

describe('inline pictures', (): void => {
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

  function open(text: string, pictures: NotePictures = loaded, livePreview: boolean = true): MarkdownSurface {
    const parent: HTMLDivElement = document.createElement('div');
    document.body.appendChild(parent);
    const surface: MarkdownSurface = new MarkdownSurface({
      parent,
      text,
      livePreview,
      placeholder: '',
      label: 'Note',
      handlers,
      pictures,
    });
    surfaces.push(surface);
    return surface;
  }

  function images(surface: MarkdownSurface): ReadonlyArray<string> {
    return [...surface.view.contentDOM.querySelectorAll('img.cm-lp-picture')].map(
      (image: Element): string => image.getAttribute('src') ?? '',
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

  it('shows a picture in place of its line while the caret is elsewhere', async (): Promise<void> => {
    const surface: MarkdownSurface = open(`# Trip\n\n![Chart](attachment:${chart})\n\nAfter`);

    // On a busy computer CodeMirror finishes reading the note a moment later, and draws it then.
    await vi.waitFor((): void => {
      expect(images(surface)).toEqual([chartUrl]);
    });
    expect(surface.view.contentDOM.querySelector('img.cm-lp-picture')?.getAttribute('alt')).toBe('Chart');
    expect(surface.view.contentDOM.textContent).not.toContain('attachment:');
  });

  it('shows the Markdown on the caret line, with the picture still below it', async (): Promise<void> => {
    const text: string = `# Trip\n\n![Chart](attachment:${chart})\n\nAfter`;
    const surface: MarkdownSurface = open(text);

    await focusOn(surface);
    surface.view.dispatch({ selection: EditorSelection.cursor(text.indexOf(')') + 1) });

    expect(surface.view.contentDOM.textContent).toContain(`![Chart](attachment:${chart})`);
    expect(images(surface)).toEqual([chartUrl]);
    expect(surface.text()).toBe(text);
  });

  it('shows the picture alone again when the editor loses focus, the caret still on its line', async (): Promise<void> => {
    const text: string = `# Trip\n\n![Chart](attachment:${chart})\n\nAfter`;
    const surface: MarkdownSurface = open(text);
    await focusOn(surface);
    surface.view.dispatch({ selection: EditorSelection.cursor(text.indexOf(')') + 1) });
    expect(surface.view.contentDOM.textContent).toContain('![Chart]');

    surface.view.contentDOM.blur();
    await settle();

    expect(surface.view.state.selection.main.head).toBe(text.indexOf(')') + 1);
    expect(surface.view.contentDOM.textContent).not.toContain('![Chart]');
    expect(images(surface)).toEqual([chartUrl]);
  });

  it('hides a picture Markdown in a line with other text, showing the picture below the line', (): void => {
    const surface: MarkdownSurface = open(`# Trip\n\nSee ![Chart](attachment:${chart}) here`);

    expect(surface.view.contentDOM.textContent).toContain('See  here');
    expect(surface.view.contentDOM.textContent).not.toContain('attachment:');
    expect(images(surface)).toEqual([chartUrl]);
  });

  it('draws a picture as it arrives, and a placeholder for one the notes do not have', (): void => {
    const surface: MarkdownSurface = open(`# Trip\n\n![Photo](attachment:${photo})\n`);
    expect(surface.view.contentDOM.querySelector('.cm-lp-picture-loading')).not.toBeNull();

    surface.setPictures({ urls: new Map<AttachmentId, string>(), missing: new Set<AttachmentId>([photo]) });
    expect(surface.view.contentDOM.querySelector('.cm-lp-picture-missing')?.textContent).toBe(
      'Picture not found: Photo',
    );

    surface.setPictures({
      urls: new Map<AttachmentId, string>([[photo, 'data:image/jpeg;base64,BBBB']]),
      missing: new Set<AttachmentId>(),
    });
    expect(images(surface)).toEqual(['data:image/jpeg;base64,BBBB']);
  });

  it('leaves pictures from the internet as Markdown, never fetching them', (): void => {
    const surface: MarkdownSurface = open('# Trip\n\n![Pixel](https://tracker.example/pixel.gif)\n');

    expect(surface.view.contentDOM.querySelector('.cm-lp-pictures')).toBeNull();
    expect(surface.view.contentDOM.textContent).toContain('https://tracker.example/pixel.gif');
  });

  it('shows no pictures with live preview off, and draws them again when it comes back on', (): void => {
    const surface: MarkdownSurface = open(`# Trip\n\n![Chart](attachment:${chart})\n`, loaded, false);
    expect(images(surface)).toEqual([]);

    surface.setLivePreview(true);

    expect(images(surface)).toEqual([chartUrl]);
  });

  it('finds pictures outside code and tables, with their description and address', (): void => {
    const surface: MarkdownSurface = open(
      [
        '![One](attachment:one.png) and ![Two](<attachment:two.png> "Title")',
        '',
        '```',
        '![Code](attachment:code.png)',
        '```',
        '',
        '`![Inline](attachment:inline.png)`',
        '',
        '| a | b |',
        '| --- | --- |',
        '| ![Cell](attachment:cell.png) | x |',
        '',
        '![Reference][ref]',
      ].join('\n'),
      loaded,
      false,
    );

    const found: ReadonlyArray<FoundPicture> = findPictures(surface.view.state);

    expect(found.map((picture: FoundPicture): string => `${picture.alt}=${picture.source}`)).toEqual([
      'One=attachment:one.png',
      'Two=attachment:two.png',
    ]);
  });

  it('stays quick while typing in a note with hundreds of pictures', async (): Promise<void> => {
    const text: string = Array.from(
      { length: 600 },
      (_unused: unknown, index: number): string =>
        `## Picture ${String(index)}\n\nSome words about it.\n\n![Chart ${String(index)}](attachment:${chart})\n`,
    ).join('\n');
    const surface: MarkdownSurface = open(text);
    await focusOn(surface);
    surface.view.dispatch({ selection: EditorSelection.cursor(Math.floor(text.length / 2)) });
    const timings: Array<number> = [];
    for (let index: number = 0; index < 100; index++) {
      const started: number = performance.now();
      const { head } = surface.view.state.selection.main;
      surface.view.dispatch({
        changes: { from: head, insert: 'x' },
        selection: EditorSelection.cursor(head + 1),
        userEvent: 'input.type',
      });
      timings.push(performance.now() - started);
    }
    timings.sort((a: number, b: number): number => a - b);
    const median: number = timings[Math.floor(timings.length / 2)] ?? 0;

    expect(median).toBeLessThan(16);
    // Only the pictures in view are drawn.
    expect(images(surface).length).toBeLessThan(600);
  });
});
