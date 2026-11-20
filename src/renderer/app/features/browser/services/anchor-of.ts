import type { PopupAnchor } from '@shared/popups/popup-anchor';

/**
 * Where an element is in the window, for a pop-up that opens from it.
 * @param element The element, such as a button.
 * @returns Returns its box, in CSS pixels from the window's top left.
 */
export function anchorOf(element: Element): PopupAnchor {
  const box: DOMRect = element.getBoundingClientRect();
  return { x: Math.max(box.x, 0), y: Math.max(box.y, 0), width: box.width, height: box.height };
}
