import { NotePrinter } from '../printing/note-printer';

/**
 * A printer that remembers the pages it was given and makes a "PDF" of their text.
 */
export class FakeNotePrinter extends NotePrinter {
  public readonly printed: Array<string> = [];
  public readonly laidOut: Array<string> = [];

  public async print(html: string): Promise<void> {
    this.printed.push(html);
    await Promise.resolve();
  }

  public async toPdf(html: string): Promise<Uint8Array> {
    this.laidOut.push(html);
    return Promise.resolve(new TextEncoder().encode(`%PDF-fake\n${html}`));
  }
}
