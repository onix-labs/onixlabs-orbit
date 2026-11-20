/**
 * Where the page area sits in the window, in CSS pixels. Hidden when the browser is not showing.
 */
export interface PageBounds {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
  readonly isVisible: boolean;
}
