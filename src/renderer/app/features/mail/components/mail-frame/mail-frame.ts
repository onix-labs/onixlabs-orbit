import {
  afterRenderEffect,
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  input,
  type InputSignal,
  output,
  type OutputEmitterRef,
  type Signal,
  viewChild,
} from '@angular/core';

// The frame is another document, so its nodes are not this window's `Element`s: look them up by shape.
function linkOf(target: EventTarget | null): string | undefined {
  if (target === null || !('closest' in target) || typeof target.closest !== 'function') {
    return undefined;
  }
  const link: unknown = Reflect.apply(target.closest, target, ['[data-orbit-href]']);
  if (
    typeof link !== 'object' ||
    link === null ||
    !('getAttribute' in link) ||
    typeof link.getAttribute !== 'function'
  ) {
    return undefined;
  }
  const href: unknown = Reflect.apply(link.getAttribute, link, ['data-orbit-href']);
  return typeof href === 'string' ? href : undefined;
}

/**
 * Shows a sanitised message in a sandboxed frame. The frame may not run scripts, submit forms,
 * open windows or navigate (`sandbox` without those permissions, and links have no `href`). It is
 * kept same-origin only so Orbit can catch clicks on links and keys inside it: a link click opens
 * the address in Orbit's browser, and shortcut keys reach the mail screen.
 */
@Component({
  selector: 'app-mail-frame',
  templateUrl: './mail-frame.html',
  styleUrl: './mail-frame.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MailFrame {
  /** The frame's whole document, from `buildMailFrameDocument`. */
  public readonly document: InputSignal<string> = input.required<string>();
  public readonly linkOpened: OutputEmitterRef<string> = output<string>();
  public readonly keyPressed: OutputEmitterRef<KeyboardEvent> = output<KeyboardEvent>();

  private readonly frame: Signal<ElementRef<HTMLIFrameElement>> =
    viewChild.required<ElementRef<HTMLIFrameElement>>('frame');
  private detach: (() => void) | undefined = undefined;

  public constructor(destroyRef: DestroyRef) {
    // Set directly rather than bound: Angular would sanitise a `srcdoc` binding, dropping the
    // frame's own policy; the content is already sanitised by MailHtmlSanitizer.
    afterRenderEffect((): void => {
      this.frame().nativeElement.srcdoc = this.document();
    });
    destroyRef.onDestroy((): void => {
      this.detach?.();
    });
  }

  protected onLoad(): void {
    this.detach?.();
    const content: Document | null = this.frame().nativeElement.contentDocument;
    if (content === null) {
      return;
    }
    const onClick: (event: MouseEvent) => void = (event: MouseEvent): void => {
      this.follow(event);
    };
    const onKeydown: (event: KeyboardEvent) => void = (event: KeyboardEvent): void => {
      if (event.key === 'Enter' && this.follow(event)) {
        return;
      }
      this.keyPressed.emit(event);
    };
    content.addEventListener('click', onClick);
    content.addEventListener('keydown', onKeydown);
    this.detach = (): void => {
      content.removeEventListener('click', onClick);
      content.removeEventListener('keydown', onKeydown);
    };
  }

  private follow(event: Event): boolean {
    const href: string | undefined = linkOf(event.target);
    if (href === undefined) {
      return false;
    }
    event.preventDefault();
    this.linkOpened.emit(href);
    return true;
  }
}
