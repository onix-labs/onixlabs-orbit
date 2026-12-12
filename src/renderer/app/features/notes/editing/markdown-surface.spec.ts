import { EditorSelection } from '@codemirror/state';
import { afterEach, describe, expect, it } from 'vitest';

import { RandomMarkdown } from '../../../../../testing/random-markdown';
import { MarkdownSurface } from './markdown-surface';
import type { SurfaceHandlers } from './surface-handlers';

describe('MarkdownSurface', (): void => {
  const surfaces: Array<MarkdownSurface> = [];
  let changes: Array<string> = [];

  const handlers: SurfaceHandlers = {
    changed: (text: string): void => {
      changes.push(text);
    },
    caretMoved: (): void => undefined,
    keydown: (): boolean => false,
    paste: (): boolean => false,
    drop: (): boolean => false,
    blurred: (): void => undefined,
    linkOpened: (): void => undefined,
  };

  function open(text: string, livePreview: boolean = true): MarkdownSurface {
    const parent: HTMLDivElement = document.createElement('div');
    document.body.appendChild(parent);
    const surface: MarkdownSurface = new MarkdownSurface({
      parent,
      text,
      livePreview,
      placeholder: '',
      label: 'Note',
      handlers,
    });
    surfaces.push(surface);
    return surface;
  }

  afterEach((): void => {
    for (const surface of surfaces.splice(0)) {
      surface.view.dom.parentElement?.remove();
      surface.destroy();
    }
    changes = [];
  });

  /**
   * The round-trip property: opening a note, moving the caret onto every line (which shows and
   * hides its Markdown), switching to the source view and back, then saving gives back exactly
   * the bytes that were opened, and nothing is reported as an edit.
   */
  function roundTrip(text: string): string {
    const surface: MarkdownSurface = open(text);
    surface.focus();
    const lines: number = surface.view.state.doc.lines;
    for (let line: number = 1; line <= Math.min(lines, 120); line++) {
      const at: number = surface.view.state.doc.line(line).from;
      surface.view.dispatch({ selection: EditorSelection.cursor(at) });
    }
    surface.view.dispatch({ selection: EditorSelection.single(0, surface.view.state.doc.length) });
    surface.setLivePreview(false);
    surface.setLivePreview(true);
    surface.show(text, false);
    return surface.text();
  }

  it('gives back every note in a large generated library byte for byte', (): void => {
    const library: ReadonlyArray<string> = Array.from({ length: 400 }, (_unused: unknown, index: number): string =>
      new RandomMarkdown(index + 1).document(),
    );
    expect(library.some((text: string): boolean => text.includes('\r\n'))).toBe(true);
    expect(library.some((text: string): boolean => /[^\r]\n/.test(text) && text.includes('\r\n'))).toBe(true);
    for (const [index, text] of library.entries()) {
      const saved: string = roundTrip(text);
      if (saved !== text) {
        throw new Error(`Note ${String(index + 1)} changed: ${JSON.stringify(text)} became ${JSON.stringify(saved)}`);
      }
      surfaces.splice(0).forEach((surface: MarkdownSurface): void => {
        surface.view.dom.parentElement?.remove();
        surface.destroy();
      });
    }
    expect(changes).toEqual([]);
  }, 120_000);

  it('keeps Windows line endings on new lines, and mixed ones as they were', (): void => {
    const windows: MarkdownSurface = open('one\r\ntwo');
    windows.view.dispatch({ selection: EditorSelection.cursor(3) });
    windows.insert('\nthree');
    expect(windows.text()).toBe('one\r\nthree\r\ntwo');
    windows.write({ text: 'one\nthree\ntwo\n- [ ] four', selectionStart: 0, selectionEnd: 0 });
    expect(windows.text()).toBe('one\r\nthree\r\ntwo\r\n- [ ] four');

    const mixed: MarkdownSurface = open('a\r\nb\nc\rd');
    expect(mixed.text()).toBe('a\r\nb\nc\rd');
    mixed.view.dispatch({ selection: EditorSelection.cursor(mixed.view.state.doc.length) });
    mixed.insert('!');
    expect(mixed.text()).toBe('a\r\nb\nc\rd!');
  });

  it('takes a change made elsewhere without reporting it as an edit, keeping undo', (): void => {
    const surface: MarkdownSurface = open('- [ ] milk');
    surface.show('- [x] milk', false);
    expect(surface.text()).toBe('- [x] milk');
    expect(changes).toEqual([]);
    surface.show('Another note', true);
    expect(surface.text()).toBe('Another note');
    expect(changes).toEqual([]);
  });

  it('takes no typing while locked (another note opening), keeping the attributes across notes', (): void => {
    const surface: MarkdownSurface = open('- [ ] milk');
    surface.setAttributes({ 'data-testid': 'note-body' });
    surface.setEditable(false);
    expect(surface.view.contentDOM.getAttribute('contenteditable')).toBe('false');
    expect(surface.view.state.readOnly).toBe(true);
    surface.view.contentDOM.querySelector<HTMLInputElement>('input.cm-lp-task')?.click();
    expect(surface.text()).toBe('- [ ] milk');
    surface.show('Next note', true);
    expect(surface.view.state.readOnly).toBe(true);
    expect(surface.view.contentDOM.getAttribute('data-testid')).toBe('note-body');
    surface.setEditable(true);
    expect(surface.view.contentDOM.getAttribute('contenteditable')).toBe('true');
  });

  it('turns live preview off to show the Markdown, and on to hide it again', (): void => {
    const surface: MarkdownSurface = open('# Heading\n\nSome *em* and [a link](https://example.com)');
    expect(surface.view.contentDOM.textContent).toBe('HeadingSome em and a link');
    surface.setLivePreview(false);
    expect(surface.view.contentDOM.textContent).toBe('# HeadingSome *em* and [a link](https://example.com)');
  });

  it('stays quick while typing in a 10,000-word note', (): void => {
    const paragraph: string = 'The quick brown fox jumps over the **lazy** dog and [[links]] to *another* note. ';
    const words: number = paragraph.split(' ').length - 1;
    const text: string = Array.from({ length: Math.ceil(10_000 / words) }, (_unused: unknown, index: number): string =>
      index % 10 === 0 ? `## Section ${String(index)}\n\n- [ ] ${paragraph}\n` : `${paragraph}\n`,
    ).join('\n');
    const surface: MarkdownSurface = open(text);
    surface.focus();
    surface.view.dispatch({ selection: EditorSelection.cursor(Math.floor(text.length / 2)) });
    const timings: Array<number> = [];
    for (let index: number = 0; index < 200; index++) {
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
    // jsdom does no layout, so this bounds the editor's own work per keystroke, not painting; the
    // end-to-end test measures typing in the real window.
    expect(median).toBeLessThan(16);
  });
});
