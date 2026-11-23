import { pageHistoryButtonContract } from '@shared/ipc/contracts/page-history-button-contract';

/** What the preload needs of Electron's `ipcRenderer`. */
export interface HistoryButtonPort {
  send(channel: string, payload: unknown): void;
}

/** The mouse's back and forward buttons, as the web numbers them. */
const backButton: number = 3;
const forwardButton: number = 4;

/**
 * Tells the main process when the user presses the mouse's back or forward button in the page, so
 * the tab goes back or forward as in other browsers (Chromium leaves that to the browser). Only a
 * real press counts (`isTrusted`), so a page can't send itself back.
 * @param port Electron's `ipcRenderer`.
 * @param page The page's window.
 * @param isTrusted Whether the browser made the event (tests stand in for it).
 */
export function reportHistoryButtons(
  port: HistoryButtonPort,
  page: EventTarget = window,
  isTrusted: (event: Event) => boolean = (event: Event): boolean => event.isTrusted,
): void {
  page.addEventListener(
    'mouseup',
    (event: Event): void => {
      if (
        !(event instanceof MouseEvent) ||
        !isTrusted(event) ||
        (event.button !== backButton && event.button !== forwardButton)
      ) {
        return;
      }
      port.send(pageHistoryButtonContract.channel, { isBack: event.button === backButton });
    },
    { capture: true, passive: true },
  );
}
