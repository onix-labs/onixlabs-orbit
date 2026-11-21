/**
 * A screen or window a page may be shown, as the operating system lists it.
 */
export interface ScreenSource {
  /** The capturer's id for it, such as `screen:0:0` or `window:1234:0`. */
  readonly id: string;
  readonly name: string;
}
