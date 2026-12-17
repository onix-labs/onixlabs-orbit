import type { PdfDocument } from '../pdf-document';
import type { PdfPageSize } from '../pdf-page-size';

/** A PDF of plain letter-sized pages that records what was drawn, for tests. */
export class FakePdfDocument implements PdfDocument {
  /** Each page drawn, in order. */
  public readonly drawn: Array<number> = [];
  public isDestroyed: boolean = false;

  public constructor(public readonly pageCount: number) {}

  public async pageSize(_page: number): Promise<PdfPageSize> {
    return Promise.resolve({ width: 612, height: 792 });
  }

  public async drawPage(page: number, canvas: HTMLCanvasElement, width: number): Promise<void> {
    this.drawn.push(page);
    canvas.width = width;
    canvas.height = Math.round((width * 792) / 612);
    return Promise.resolve();
  }

  public async destroy(): Promise<void> {
    this.isDestroyed = true;
    return Promise.resolve();
  }
}
