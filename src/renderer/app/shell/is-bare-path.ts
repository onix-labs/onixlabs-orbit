const barePaths: ReadonlyArray<string> = ['/popup', '/browser/sign-in-window', '/todos/quick-add'];

/**
 * Whether a window's page is drawn without Orbit's strips: pop-up windows, the address strip of a
 * sign-in window, and the quick-add window.
 * @param pathname The page's path.
 * @returns Returns `true` when it is.
 */
export function isBarePath(pathname: string): boolean {
  return barePaths.some((path: string): boolean => pathname === path || pathname.startsWith(`${path}/`));
}
