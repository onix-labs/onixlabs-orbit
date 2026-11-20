import type { PopupBlurListener } from './popup-blur-listener';
import type { ScreenPoint } from './screen-point';
import type { ScreenRectangle } from './screen-rectangle';

/**
 * The Orbit window a set of pop-ups belongs to, as far as placing them is concerned.
 */
export abstract class PopupParent {
  /** Where the window's content is on the screen. */
  public abstract contentBounds(): ScreenRectangle;

  /** The usable part of the screen a rectangle is on. */
  public abstract workAreaFor(rectangle: ScreenRectangle): ScreenRectangle;

  /** Where the pointer is on the screen. */
  public abstract pointer(): ScreenPoint;

  /** Gives the keyboard back to the window after a menu or dialog is answered. */
  public abstract focus(): void;

  /** Called when the window moves, resizes, minimises, hides or changes full screen. */
  public abstract onDisplaced(listener: PopupBlurListener): void;

  public abstract onBlur(listener: PopupBlurListener): void;
}
