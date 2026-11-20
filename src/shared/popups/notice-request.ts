import type { NoticePopupContent } from './notice-popup-content';

/**
 * What the main process asks a notice to show, and for how long.
 */
export interface NoticeRequest extends Omit<NoticePopupContent, 'kind' | 'sequence'> {
  readonly durationMs: number;
}
