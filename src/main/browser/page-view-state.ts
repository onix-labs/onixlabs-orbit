/**
 * What a page reports about itself as it loads and navigates.
 */
export interface PageViewState {
  readonly url: string;
  readonly title: string;
  readonly faviconUrl: string | undefined;
  readonly isLoading: boolean;
  readonly canGoBack: boolean;
  readonly canGoForward: boolean;
  readonly isAudible: boolean;
}
