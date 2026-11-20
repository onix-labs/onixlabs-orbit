import { zoomSteps } from './zoom-steps';

/**
 * The next zoom level in or out from the current one.
 * @param current The current zoom, where 1 is actual size.
 * @param zoomIn Whether to zoom in.
 * @returns Returns the next level, or the current one at either end.
 */
export function nextZoomFactor(current: number, zoomIn: boolean): number {
  if (zoomIn) {
    return zoomSteps.find((step: number): boolean => step > current + 0.001) ?? current;
  }
  return [...zoomSteps].reverse().find((step: number): boolean => step < current - 0.001) ?? current;
}
