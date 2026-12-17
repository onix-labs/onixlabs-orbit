import {
  ChangeDetectionStrategy,
  Component,
  effect,
  ElementRef,
  input,
  type InputSignal,
  type OnDestroy,
  untracked,
  ViewEncapsulation,
} from '@angular/core';

import { MarkdownSurface } from '../../editing/markdown-surface';
import type { NotePictures } from '../../editing/note-pictures';
import type { SurfaceHandlers } from '../../editing/surface-handlers';
import { PdfLibrary } from '../../pdfs/pdf-library';
import { AttachmentImages } from '../../services/attachment-images';

/**
 * Where the note's Markdown is written: the live-preview editor (see {@link MarkdownSurface}), or
 * with `livePreview` off, the plain source. Not encapsulated: the editor builds its own elements,
 * so its styles are scoped by the `.markdown-source` class instead.
 */
@Component({
  selector: 'app-markdown-source',
  templateUrl: './markdown-source.html',
  styleUrl: './markdown-source.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  host: {
    class: 'markdown-source',
    '[class.markdown-source--live]': 'livePreview()',
  },
})
export class MarkdownSource implements OnDestroy {
  /** The note's Markdown. Changes made here come back through `handlers.changed`. */
  public readonly text: InputSignal<string> = input.required<string>();
  /** Which note it is: a different one starts a fresh undo history. */
  public readonly documentId: InputSignal<string> = input.required<string>();
  public readonly livePreview: InputSignal<boolean> = input<boolean>(true);
  /** Whether the text takes typing; off while another note is on its way in. */
  public readonly editable: InputSignal<boolean> = input<boolean>(true);
  public readonly label: InputSignal<string> = input<string>('Note');
  public readonly placeholder: InputSignal<string> = input<string>('');
  /** Attributes for the editable element, such as ARIA for suggestions shown beside it. */
  public readonly contentAttributes: InputSignal<Readonly<Record<string, string>>> = input<
    Readonly<Record<string, string>>
  >({});
  public readonly handlers: InputSignal<SurfaceHandlers> = input.required<SurfaceHandlers>();

  private surface: MarkdownSurface | undefined = undefined;
  private shownId: string | undefined = undefined;

  public constructor(host: ElementRef<HTMLElement>, images: AttachmentImages, pdfs: PdfLibrary) {
    effect((): void => {
      const text: string = this.text();
      const id: string = this.documentId();
      untracked((): void => {
        if (this.surface === undefined) {
          this.surface = new MarkdownSurface({
            parent: host.nativeElement,
            text,
            livePreview: this.livePreview(),
            placeholder: this.placeholder(),
            label: this.label(),
            handlers: this.handlers(),
            pictures: images.pictures(),
            pdfs,
          });
        } else {
          this.surface.show(text, id !== this.shownId);
        }
        this.shownId = id;
      });
    });
    effect((): void => {
      this.surface?.setLivePreview(this.livePreview());
    });
    // The pictures the note shows in place: fetched as they appear in the text, drawn as they arrive.
    effect((): void => {
      void images.loadFor(this.text());
    });
    effect((): void => {
      const pictures: NotePictures = images.pictures();
      untracked((): void => {
        this.surface?.setPictures(pictures);
      });
    });
    effect((): void => {
      const isEditable: boolean = this.editable();
      untracked((): void => {
        this.surface?.setEditable(isEditable);
      });
    });
    effect((): void => {
      const attributes: Readonly<Record<string, string>> = this.contentAttributes();
      untracked((): void => {
        this.surface?.setAttributes(attributes);
      });
    });
  }

  /** The editor, once it is showing. */
  public get editor(): MarkdownSurface | undefined {
    return this.surface;
  }

  public ngOnDestroy(): void {
    this.surface?.destroy();
    this.surface = undefined;
  }
}
