import { PopupPlacement } from '@shared/popups/popup-placement';
import { describe, expect, it } from 'vitest';

import { placePopup } from './place-popup';
import type { ScreenRectangle } from './screen-rectangle';

describe('placePopup', (): void => {
  const workArea: ScreenRectangle = { x: 0, y: 25, width: 1440, height: 875 };
  const button: ScreenRectangle = { x: 100, y: 60, width: 32, height: 32 };

  it("opens below a button, its panel lined up with the button's left edge", (): void => {
    expect(placePopup(button, 216, 316, PopupPlacement.BelowStart, workArea, 8)).toEqual({
      x: 92,
      y: 84,
      width: 216,
      height: 316,
    });
  });

  it("lines the panel up with the button's right edge when asked", (): void => {
    const endButton: ScreenRectangle = { x: 600, y: 60, width: 32, height: 32 };
    expect(placePopup(endButton, 216, 116, PopupPlacement.BelowEnd, workArea, 8)).toEqual({
      x: 424,
      y: 84,
      width: 216,
      height: 116,
    });
  });

  it('opens beside a button at the foot of the side strip, their bottoms lined up', (): void => {
    const foot: ScreenRectangle = { x: 8, y: 800, width: 72, height: 64 };
    // The panel starts at the anchor's right edge and ends at its bottom; the window adds the shadow.
    expect(placePopup(foot, 216, 216, PopupPlacement.EndBottom, workArea, 8)).toEqual({
      x: 72,
      y: 656,
      width: 216,
      height: 216,
    });
  });

  it('centres a prompt under its anchor', (): void => {
    const page: ScreenRectangle = { x: 100, y: 100, width: 800, height: 0 };
    expect(placePopup(page, 316, 216, PopupPlacement.BelowCenter, workArea, 8).x).toBe(100 + (800 - 300) / 2 - 8);
  });

  it('keeps the pop-up on the screen horizontally', (): void => {
    const nearRight: ScreenRectangle = { x: 1420, y: 60, width: 16, height: 16 };
    const placed: ScreenRectangle = placePopup(nearRight, 216, 116, PopupPlacement.BelowStart, workArea, 8);
    expect(placed.x + placed.width - 8).toBe(1440);
  });

  it('opens upwards when there is no room below', (): void => {
    const low: ScreenRectangle = { x: 100, y: 800, width: 32, height: 32 };
    const placed: ScreenRectangle = placePopup(low, 216, 316, PopupPlacement.BelowStart, workArea, 8);
    expect(placed.y + 8 + 300).toBe(800);
  });

  it('opens a context menu to the left of the pointer near the right edge', (): void => {
    const pointer: ScreenRectangle = { x: 1400, y: 300, width: 0, height: 0 };
    const placed: ScreenRectangle = placePopup(pointer, 216, 116, PopupPlacement.Pointer, workArea, 8);
    expect(placed.x + 8).toBe(1400 - 200);
    expect(placed.y + 8).toBe(300);
  });

  it('puts a status over its anchor, at the anchor’s left', (): void => {
    const pageFoot: ScreenRectangle = { x: 100, y: 700, width: 0, height: 0 };
    const placed: ScreenRectangle = placePopup(pageFoot, 316, 44, PopupPlacement.AboveStart, workArea, 8);
    expect(placed.x + 8).toBe(100);
    expect(placed.y + 44 - 8).toBe(700);
  });

  it('never makes the pop-up taller than the screen', (): void => {
    const placed: ScreenRectangle = placePopup(button, 216, 2000, PopupPlacement.BelowStart, workArea, 8);
    expect(placed.height).toBe(875 + 16);
    expect(placed.y + 8).toBe(25);
  });
});
