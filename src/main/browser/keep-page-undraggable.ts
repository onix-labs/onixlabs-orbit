import type { WebContents } from 'electron';

/**
 * Every element of a web page is never a window-drag area. Sites built to double as desktop apps
 * (Icônes, Linear, Slack and others) mark bars and panels `-webkit-app-region: drag` for their own
 * Electron shells. Browsers ignore it, but Electron on macOS honours it in Orbit's page views, so
 * those parts of the page stop taking clicks, hover and scrolling. A user stylesheet wins over the
 * page's own rules, `!important` ones included.
 */
export const undraggablePageCss: string = '*, *::before, *::after { -webkit-app-region: no-drag !important; }';

/**
 * Keeps a page's own CSS from turning parts of it into window-drag areas, on every document it
 * loads. Only the top document is covered; a frame of another site rarely asks for it.
 * @param contents The page.
 */
export function keepPageUndraggable(contents: WebContents): void {
  contents.on('dom-ready', (): void => {
    if (!contents.isDestroyed()) {
      contents.insertCSS(undraggablePageCss, { cssOrigin: 'user' }).catch((): void => {
        // The page went away while the rule was on its way; there is nothing left to style.
      });
    }
  });
}
