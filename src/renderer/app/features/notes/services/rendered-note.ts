import type { SafeHtml } from '@angular/platform-browser';

/**
 * A note ready for the preview, and how many pictures from the internet it held back.
 */
export interface RenderedNote {
  readonly html: SafeHtml;
  readonly blockedImages: number;
}
