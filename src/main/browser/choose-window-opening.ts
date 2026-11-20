import { isWebUrl } from './is-web-url';
import { WindowOpening } from './window-opening';

/**
 * Decides how to open a window a page asked for. Pop-ups a page opens with a size, and blank ones it
 * writes into, need `window.opener` to report back (sign-in with Google or Microsoft does this), so
 * they open as real windows with an address strip. Every other new window is a tab.
 * @param url The address the page asked for.
 * @param disposition How Chromium would open it.
 * @returns Returns what Orbit does.
 */
export function chooseWindowOpening(url: string, disposition: string): WindowOpening {
  const isBlank: boolean = url === '' || url === 'about:blank';
  if (!isBlank && !isWebUrl(url)) {
    return WindowOpening.Refuse;
  }
  if (isBlank || disposition === 'new-window') {
    return WindowOpening.SignInWindow;
  }
  return disposition === 'background-tab' ? WindowOpening.BackgroundTab : WindowOpening.Tab;
}
