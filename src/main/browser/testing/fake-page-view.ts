import type { MediaAction } from '@shared/browser/media-action';

import { PageView } from '../page-view';
import type { PageViewObserver } from '../page-view-observer';
import type { PageViewState } from '../page-view-state';
import type { TabHistory } from '../tab-history';
import type { ViewBounds } from '../view-bounds';

/**
 * A {@link PageView} that records what it was asked to do, for tests.
 */
export class FakePageView extends PageView {
  public readonly loaded: Array<string> = [];
  public readonly commands: Array<string> = [];
  public visibleAt: ViewBounds | undefined = undefined;
  public isClosed: boolean = false;
  public isMuted: boolean = false;
  public zoomFactor: number = 1;
  public observer: PageViewObserver | undefined = undefined;
  /** Where the page is on its way to, as a test sets it. */
  public arriving: string | undefined = undefined;

  public constructor(public readonly contentsId: number) {
    super();
  }

  public load(url: string): void {
    this.loaded.push(url);
  }

  public override arrivingUrl(): string | undefined {
    return this.arriving;
  }

  public goBack(): void {
    this.commands.push('back');
  }

  public goForward(): void {
    this.commands.push('forward');
  }

  public reload(ignoreCache: boolean): void {
    this.commands.push(ignoreCache ? 'reload-ignoring-cache' : 'reload');
  }

  public stop(): void {
    this.commands.push('stop');
  }

  public show(bounds: ViewBounds): void {
    this.visibleAt = bounds;
  }

  public hide(): void {
    this.visibleAt = undefined;
  }

  public focus(): void {
    this.commands.push('focus');
  }

  public close(): void {
    this.isClosed = true;
  }

  /** What `history` answers. */
  public keptHistory: TabHistory | undefined = undefined;
  public readonly restored: Array<TabHistory> = [];

  public history(): TabHistory | undefined {
    return this.keptHistory;
  }

  public restoreHistory(history: TabHistory): void {
    this.restored.push(history);
  }

  /** Whether the page agrees to close; when not, the close waits until `agreeToClose`. */
  public agreesToClose: boolean = true;
  private onClosable: (() => void) | undefined = undefined;
  private onStayed: (() => void) | undefined = undefined;

  public confirmClose(onClosable: () => void, onStayed: () => void): void {
    if (this.agreesToClose) {
      onClosable();
    } else {
      this.onClosable = onClosable;
      this.onStayed = onStayed;
    }
  }

  /** The user chose Leave. */
  public agreeToClose(): void {
    this.onClosable?.();
    this.onClosable = undefined;
  }

  /** The user chose Stay. */
  public stay(): void {
    this.onStayed?.();
    this.onStayed = undefined;
  }

  public setMuted(isMuted: boolean): void {
    this.isMuted = isMuted;
  }

  public setZoomFactor(factor: number): void {
    this.zoomFactor = factor;
  }

  public find(text: string, forward: boolean, findNext: boolean): void {
    this.commands.push(`find:${text}:${forward ? 'forward' : 'back'}:${findNext ? 'next' : 'new'}`);
  }

  public stopFinding(): void {
    this.commands.push('stop-finding');
  }

  public print(): void {
    this.commands.push('print');
  }

  public copy(): void {
    this.commands.push('copy');
  }

  public paste(): void {
    this.commands.push('paste');
  }

  public undo(): void {
    this.commands.push('undo');
  }

  public redo(): void {
    this.commands.push('redo');
  }

  public cut(): void {
    this.commands.push('cut');
  }

  public pasteAndMatchStyle(): void {
    this.commands.push('paste-and-match-style');
  }

  public selectAll(): void {
    this.commands.push('select-all');
  }

  public readonly saved: Array<string> = [];

  public override async savePage(path: string, isComplete: boolean): Promise<void> {
    this.saved.push(`${isComplete ? 'complete' : 'html'} ${path}`);
    await Promise.resolve();
  }

  public override async printToPdf(): Promise<Uint8Array> {
    this.commands.push('pdf');
    return Promise.resolve(new Uint8Array([37, 80, 68, 70]));
  }

  public override lookUpSelection(): void {
    this.commands.push('look-up');
  }

  public override runMediaAction(action: MediaAction): void {
    this.commands.push(`media:${action}`);
  }

  public override reloadMenuFrame(): void {
    this.commands.push('reload-frame');
  }

  public copyImageAt(x: number, y: number): void {
    this.commands.push(`copy-image:${String(x)},${String(y)}`);
  }

  public replaceMisspelling(word: string): void {
    this.commands.push(`replace:${word}`);
  }

  public addToDictionary(word: string): void {
    this.commands.push(`add-word:${word}`);
  }

  public download(url: string): void {
    this.commands.push(`download:${url}`);
  }

  public inspect(): void {
    this.commands.push('inspect');
  }

  public observe(observer: PageViewObserver): void {
    this.observer = observer;
  }

  /** Reports a finished load, as Electron does. */
  public report(state: Partial<PageViewState> & Pick<PageViewState, 'url'>): void {
    this.observer?.changed({
      title: state.url,
      faviconUrl: undefined,
      isLoading: false,
      canGoBack: false,
      canGoForward: false,
      isAudible: false,
      ...state,
    });
  }
}
