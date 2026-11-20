/**
 * Where to open a window that belongs to another, and its background while it loads.
 */
export interface ChildWindowOptions {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
  readonly backgroundColor: string;
}
