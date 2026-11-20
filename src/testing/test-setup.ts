// Runs before every renderer spec: fills the gaps between jsdom and Chromium.
import { InertResizeObserver } from './inert-resize-observer';

if (!('ResizeObserver' in globalThis)) {
  Reflect.set(globalThis, 'ResizeObserver', InertResizeObserver);
}
