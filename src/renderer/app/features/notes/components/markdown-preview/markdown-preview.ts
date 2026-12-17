import {
  afterRenderEffect,
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  type ElementRef,
  input,
  type InputSignal,
  linkedSignal,
  type OnDestroy,
  output,
  type OutputEmitterRef,
  type Signal,
  viewChild,
  ViewEncapsulation,
  type WritableSignal,
} from '@angular/core';
import type { SafeHtml } from '@angular/platform-browser';
import { Button } from '@pebble/components/button/button';
import { ButtonSize } from '@pebble/components/button/button-size';
import { Notice } from '@pebble/components/notice/notice';
import { Intent } from '@pebble/core/intent';
import { isAttachmentId } from '@shared/notes/is-attachment-id';

import { OrbitBridge } from '../../../../core/platform/orbit-bridge';
import { AttachmentImages } from '../../services/attachment-images';
import { NoteAttachments } from '../../services/note-attachments';
import { PdfLibrary } from '../../pdfs/pdf-library';
import { PreviewPdfs } from '../../pdfs/preview-pdfs';
import { NoteHtml } from '../../services/note-html';
import type { RenderedNote } from '../../services/rendered-note';

/**
 * A note rendered from its Markdown. Ticking a checklist box asks for the source line to change,
 * `[[links]]` ask to open their note, attached files open from their chips, PDFs show their
 * pages in place (see {@link PreviewPdfs}), and web links open in the user's browser, never in Orbit's window. Not encapsulated: the rendered HTML carries no Angular attributes, so its styles are
 * scoped by the `.markdown-preview` class instead.
 */
@Component({
  selector: 'app-markdown-preview',
  imports: [Button, Notice],
  templateUrl: './markdown-preview.html',
  styleUrl: './markdown-preview.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  host: {
    class: 'markdown-preview',
    '(click)': 'onClick($event)',
  },
})
export class MarkdownPreview implements OnDestroy {
  public readonly body: InputSignal<string> = input.required<string>();
  /** What the body belongs to (a note or a revision); pictures are hidden again when it changes. */
  public readonly source: InputSignal<string> = input<string>('');
  public readonly taskToggled: OutputEmitterRef<number> = output<number>();
  public readonly linkOpened: OutputEmitterRef<string> = output<string>();

  protected readonly html: Signal<SafeHtml>;
  protected readonly blockedImages: Signal<number>;
  protected readonly blockedImagesText: Signal<string>;
  protected readonly info: Intent = Intent.Info;
  protected readonly small: ButtonSize = ButtonSize.Small;
  private readonly content: Signal<ElementRef<HTMLElement> | undefined> = viewChild<ElementRef<HTMLElement>>('content');
  private readonly pdfs: PreviewPdfs;
  private readonly allowRemoteImages: WritableSignal<boolean> = linkedSignal<string, boolean>({
    source: this.source,
    computation: (): boolean => false,
  });

  public constructor(
    private readonly bridge: OrbitBridge,
    private readonly attachments: NoteAttachments,
    images: AttachmentImages,
    renderer: NoteHtml,
    pdfs: PdfLibrary,
  ) {
    this.pdfs = new PreviewPdfs(pdfs);
    const rendered: Signal<RenderedNote> = computed<RenderedNote>((): RenderedNote =>
      renderer.render(this.body(), images.urls(), this.allowRemoteImages(), images.files()),
    );
    this.html = computed<SafeHtml>((): SafeHtml => rendered().html);
    this.blockedImages = computed<number>((): number => rendered().blockedImages);
    this.blockedImagesText = computed<string>((): string =>
      this.blockedImages() === 1 ? '1 picture' : `${String(this.blockedImages())} pictures`,
    );
    effect((): void => {
      void images.loadFor(this.body());
    });
    // Once Angular has written the note's HTML, its PDF chips become the PDFs themselves.
    afterRenderEffect((): void => {
      this.html();
      const content: HTMLElement | undefined = this.content()?.nativeElement;
      if (content !== undefined) {
        this.pdfs.place(content);
      }
    });
  }

  public ngOnDestroy(): void {
    this.pdfs.destroy();
  }

  protected showImages(): void {
    this.allowRemoteImages.set(true);
  }

  protected onClick(event: MouseEvent): void {
    const target: EventTarget | null = event.target;
    if (!(target instanceof Element)) {
      return;
    }
    const task: Element | null = target.closest('input[data-task-index]');
    if (task instanceof HTMLInputElement) {
      event.preventDefault();
      this.taskToggled.emit(Number(task.dataset['taskIndex']));
      return;
    }
    const file: string | undefined =
      target.closest('a[data-attachment-file]')?.getAttribute('data-attachment-file') ?? undefined;
    if (file !== undefined) {
      event.preventDefault();
      if (isAttachmentId(file)) {
        void this.attachments.open(file);
      }
      return;
    }
    const wikiLink: Element | null = target.closest('a[data-note-link]');
    if (wikiLink !== null) {
      event.preventDefault();
      this.linkOpened.emit(wikiLink.getAttribute('data-note-link') ?? '');
      return;
    }
    const link: Element | null = target.closest('a[href]');
    if (link !== null) {
      event.preventDefault();
      const href: string = link.getAttribute('href') ?? '';
      if (/^(https?|mailto):/i.test(href)) {
        void this.bridge.app.openExternal({ url: href });
      }
    }
  }
}
