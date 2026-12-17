import { EditorSelection } from '@codemirror/state';
import { type EditorView, WidgetType } from '@codemirror/view';

import { PictureStatus } from './picture-status';
import type { PictureSize } from './picture-size';
import type { ShownPicture } from './shown-picture';

/** The tallest a picture is drawn, in pixels; wider than the editor, it shrinks to fit as well. */
export const pictureMaxHeight: number = 384;
/** The room kept for a picture still on its way (10rem, as `.cm-lp-picture-loading` draws it). */
const loadingHeight: number = 160;
/** The height of the line saying a picture is missing. */
const missingHeight: number = 32;

/**
 * The size a picture is drawn at: its own, shrunk to {@link pictureMaxHeight} keeping its shape.
 * The editor's width then shrinks it further, still keeping its shape.
 * @param natural The picture's own size.
 * @returns Returns the size to draw it at.
 */
export function fitPicture(natural: PictureSize): PictureSize {
  if (natural.width <= 0 || natural.height <= 0) {
    return { width: 0, height: 0 };
  }
  const scale: number = Math.min(1, pictureMaxHeight / natural.height);
  return { width: Math.round(natural.width * scale), height: Math.round(natural.height * scale) };
}

/**
 * The pictures on one line, drawn below it (or in its place, while the caret is elsewhere and the
 * line holds nothing else). The DOM is built with createElement; the description from the note
 * only ever becomes `alt` text or `textContent`. Clicking a picture puts the caret at the end of
 * its line, which shows the Markdown again.
 */
export class PictureWidget extends WidgetType {
  /** Each picture's own size once seen, so a picture drawn again takes its room at once. */
  private static readonly sizes: Map<string, PictureSize> = new Map<string, PictureSize>();

  public constructor(private readonly pictures: ReadonlyArray<ShownPicture>) {
    super();
  }

  public override get estimatedHeight(): number {
    return this.pictures.reduce((total: number, picture: ShownPicture): number => total + heightOf(picture), 0);
  }

  public override eq(other: PictureWidget): boolean {
    return (
      other.pictures.length === this.pictures.length &&
      other.pictures.every((picture: ShownPicture, index: number): boolean => {
        const mine: ShownPicture | undefined = this.pictures[index];
        return (
          mine?.source === picture.source &&
          mine.alt === picture.alt &&
          mine.status === picture.status &&
          mine.url === picture.url
        );
      })
    );
  }

  public toDOM(view: EditorView): HTMLElement {
    const wrapper: HTMLDivElement = document.createElement('div');
    wrapper.className = 'cm-lp-pictures';
    for (const picture of this.pictures) {
      wrapper.appendChild(drawPicture(picture, view));
    }
    wrapper.addEventListener('mousedown', (event: MouseEvent): void => {
      event.preventDefault();
      const line: { readonly to: number } = view.state.doc.lineAt(view.posAtDOM(wrapper));
      view.dispatch({ selection: EditorSelection.cursor(line.to), scrollIntoView: true });
      view.focus();
    });
    return wrapper;
  }

  public override ignoreEvent(): boolean {
    return true;
  }

  /**
   * A picture's own size, once it has been drawn.
   * @param source The address as written in the Markdown.
   * @returns Returns the size, or `undefined` before it has been drawn.
   */
  public static sizeOf(source: string): PictureSize | undefined {
    return PictureWidget.sizes.get(source);
  }

  /**
   * Remembers a picture's own size.
   * @param source The address as written in the Markdown.
   * @param size The size.
   */
  public static rememberSize(source: string, size: PictureSize): void {
    PictureWidget.sizes.set(source, size);
  }
}

function heightOf(picture: ShownPicture): number {
  switch (picture.status) {
    case PictureStatus.Ready: {
      const size: PictureSize | undefined = PictureWidget.sizeOf(picture.source);
      return size === undefined ? loadingHeight : fitPicture(size).height;
    }
    case PictureStatus.Loading:
      return loadingHeight;
    case PictureStatus.Missing:
      return missingHeight;
  }
}

function drawPicture(picture: ShownPicture, view: EditorView): HTMLElement {
  if (picture.status === PictureStatus.Missing || picture.url === undefined) {
    return picture.status === PictureStatus.Loading ? drawLoading(picture) : drawMissing(picture);
  }
  const image: HTMLImageElement = document.createElement('img');
  image.className = 'cm-lp-picture';
  image.alt = picture.alt;
  image.draggable = false;
  const known: PictureSize | undefined = PictureWidget.sizeOf(picture.source);
  if (known !== undefined) {
    setSize(image, fitPicture(known));
  }
  image.addEventListener('load', (): void => {
    const natural: PictureSize = { width: image.naturalWidth, height: image.naturalHeight };
    PictureWidget.rememberSize(picture.source, natural);
    setSize(image, fitPicture(natural));
    if (known === undefined) {
      view.requestMeasure();
    }
  });
  image.addEventListener('error', (): void => {
    image.replaceWith(drawMissing(picture));
    view.requestMeasure();
  });
  image.src = picture.url;
  return image;
}

function setSize(image: HTMLImageElement, size: PictureSize): void {
  if (size.width > 0 && size.height > 0) {
    image.width = size.width;
    image.height = size.height;
  }
}

function drawLoading(picture: ShownPicture): HTMLElement {
  const box: HTMLSpanElement = document.createElement('span');
  box.className = 'cm-lp-picture-loading';
  box.setAttribute('role', 'img');
  box.setAttribute('aria-label', picture.alt === '' ? 'Picture loading' : `${picture.alt} (loading)`);
  return box;
}

function drawMissing(picture: ShownPicture): HTMLElement {
  const missing: HTMLSpanElement = document.createElement('span');
  missing.className = 'cm-lp-picture-missing';
  missing.setAttribute('role', 'img');
  missing.textContent = picture.alt === '' ? 'Picture not found' : `Picture not found: ${picture.alt}`;
  return missing;
}
