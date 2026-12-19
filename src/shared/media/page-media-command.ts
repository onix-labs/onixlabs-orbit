import type { PageMediaAction } from './page-media-action';

/** Main process to page: run one of the page's media actions. */
export interface PageMediaCommand {
  readonly action: PageMediaAction;
}
