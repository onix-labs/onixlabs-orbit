import type { PageTextResult } from './page-text-result';

/**
 * A request for a page's text that is waiting for its answer.
 */
export interface PageTextRequest {
  readonly contentsId: number;
  resolve(text: PageTextResult): void;
  reject(error: Error): void;
}
