import { ChangeDetectionStrategy, Component, type OnInit, signal, type WritableSignal } from '@angular/core';
import { Select } from '@pebble/components/select/select';
import type { SelectOption } from '@pebble/components/select/select-option';
import type { BrowserPreferences } from '@shared/browser/browser-preferences';
import { PdfHandling } from '@shared/browser/pdf-handling';

import { OrbitBridge } from '../../../../core/platform/orbit-bridge';

const pdfOptions: ReadonlyArray<SelectOption> = [
  { value: PdfHandling.Open, label: 'Open in Orbit' },
  { value: PdfHandling.Download, label: 'Download' },
];

function isPdfHandling(value: string): value is PdfHandling {
  return Object.values<string>(PdfHandling).includes(value);
}

/**
 * What a PDF link does in the browser: open in the tab (with zoom, pages, print and download), or
 * download like any other file. The browser keeps the choice; every window follows it at once.
 */
@Component({
  selector: 'app-pdf-settings',
  imports: [Select],
  templateUrl: './pdf-settings.html',
  styleUrl: './pdf-settings.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PdfSettings implements OnInit {
  protected readonly options: ReadonlyArray<SelectOption> = pdfOptions;
  protected readonly pdfs: WritableSignal<PdfHandling> = signal<PdfHandling>(PdfHandling.Open);

  public constructor(private readonly bridge: OrbitBridge) {}

  public ngOnInit(): void {
    void this.load();
  }

  protected async choose(value: string): Promise<void> {
    if (!isPdfHandling(value)) {
      return;
    }
    this.pdfs.set(value);
    const preferences: BrowserPreferences = await this.bridge.browser.getPreferences();
    this.pdfs.set((await this.bridge.browser.updatePreferences({ ...preferences, pdfs: value })).pdfs);
  }

  private async load(): Promise<void> {
    this.pdfs.set((await this.bridge.browser.getPreferences()).pdfs);
  }
}
