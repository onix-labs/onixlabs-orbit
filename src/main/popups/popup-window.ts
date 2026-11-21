import type { PopupChoice } from '@shared/popups/popup-choice';
import { PopupChoiceKind } from '@shared/popups/popup-choice-kind';
import type { PopupContent } from '@shared/popups/popup-content';
import { PopupMode } from '@shared/popups/popup-mode';
import type { PopupPlacement } from '@shared/popups/popup-placement';
import { popupShadowInset } from '@shared/popups/popup-shadow-inset';
import type { PopupSize } from '@shared/popups/popup-size';

import type { BlurDismissal } from './blur-dismissal';
import { placePopup } from './place-popup';
import type { PopupChoiceHandler } from './popup-choice-handler';
import type { PopupContentBuilder } from './popup-content-builder';
import type { PopupParent } from './popup-parent';
import type { PopupSurface } from './popup-surface';
import type { PopupSurfaceFactory } from './popup-surface-factory';
import type { ScreenRectangle } from './screen-rectangle';

// A click on the button that opened a menu closes the menu first (the pop-up loses focus); this
// tells that click apart from a new request, so the click does not reopen the menu at once.
const toggleWindowMs: number = 300;

/**
 * One reusable pop-up window and what it is showing. Ported from Neo: the window is made once and
 * reused, and stays hidden until its content has reported the size it rendered at, so a pop-up never
 * appears at the wrong size.
 */
export class PopupWindow {
  private surface: PopupSurface | undefined = undefined;
  private content: PopupContent | undefined = undefined;
  private sequence: number = 0;
  private anchor: ScreenRectangle = { x: 0, y: 0, width: 0, height: 0 };
  private placement: PopupPlacement | undefined = undefined;
  private handler: PopupChoiceHandler | undefined = undefined;
  private lastBlurDismissal: BlurDismissal | undefined = undefined;

  public constructor(
    private readonly factory: PopupSurfaceFactory,
    private readonly parent: PopupParent,
    private readonly mode: PopupMode,
    private readonly now: () => number = Date.now,
  ) {}

  public get isVisible(): boolean {
    return this.content !== undefined;
  }

  public owns(contentsId: number): boolean {
    return this.surface?.contentsId === contentsId;
  }

  /** Makes the window ahead of its first use, so the first pop-up opens without a delay. */
  public prepare(): void {
    this.ensureSurface();
  }

  /**
   * Shows new content next to the anchor, replacing what was showing (whose handler is told it was
   * dismissed).
   * @param build Builds the content for its sequence number.
   * @param anchor What the pop-up lines up with, on the screen.
   * @param placement Where it goes relative to the anchor.
   * @param handler Receives the answer.
   * @returns Returns `false`, showing nothing, when this is the click that closed the same pop-up a
   * moment ago.
   */
  public present(
    build: PopupContentBuilder,
    anchor: ScreenRectangle,
    placement: PopupPlacement,
    handler: PopupChoiceHandler,
  ): boolean {
    if (this.isToggleClose(anchor)) {
      return false;
    }
    this.settle(undefined);
    this.anchor = anchor;
    this.placement = placement;
    this.handler = handler;
    this.show(build(++this.sequence));
    return true;
  }

  /** Replaces the content of the pop-up that is showing, keeping its handler and its place. */
  public update(build: PopupContentBuilder): void {
    if (this.isVisible) {
      this.show(build(++this.sequence));
    }
  }

  public dismiss(): void {
    this.close(undefined, true);
  }

  public currentContent(): PopupContent | undefined {
    return this.content;
  }

  public receiveSize(size: PopupSize): void {
    const surface: PopupSurface | undefined = this.surface;
    if (surface === undefined || this.content === undefined || this.placement === undefined) {
      return;
    }
    if (size.sequence !== this.content.sequence || size.width <= 0 || size.height <= 0) {
      return;
    }
    surface.place(
      placePopup(
        this.anchor,
        Math.ceil(size.width),
        Math.ceil(size.height),
        this.placement,
        this.parent.workAreaFor(this.anchor),
        popupShadowInset,
      ),
    );
    surface.show(this.mode === PopupMode.Interactive);
  }

  public receiveChoice(choice: PopupChoice): void {
    if (this.content?.sequence !== choice.sequence) {
      return;
    }
    this.close(choice.kind === PopupChoiceKind.Dismissed ? undefined : choice, true);
  }

  public dispose(): void {
    this.settle(undefined);
    this.content = undefined;
    this.surface?.destroy();
    this.surface = undefined;
  }

  private show(content: PopupContent): void {
    this.content = content;
    // Sizing and showing wait for the pop-up to report the size of what it rendered.
    this.ensureSurface().send(content);
  }

  private close(choice: PopupChoice | undefined, restoreFocus: boolean): void {
    if (!this.isVisible) {
      return;
    }
    this.content = undefined;
    this.surface?.hide();
    // Cleared now, so the next pop-up never shows this one's content while it lays itself out.
    this.surface?.send(undefined);
    this.settle(choice);
    if (this.mode === PopupMode.Interactive && restoreFocus) {
      this.parent.focus();
    }
  }

  private settle(choice: PopupChoice | undefined): void {
    const handler: PopupChoiceHandler | undefined = this.handler;
    this.handler = undefined;
    handler?.(choice);
  }

  private isToggleClose(anchor: ScreenRectangle): boolean {
    const last: BlurDismissal | undefined = this.lastBlurDismissal;
    this.lastBlurDismissal = undefined;
    return (
      last !== undefined &&
      this.now() - last.at < toggleWindowMs &&
      anchor.width > 0 &&
      last.anchor.x === anchor.x &&
      last.anchor.y === anchor.y &&
      last.anchor.width === anchor.width &&
      last.anchor.height === anchor.height
    );
  }

  private ensureSurface(): PopupSurface {
    if (this.surface !== undefined) {
      return this.surface;
    }
    const surface: PopupSurface = this.factory.create(this.mode);
    if (this.mode === PopupMode.Interactive) {
      // Clicking anywhere else closes an interactive pop-up, as a native menu closes. Hiding the
      // window blurs it too, and that blur can arrive after the next content was presented (a menu
      // shown again at once), so only a blur while the window shows counts.
      surface.onBlur((): void => {
        if (this.isVisible && surface.isShown()) {
          this.lastBlurDismissal = { anchor: this.anchor, at: this.now() };
          this.close(undefined, false);
        }
      });
    }
    this.surface = surface;
    return surface;
  }
}
