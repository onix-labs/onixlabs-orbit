import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { PreviewPdfs } from './preview-pdfs';
import { RecordingPdfs } from './testing/recording-pdfs';

const plan: string = `${'a'.repeat(64)}.pdf`;
const notes: string = `${'b'.repeat(64)}.txt`;

function chip(id: string, name: string): string {
  return (
    `<a class="attachment-chip attachment-chip--pdf" href="#" data-attachment-file="${id}">` +
    `<span class="attachment-chip__name">${name}</span><span class="attachment-chip__size">2 KB</span></a>`
  );
}

describe('PreviewPdfs', (): void => {
  let root: HTMLDivElement;
  let pdfs: RecordingPdfs;
  let preview: PreviewPdfs;

  function boxes(): ReadonlyArray<HTMLElement> {
    return Array.from(root.querySelectorAll<HTMLElement>('[data-testid="note-pdf"]'));
  }

  beforeEach((): void => {
    root = document.createElement('div');
    document.body.appendChild(root);
    pdfs = new RecordingPdfs();
    preview = new PreviewPdfs(pdfs);
  });

  afterEach((): void => {
    preview.destroy();
    root.remove();
  });

  it('draws a PDF in place of a paragraph that holds only its chip', (): void => {
    root.innerHTML = `<h1>Trip</h1><p>${chip(plan, 'Plan.pdf')}</p><p>After</p>`;

    preview.place(root);

    expect(Array.from(root.children).map((child: Element): string => child.tagName)).toEqual(['H1', 'DIV', 'P']);
    expect(boxes()[0]?.dataset['pdfAttachment']).toBe(plan);
    expect(root.querySelector('a.attachment-chip')).toBeNull();
  });

  it('keeps a chip among other text, and draws the PDF after its paragraph', (): void => {
    root.innerHTML = `<p>See ${chip(plan, 'Plan.pdf')} first.</p>`;

    preview.place(root);

    expect(root.querySelector('p a.attachment-chip')).not.toBeNull();
    expect(root.children[1]?.getAttribute('data-testid')).toBe('note-pdf');
  });

  it('leaves other files as chips', (): void => {
    root.innerHTML = `<p>${chip(notes, 'Notes.txt')}</p>`;

    preview.place(root);

    expect(boxes()).toHaveLength(0);
    expect(root.querySelector('a.attachment-chip')).not.toBeNull();
  });

  it('gives a PDF its same box back as the note is rendered again, and lets go of one removed', (): void => {
    root.innerHTML = `<p>${chip(plan, 'Plan.pdf')}</p>`;
    preview.place(root);
    const first: HTMLElement | undefined = boxes()[0];

    root.innerHTML = `<p>Edited</p><p>${chip(plan, 'Plan.pdf')}</p>`;
    preview.place(root);
    expect(boxes()[0]).toBe(first);

    root.innerHTML = '<p>Edited</p>';
    preview.place(root);
    expect(boxes()).toHaveLength(0);
  });

  it('shows the same PDF twice when the note links it twice', (): void => {
    root.innerHTML = `<p>${chip(plan, 'Plan.pdf')}</p><p>${chip(plan, 'Plan.pdf')}</p>`;

    preview.place(root);

    expect(boxes()).toHaveLength(2);
    expect(boxes()[0]).not.toBe(boxes()[1]);
  });
});
