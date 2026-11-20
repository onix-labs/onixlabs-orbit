import type { CaretPoint } from './caret-point';

const copied: ReadonlyArray<string> = [
  'box-sizing',
  'width',
  'padding-top',
  'padding-right',
  'padding-bottom',
  'padding-left',
  'border-top-width',
  'border-right-width',
  'border-bottom-width',
  'border-left-width',
  'font-family',
  'font-size',
  'font-weight',
  'font-style',
  'letter-spacing',
  'line-height',
  'tab-size',
  'text-indent',
  'text-transform',
  'word-spacing',
];

/**
 * Measures where a text box draws a character, by laying out a hidden copy of its text up to that
 * point with the same font and wrapping. Text boxes do not report this themselves.
 * @param area The text box.
 * @param index The character's position.
 * @returns Returns the point just below the character's line, relative to the visible box.
 */
export function caretPointOf(area: HTMLTextAreaElement, index: number): CaretPoint {
  const style: CSSStyleDeclaration = getComputedStyle(area);
  const mirror: HTMLDivElement = document.createElement('div');
  for (const property of copied) {
    mirror.style.setProperty(property, style.getPropertyValue(property));
  }
  mirror.style.position = 'absolute';
  mirror.style.visibility = 'hidden';
  mirror.style.whiteSpace = 'pre-wrap';
  mirror.style.overflowWrap = 'break-word';
  mirror.style.top = '0';
  mirror.style.left = '-9999px';
  mirror.textContent = area.value.slice(0, index);
  const marker: HTMLSpanElement = document.createElement('span');
  marker.textContent = '​';
  mirror.appendChild(marker);
  document.body.appendChild(mirror);
  const lineHeight: number = Number.parseFloat(style.lineHeight) || Number.parseFloat(style.fontSize) * 1.5 || 20;
  const point: CaretPoint = {
    top: marker.offsetTop - area.scrollTop + lineHeight,
    left: Math.min(marker.offsetLeft - area.scrollLeft, Math.max(0, area.clientWidth - 240)),
  };
  mirror.remove();
  return point;
}
