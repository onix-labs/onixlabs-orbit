/**
 * Whether anything from an element up to the page itself can still scroll sideways, or asks that a
 * scroll past its edge go no further (`overscroll-behavior`), so a swipe over it belongs to the page.
 * @param from The element under the pointer.
 * @param isLeftward Whether the scroll goes to the left.
 */
export function canScrollSideways(from: Element, isLeftward: boolean): boolean {
  const root: Element | null = from.ownerDocument.scrollingElement;
  for (let element: Element | null = from; element !== null; element = parentOf(element)) {
    const style: CSSStyleDeclaration = getComputedStyle(element);
    const isRoot: boolean = element === root || element === from.ownerDocument.documentElement;
    const isScroller: boolean = isRoot
      ? style.overflowX !== 'hidden' && style.overflowX !== 'clip'
      : style.overflowX === 'auto' || style.overflowX === 'scroll';
    const room: number = element.scrollWidth - element.clientWidth;
    if (isScroller && room > 1) {
      // `scrollLeft` runs below zero in right-to-left pages.
      const isRightToLeft: boolean = style.direction === 'rtl';
      const start: number = isRightToLeft ? room + element.scrollLeft : element.scrollLeft;
      if (isLeftward ? start > 1 : start < room - 1) {
        return true;
      }
    }
    if ((isRoot || isScroller) && (style.overscrollBehaviorX === 'none' || style.overscrollBehaviorX === 'contain')) {
      return true;
    }
  }
  return false;
}

function parentOf(element: Element): Element | null {
  if (element.parentElement !== null) {
    return element.parentElement;
  }
  const root: Node = element.getRootNode();
  return root instanceof ShadowRoot ? root.host : null;
}
