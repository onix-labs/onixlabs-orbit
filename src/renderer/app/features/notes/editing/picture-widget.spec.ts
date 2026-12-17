import { EditorView } from '@codemirror/view';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { PictureStatus } from './picture-status';
import { fitPicture, pictureMaxHeight, PictureWidget } from './picture-widget';
import type { ShownPicture } from './shown-picture';

const hostile: string = '<img src=x onerror="window.hacked = true"><script>window.hacked = true</script>';

function picture(status: PictureStatus, alt: string = 'Chart', url?: string): ShownPicture {
  return { source: `attachment:${status}`, alt, status, url };
}

describe('PictureWidget', (): void => {
  let view: EditorView;

  beforeEach((): void => {
    view = new EditorView({ doc: 'text', parent: document.body });
  });

  afterEach((): void => {
    view.destroy();
  });

  it('draws a picture that has arrived, its description as alt text', (): void => {
    const element: HTMLElement = new PictureWidget([
      picture(PictureStatus.Ready, hostile, 'data:image/png;base64,AAAA'),
    ]).toDOM(view);
    const image: HTMLImageElement | null = element.querySelector('img');
    expect(image?.getAttribute('src')).toBe('data:image/png;base64,AAAA');
    expect(image?.alt).toBe(hostile);
    expect(element.querySelectorAll('img, script')).toHaveLength(1);
    expect(Reflect.get(window, 'hacked')).toBeUndefined();
  });

  it('keeps room for a picture on its way, and says plainly when one is missing', (): void => {
    const element: HTMLElement = new PictureWidget([
      picture(PictureStatus.Loading),
      picture(PictureStatus.Missing, hostile),
    ]).toDOM(view);
    expect(element.querySelector('.cm-lp-picture-loading')?.getAttribute('aria-label')).toBe('Chart (loading)');
    expect(element.querySelector('.cm-lp-picture-missing')?.textContent).toBe(`Picture not found: ${hostile}`);
    expect(element.querySelector('img, script')).toBeNull();
  });

  it('draws again only when what it shows changes', (): void => {
    const loading: PictureWidget = new PictureWidget([picture(PictureStatus.Loading)]);
    expect(loading.eq(new PictureWidget([picture(PictureStatus.Loading)]))).toBe(true);
    expect(loading.eq(new PictureWidget([picture(PictureStatus.Loading, 'Other')]))).toBe(false);
    expect(loading.eq(new PictureWidget([{ ...picture(PictureStatus.Loading), status: PictureStatus.Missing }]))).toBe(
      false,
    );
    expect(loading.eq(new PictureWidget([picture(PictureStatus.Loading), picture(PictureStatus.Loading)]))).toBe(false);
  });

  it('uses a picture own size, once seen, to keep its room', (): void => {
    const widget: PictureWidget = new PictureWidget([
      { source: 'attachment:sized', alt: '', status: PictureStatus.Ready, url: 'data:image/png;base64,AAAA' },
    ]);
    PictureWidget.rememberSize('attachment:sized', { width: 400, height: 200 });
    expect(widget.estimatedHeight).toBe(200);
    const image: HTMLImageElement | null = widget.toDOM(view).querySelector('img');
    expect(image?.width).toBe(400);
    expect(image?.height).toBe(200);
  });

  it('caps a tall picture at the most it is drawn, keeping its shape, and never enlarges a small one', (): void => {
    expect(fitPicture({ width: 1000, height: pictureMaxHeight * 2 })).toEqual({ width: 500, height: pictureMaxHeight });
    expect(fitPicture({ width: 40, height: 30 })).toEqual({ width: 40, height: 30 });
    expect(fitPicture({ width: 0, height: 0 })).toEqual({ width: 0, height: 0 });
  });
});
