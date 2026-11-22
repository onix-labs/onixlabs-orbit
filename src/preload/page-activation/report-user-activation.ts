import { pageActivatedContract } from '@shared/ipc/contracts/page-activated-contract';
import { ipcRenderer } from 'electron';

/** One report is enough for a burst of typing or clicking. */
const reportEveryMs: number = 500;

/**
 * Tells the main process each time the user presses a key or the pointer in the page, so a link to
 * another app is only followed when it comes from something the user did. Listens in Electron's
 * isolated world, before the page's own scripts, and counts only events the browser made
 * (`isTrusted`): a page's scripts can dispatch events, but never trusted ones, and can't reach this
 * world's `ipcRenderer`.
 */
export function reportUserActivation(): void {
  let lastReported: number = Number.NEGATIVE_INFINITY;
  const report: (event: Event) => void = (event: Event): void => {
    const now: number = performance.now();
    if (!event.isTrusted || now - lastReported < reportEveryMs) {
      return;
    }
    lastReported = now;
    ipcRenderer.send(pageActivatedContract.channel, undefined);
  };
  for (const type of ['pointerdown', 'keydown']) {
    window.addEventListener(type, report, { capture: true, passive: true });
  }
}
