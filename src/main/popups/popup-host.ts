import type { DialogRequest } from '@shared/popups/dialog-request';
import type { DialogResult } from '@shared/popups/dialog-result';
import type { MenuEntry } from '@shared/popups/menu-entry';
import type { NoticeRequest } from '@shared/popups/notice-request';
import type { PopupAnchor } from '@shared/popups/popup-anchor';
import type { PopupChoice } from '@shared/popups/popup-choice';
import { PopupChoiceKind } from '@shared/popups/popup-choice-kind';
import type { PopupContent } from '@shared/popups/popup-content';
import { PopupKind } from '@shared/popups/popup-kind';
import { PopupMode } from '@shared/popups/popup-mode';
import { PopupPlacement } from '@shared/popups/popup-placement';
import type { PopupSize } from '@shared/popups/popup-size';
import type { Suggestion } from '@shared/popups/suggestion';

import type { PopupParent } from './popup-parent';
import type { PopupSurfaceFactory } from './popup-surface-factory';
import { PopupWindow } from './popup-window';
import type { ScreenPoint } from './screen-point';
import type { ScreenRectangle } from './screen-rectangle';
import type { SuggestionChosenHandler } from './suggestion-chosen-handler';

const shortestNoticeMs: number = 1000;
const longestNoticeMs: number = 15_000;

/**
 * The pop-ups of one Orbit window, ported from Neo: an interactive window for menus and dialogs, a
 * passive one for address suggestions and notices, which must never take the keyboard from the page
 * or the address bar, and a status one for the hovered link's address, which the pointer passes
 * through. Web pages are drawn over everything in the window, so anything that must appear over a
 * page is drawn here instead.
 */
export class PopupHost {
  private readonly interactive: PopupWindow;
  private readonly passive: PopupWindow;
  private readonly status: PopupWindow;
  private noticeTimer: ReturnType<typeof setTimeout> | undefined = undefined;

  public constructor(
    factory: PopupSurfaceFactory,
    private readonly parent: PopupParent,
    now: () => number = Date.now,
  ) {
    this.interactive = new PopupWindow(factory, parent, PopupMode.Interactive, now);
    this.passive = new PopupWindow(factory, parent, PopupMode.Passive, now);
    // Made on first use: only windows whose pages have links need it.
    this.status = new PopupWindow(factory, parent, PopupMode.Status, now);
    // A pop-up belongs where it opened; once the window moves or changes, it no longer lines up.
    parent.onDisplaced((): void => {
      this.dismissAll();
    });
    parent.onBlur((): void => {
      this.passive.dismiss();
      this.status.dismiss();
    });
  }

  /** Makes both pop-up windows ahead of their first use. */
  public prepare(): void {
    this.interactive.prepare();
    this.passive.prepare();
  }

  public owns(contentsId: number): boolean {
    return this.interactive.owns(contentsId) || this.passive.owns(contentsId) || this.status.owns(contentsId);
  }

  /** Where the pointer is, in the window's content, for menus opened at it. */
  public pointerAnchor(): PopupAnchor {
    const pointer: ScreenPoint = this.parent.pointer();
    const content: ScreenRectangle = this.parent.contentBounds();
    return { x: pointer.x - content.x, y: pointer.y - content.y, width: 0, height: 0 };
  }

  /**
   * Shows a menu.
   * @param anchor What it opens from, in the window's content.
   * @param placement Where it goes.
   * @param label Its name for screen readers.
   * @param entries Its items.
   * @returns Returns the chosen item's id, or `undefined` when the menu was dismissed or replaced.
   */
  public async showMenu(
    anchor: PopupAnchor,
    placement: PopupPlacement,
    label: string,
    entries: ReadonlyArray<MenuEntry>,
  ): Promise<string | undefined> {
    return new Promise<string | undefined>((resolve: (value: string | undefined) => void): void => {
      const isShown: boolean = this.interactive.present(
        (sequence: number): PopupContent => ({ kind: PopupKind.Menu, sequence, label, entries }),
        this.toScreen(anchor),
        placement,
        (choice: PopupChoice | undefined): void => {
          resolve(choice?.kind === PopupChoiceKind.Chosen ? choice.itemId : undefined);
        },
      );
      if (!isShown) {
        resolve(undefined);
      }
    });
  }

  /**
   * Shows a menu at the pointer, as context menus open.
   * @param label Its name for screen readers.
   * @param entries Its items.
   * @returns Returns the chosen item's id, or `undefined`.
   */
  public async showMenuAtPointer(label: string, entries: ReadonlyArray<MenuEntry>): Promise<string | undefined> {
    return this.showMenu(this.pointerAnchor(), PopupPlacement.Pointer, label, entries);
  }

  /**
   * Shows a dialog.
   * @param anchor What it lines up with, in the window's content.
   * @param placement Where it goes.
   * @param request What it shows.
   * @returns Returns the button used and the fields' values, or `undefined` when it was dismissed.
   */
  public async showDialog(
    anchor: PopupAnchor,
    placement: PopupPlacement,
    request: DialogRequest,
  ): Promise<DialogResult | undefined> {
    return new Promise<DialogResult | undefined>((resolve: (value: DialogResult | undefined) => void): void => {
      const isShown: boolean = this.interactive.present(
        (sequence: number): PopupContent => ({ ...request, kind: PopupKind.Dialog, sequence }),
        this.toScreen(anchor),
        placement,
        (choice: PopupChoice | undefined): void => {
          resolve(choice?.kind === PopupChoiceKind.Submitted ? choice.result : undefined);
        },
      );
      if (!isShown) {
        resolve(undefined);
      }
    });
  }

  /**
   * Shows the address bar's suggestions, or updates them in place while they are showing.
   * @param anchor The address bar, in the window's content.
   * @param suggestions What to suggest; none hides the list.
   * @param selectedIndex The row the arrow keys moved to, or -1.
   * @param onChosen Receives the index of a clicked suggestion.
   */
  public showSuggestions(
    anchor: PopupAnchor,
    suggestions: ReadonlyArray<Suggestion>,
    selectedIndex: number,
    onChosen: SuggestionChosenHandler,
  ): void {
    if (suggestions.length === 0) {
      this.hideSuggestions();
      return;
    }
    const build: (sequence: number) => PopupContent = (sequence: number): PopupContent => ({
      kind: PopupKind.Suggestions,
      sequence,
      suggestions,
      selectedIndex,
      width: anchor.width,
    });
    if (this.passive.currentContent()?.kind === PopupKind.Suggestions) {
      this.passive.update(build);
      return;
    }
    this.clearNoticeTimer();
    this.passive.present(build, this.toScreen(anchor), PopupPlacement.BelowStart, (choice: PopupChoice | undefined) => {
      const index: number = Number(choice?.itemId);
      if (choice?.kind === PopupChoiceKind.Chosen && Number.isInteger(index)) {
        onChosen(index);
      }
    });
  }

  public hideSuggestions(): void {
    if (this.passive.currentContent()?.kind === PopupKind.Suggestions) {
      this.passive.dismiss();
    }
  }

  /**
   * Shows a brief notice that never takes the keyboard.
   * @param anchor What it lines up with, in the window's content.
   * @param placement Where it goes.
   * @param request What it says, and for how long.
   * @returns Returns the button used, or `undefined` when it timed out or was replaced.
   */
  public async showNotice(
    anchor: PopupAnchor,
    placement: PopupPlacement,
    request: NoticeRequest,
  ): Promise<string | undefined> {
    // Suggestions are what the user is working with; a notice gives way rather than replace them.
    if (this.passive.currentContent()?.kind === PopupKind.Suggestions) {
      return undefined;
    }
    const { durationMs, ...notice }: NoticeRequest = request;
    return new Promise<string | undefined>((resolve: (value: string | undefined) => void): void => {
      this.clearNoticeTimer();
      this.passive.present(
        (sequence: number): PopupContent => ({ ...notice, kind: PopupKind.Notice, sequence }),
        this.toScreen(anchor),
        placement,
        (choice: PopupChoice | undefined): void => {
          this.clearNoticeTimer();
          resolve(choice?.kind === PopupChoiceKind.Chosen ? choice.itemId : undefined);
        },
      );
      this.noticeTimer = setTimeout(
        (): void => {
          this.passive.dismiss();
        },
        Math.min(Math.max(durationMs, shortestNoticeMs), longestNoticeMs),
      );
    });
  }

  /**
   * Shows a one-line status over the foot of the page, such as the address of the link under the
   * pointer, or changes it in place while it shows. It never takes the keyboard or the pointer.
   * @param anchor Where its bottom-left corner goes, in the window's content.
   * @param text What it says.
   */
  public showStatus(anchor: PopupAnchor, text: string): void {
    const build: (sequence: number) => PopupContent = (sequence: number): PopupContent => ({
      kind: PopupKind.Status,
      sequence,
      text,
    });
    if (this.status.isVisible) {
      this.status.update(build);
      return;
    }
    this.status.present(build, this.toScreen(anchor), PopupPlacement.AboveStart, (): void => {
      // A status answers nothing.
    });
  }

  public hideStatus(): void {
    this.status.dismiss();
  }

  public contentFor(contentsId: number): PopupContent | undefined {
    return this.windowFor(contentsId)?.currentContent();
  }

  public receiveSize(contentsId: number, size: PopupSize): void {
    this.windowFor(contentsId)?.receiveSize(size);
  }

  public receiveChoice(contentsId: number, choice: PopupChoice): void {
    this.windowFor(contentsId)?.receiveChoice(choice);
  }

  public dismissAll(): void {
    this.interactive.dismiss();
    this.passive.dismiss();
    this.status.dismiss();
  }

  public dispose(): void {
    this.clearNoticeTimer();
    this.interactive.dispose();
    this.passive.dispose();
    this.status.dispose();
  }

  private toScreen(anchor: PopupAnchor): ScreenRectangle {
    const content: ScreenRectangle = this.parent.contentBounds();
    return { x: content.x + anchor.x, y: content.y + anchor.y, width: anchor.width, height: anchor.height };
  }

  private windowFor(contentsId: number): PopupWindow | undefined {
    if (this.interactive.owns(contentsId)) {
      return this.interactive;
    }
    if (this.status.owns(contentsId)) {
      return this.status;
    }
    return this.passive.owns(contentsId) ? this.passive : undefined;
  }

  private clearNoticeTimer(): void {
    if (this.noticeTimer !== undefined) {
      clearTimeout(this.noticeTimer);
    }
    this.noticeTimer = undefined;
  }
}
