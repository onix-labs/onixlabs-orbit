import { OverlayContainer } from '@angular/cdk/overlay';
import { computed, Injectable, type OnDestroy, type Signal, signal, type WritableSignal } from '@angular/core';

// Tooltips are small and come and go as the pointer moves, so they never hide a page.
const coveringPane: string = '.cdk-overlay-pane:not(.pebble-tooltip-pane)';

/**
 * Whether one of the window's own overlays (a popover, a dialog, a menu) is open. Web pages are
 * drawn by the main process over the whole window, so an overlay over the page area would sit
 * under the page, out of sight: whoever shows a page hides it while one is open.
 */
@Injectable({ providedIn: 'root' })
export class OpenOverlays implements OnDestroy {
  /** `true` while an overlay that would be covered by a page is open. */
  public readonly isOpen: Signal<boolean>;

  private readonly open: WritableSignal<boolean> = signal<boolean>(false);
  private readonly panels: WritableSignal<number> = signal<number>(0);
  private readonly observer: MutationObserver;

  public constructor(container: OverlayContainer) {
    this.isOpen = computed<boolean>((): boolean => this.open() || this.panels() > 0);
    const element: HTMLElement = container.getContainerElement();
    const update: () => void = (): void => {
      // A pane stays in the container, empty, after its overlay detaches.
      const panes: ReadonlyArray<Element> = Array.from(element.querySelectorAll(coveringPane));
      this.open.set(panes.some((pane: Element): boolean => pane.childElementCount > 0));
    };
    this.observer = new MutationObserver(update);
    this.observer.observe(element, { childList: true, subtree: true });
    update();
  }

  /**
   * Counts a panel of the window's own that is not one of the CDK's overlays (the approval tray's)
   * as open, until the answered function is called.
   * @returns Returns the function that marks the panel closed again.
   */
  public cover(): () => void {
    this.panels.update((count: number): number => count + 1);
    let isCovering: boolean = true;
    return (): void => {
      if (isCovering) {
        isCovering = false;
        this.panels.update((count: number): number => count - 1);
      }
    };
  }

  public ngOnDestroy(): void {
    this.observer.disconnect();
  }
}
