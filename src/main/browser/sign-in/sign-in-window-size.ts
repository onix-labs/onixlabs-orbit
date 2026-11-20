import type { ChildWindowOptions } from '../../windows/child-window-options';

const defaultWidth: number = 520;
const defaultHeight: number = 680;

/**
 * Where a sign-in window opens: the size the page asked for (within reason), centred over the
 * window that opened it, plus room for the address strip.
 * @param parent The opening window's bounds.
 * @param requestedWidth The width the page asked for, if any.
 * @param requestedHeight The height the page asked for, if any.
 * @param stripHeight The address strip's height.
 * @param backgroundColor The background while it loads.
 * @returns Returns the window's options.
 */
export function signInWindowSize(
  parent: Electron.Rectangle,
  requestedWidth: number | undefined,
  requestedHeight: number | undefined,
  stripHeight: number,
  backgroundColor: string,
): ChildWindowOptions {
  const width: number = clamp(requestedWidth ?? defaultWidth, 320, 1200);
  const height: number = clamp(requestedHeight ?? defaultHeight, 240, 1000) + stripHeight;
  return {
    x: Math.round(parent.x + (parent.width - width) / 2),
    y: Math.round(parent.y + Math.max(0, (parent.height - height) / 3)),
    width,
    height,
    backgroundColor,
  };
}

function clamp(value: number, lowest: number, highest: number): number {
  return Math.min(Math.max(Math.round(value), lowest), highest);
}
