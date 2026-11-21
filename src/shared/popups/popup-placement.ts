/**
 * Where a pop-up goes relative to what it opened from. Each flips to the other side when it would
 * not fit on the screen.
 */
export enum PopupPlacement {
  /** Under the anchor, starting at its left edge: menus from buttons, address suggestions. */
  BelowStart = 'below-start',
  /** Under the anchor, ending at its right edge: menus from buttons at the end of a strip. */
  BelowEnd = 'below-end',
  /** Centred under the anchor: prompts and notices about the page. */
  BelowCenter = 'below-center',
  /** Beside the pointer, as context menus open. */
  Pointer = 'pointer',
  /** Over the anchor, starting at its left edge: the link address at the foot of the page. */
  AboveStart = 'above-start',
  /** Beside the anchor on its end side, their bottoms lined up: menus from the side strip's foot. */
  EndBottom = 'end-bottom',
}
