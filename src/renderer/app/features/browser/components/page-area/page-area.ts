import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  output,
  type OutputEmitterRef,
} from '@angular/core';
import type { PageBounds } from '@shared/browser/page-bounds';

/**
 * The space a web page fills. The page itself is drawn by the main process on top of the window,
 * so this component only reports where it is, whenever it moves or resizes. Whoever owns it hides
 * the page when it goes away.
 */
@Component({
  selector: 'app-page-area',
  templateUrl: './page-area.html',
  styleUrl: './page-area.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PageArea {
  public readonly boundsChange: OutputEmitterRef<PageBounds> = output<PageBounds>();

  public constructor(host: ElementRef<HTMLElement>, destroyRef: DestroyRef) {
    afterNextRender((): void => {
      const report: () => void = (): void => {
        const rect: DOMRect = host.nativeElement.getBoundingClientRect();
        this.boundsChange.emit({ x: rect.x, y: rect.y, width: rect.width, height: rect.height, isVisible: true });
      };
      const observer: ResizeObserver = new ResizeObserver(report);
      observer.observe(host.nativeElement);
      const view: Window | null = host.nativeElement.ownerDocument.defaultView;
      view?.addEventListener('resize', report);
      report();
      destroyRef.onDestroy((): void => {
        observer.disconnect();
        view?.removeEventListener('resize', report);
      });
    });
  }
}
