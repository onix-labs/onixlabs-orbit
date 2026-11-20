import { describeOrigin } from '@shared/browser/describe-origin';
import type { SignInWindowState } from '@shared/browser/sign-in-window-state';

/**
 * What a sign-in window's address strip shows for its page.
 * @param url The page's address.
 * @param title The page's title.
 * @param isLoading Whether it is loading.
 * @returns Returns the strip's state.
 */
export function describeSignInPage(url: string, title: string, isLoading: boolean): SignInWindowState {
  return {
    url,
    origin: describeOrigin(url),
    isSecure: url.startsWith('https://'),
    title,
    isLoading,
  };
}
