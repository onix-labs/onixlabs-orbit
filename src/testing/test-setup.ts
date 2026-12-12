// Runs before every renderer spec: fills the gaps between jsdom and Chromium.
import { InertResizeObserver } from './inert-resize-observer';

if (!('ResizeObserver' in globalThis)) {
  Reflect.set(globalThis, 'ResizeObserver', InertResizeObserver);
}

// jsdom lays nothing out, so text ranges have no boxes; CodeMirror (the notes editor) measures them.
if (!('getClientRects' in Range.prototype)) {
  Reflect.set(Range.prototype, 'getClientRects', (): ReadonlyArray<DOMRect> => []);
}
if (!('getBoundingClientRect' in Range.prototype)) {
  Reflect.set(Range.prototype, 'getBoundingClientRect', (): DOMRect => new DOMRect());
}
