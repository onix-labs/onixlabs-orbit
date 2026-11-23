import { clipboard } from 'electron';

import { ClipboardWriter } from './clipboard-writer';

/**
 * {@link ClipboardWriter} over Electron's clipboard.
 */
export class ElectronClipboardWriter extends ClipboardWriter {
  public writeText(text: string): void {
    void clipboard.writeText(text);
  }

  public async readText(): Promise<string> {
    return clipboard.readText();
  }
}
