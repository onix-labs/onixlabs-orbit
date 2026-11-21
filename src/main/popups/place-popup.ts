import { PopupPlacement } from '@shared/popups/popup-placement';

import type { ScreenRectangle } from './screen-rectangle';

/**
 * Where to put a pop-up of the given size next to its anchor so it stays on the screen. Ported from
 * Neo. `inset` is the margin round the visible panel that the pop-up's shadow is drawn in: the
 * panel, not the window, is lined up with the anchor. The result is in whole pixels and never
 * larger than the work area.
 * @param anchor What the pop-up opened from, on the screen.
 * @param width The pop-up's width, shadow included.
 * @param height The pop-up's height, shadow included.
 * @param placement Where it goes relative to the anchor.
 * @param workArea The usable part of the screen the anchor is on.
 * @param inset The shadow margin.
 * @returns Returns the window's bounds.
 */
export function placePopup(
  anchor: ScreenRectangle,
  width: number,
  height: number,
  placement: PopupPlacement,
  workArea: ScreenRectangle,
  inset: number,
): ScreenRectangle {
  const panelWidth: number = Math.min(width - 2 * inset, workArea.width);
  const panelHeight: number = Math.min(height - 2 * inset, workArea.height);
  const right: number = workArea.x + workArea.width;
  const bottom: number = workArea.y + workArea.height;
  const anchorRight: number = anchor.x + anchor.width;
  const anchorBottom: number = anchor.y + anchor.height;

  let x: number;
  let y: number;
  switch (placement) {
    case PopupPlacement.BelowEnd:
      x = anchorRight - panelWidth;
      y = anchorBottom;
      break;
    case PopupPlacement.BelowCenter:
      x = anchor.x + (anchor.width - panelWidth) / 2;
      y = anchorBottom;
      break;
    case PopupPlacement.Pointer:
      x = anchorRight + panelWidth <= right ? anchorRight : anchor.x - panelWidth;
      y = anchor.y;
      break;
    case PopupPlacement.BelowStart:
      x = anchor.x;
      y = anchorBottom;
      break;
    case PopupPlacement.AboveStart:
      x = anchor.x;
      y = anchor.y - panelHeight;
      break;
    case PopupPlacement.EndBottom:
      x = anchorRight;
      y = anchorBottom - panelHeight;
      break;
  }

  // Not enough room below: open upwards from the anchor instead, if that fits better.
  if (y + panelHeight > bottom) {
    const above: number = (placement === PopupPlacement.Pointer ? anchorBottom : anchor.y) - panelHeight;
    if (above >= workArea.y || anchor.y - workArea.y > bottom - anchorBottom) {
      y = above;
    }
  }

  x = Math.min(Math.max(x, workArea.x), right - panelWidth);
  y = Math.min(Math.max(y, workArea.y), bottom - panelHeight);
  return {
    x: Math.round(x - inset),
    y: Math.round(y - inset),
    width: Math.round(panelWidth + 2 * inset),
    height: Math.round(panelHeight + 2 * inset),
  };
}
