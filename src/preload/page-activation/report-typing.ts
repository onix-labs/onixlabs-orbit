import { pageTypedContract } from '@shared/ipc/contracts/page-typed-contract';
import { ipcRenderer } from 'electron';

/**
 * Tells the main process, once, that the user typed into the page (a field, an editor), so the tab
 * is never put to sleep with that text in it. Counts only input the browser made (`isTrusted`), and
 * sends nothing of what was typed.
 */
export function reportTyping(): void {
  const report: (event: Event) => void = (event: Event): void => {
    if (!event.isTrusted) {
      return;
    }
    window.removeEventListener('input', report, { capture: true });
    ipcRenderer.send(pageTypedContract.channel, undefined);
  };
  window.addEventListener('input', report, { capture: true, passive: true });
}
