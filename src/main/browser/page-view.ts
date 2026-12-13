import type { MediaAction } from '@shared/browser/media-action';

import type { PageViewObserver } from './page-view-observer';
import type { TabHistory } from './tab-history';
import type { ViewBounds } from './view-bounds';

/**
 * One web page drawn in a window. An abstraction over Electron's `WebContentsView`, so the tab
 * logic can be tested without Electron.
 */
export abstract class PageView {
  /** The id of the page's web contents, which its messages and permission requests carry. */
  public abstract readonly contentsId: number;

  /** Starts loading an address. Failures are reported to the observer, not as a rejection. */
  public abstract load(url: string): void;

  public abstract goBack(): void;

  public abstract goForward(): void;

  public abstract reload(ignoreCache: boolean): void;

  public abstract stop(): void;

  public abstract show(bounds: ViewBounds): void;

  public abstract hide(): void;

  public abstract focus(): void;

  /** Closes the page straight away, without asking it. */
  public abstract close(): void;

  /**
   * Asks the page whether it may close (it may say it has unsaved changes, when the user is asked).
   * @param onClosable Called once it may.
   * @param onStayed Called instead when the user chose to stay.
   */
  public abstract confirmClose(onClosable: () => void, onStayed: () => void): void;

  public abstract setMuted(isMuted: boolean): void;

  public abstract setZoomFactor(factor: number): void;

  public abstract find(text: string, forward: boolean, findNext: boolean): void;

  public abstract stopFinding(): void;

  public abstract print(): void;

  public abstract copy(): void;

  public abstract paste(): void;

  public abstract undo(): void;

  public abstract redo(): void;

  public abstract cut(): void;

  public abstract pasteAndMatchStyle(): void;

  public abstract selectAll(): void;

  /** Copies the image at a point of the page (in CSS pixels), through the page's own session. */
  public abstract copyImageAt(x: number, y: number): void;

  /** Puts a spelling suggestion in place of the misspelt word the menu was opened on. */
  public abstract replaceMisspelling(word: string): void;

  /** Adds a word to the spell checker's dictionary, so it is never marked again. */
  public abstract addToDictionary(word: string): void;

  /** Downloads an address the page shows, such as an image, as if the user saved it. */
  public abstract download(url: string): void;

  // Pages that can't do these (a docked app's) refuse or do nothing.

  /** Saves the page to a file: with its pictures and styles, or the HTML alone. */
  public async savePage(_path: string, _isComplete: boolean): Promise<void> {
    return Promise.reject(new Error('This page can’t be saved.'));
  }

  /** The page as a PDF. */
  public async printToPdf(): Promise<Uint8Array> {
    return Promise.reject(new Error('This page can’t be saved as a PDF.'));
  }

  /** Shows the Mac's dictionary for the selected word. */
  public lookUpSelection(): void {
    // Nothing to look up in.
  }

  /** Reloads the frame inside the page that was right-clicked last. */
  public reloadMenuFrame(): void {
    // No frame to reload.
  }

  /**
   * Plays, pauses, mutes, loops… the video or sound right-clicked last, in the frame it was in.
   * @param _action What to do to it.
   */
  public runMediaAction(_action: MediaAction): void {
    // No video or sound to act on.
  }

  /**
   * Where the page is on its way to: a new document that isn't in place yet.
   * @returns Returns its address, or `undefined` when the page isn't going anywhere.
   */
  public arrivingUrl(): string | undefined {
    return undefined;
  }

  /** Opens the developer tools for the page. Only offered when Orbit is not packaged. */
  public abstract inspect(): void;

  public abstract observe(observer: PageViewObserver): void;

  /** The page's back and forward list, as a tab keeps it, or `undefined` when it has none. */
  public abstract history(): TabHistory | undefined;

  /** Loads a kept back and forward list, showing its page, as a restored or woken tab does. */
  public abstract restoreHistory(history: TabHistory): void;
}
