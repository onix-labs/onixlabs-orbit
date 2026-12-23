import { pageHistorySwipeContract } from '@shared/ipc/contracts/page-history-swipe-contract';

import { canScrollSideways } from './can-scroll-sideways';
import type { HistoryButtonPort } from './report-history-buttons';
import { SwipeTracker } from './swipe-tracker';

/**
 * Tells the main process when the user swipes sideways with two fingers where the page has nothing
 * left to scroll that way, so the tab goes back or forward (Chromium leaves that to the browser).
 * Only a real gesture counts (`isTrusted`), so a page can't send itself back.
 * @param port Electron's `ipcRenderer`.
 * @param page The page's window.
 * @param isTrusted Whether the browser made the event (tests stand in for it).
 */
export function reportHistorySwipes(
  port: HistoryButtonPort,
  page: EventTarget = window,
  isTrusted: (event: Event) => boolean = (event: Event): boolean => event.isTrusted,
): void {
  const tracker: SwipeTracker = new SwipeTracker();
  page.addEventListener(
    'wheel',
    (event: Event): void => {
      // A pinch arrives as a wheel event with Control held; a mouse's wheel may count in lines.
      if (
        !(event instanceof WheelEvent) ||
        !isTrusted(event) ||
        event.ctrlKey ||
        event.shiftKey ||
        event.deltaMode !== WheelEvent.DOM_DELTA_PIXEL
      ) {
        return;
      }
      const [target]: ReadonlyArray<EventTarget | undefined> = event.composedPath();
      const isScrolling: boolean =
        event.deltaX !== 0 && target instanceof Element && canScrollSideways(target, event.deltaX < 0);
      // Judged once every one of the page's own listeners has had its chance to handle the event.
      setTimeout((): void => {
        const swipe: 'back' | 'forward' | undefined = tracker.step({
          at: event.timeStamp,
          deltaX: event.deltaX,
          deltaY: event.deltaY,
          isUsedByPage: isScrolling || event.defaultPrevented,
        });
        if (swipe !== undefined) {
          port.send(pageHistorySwipeContract.channel, { isBack: swipe === 'back' });
        }
      });
    },
    { passive: true },
  );
}
