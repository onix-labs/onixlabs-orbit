/** Reader view's typeface. */
export enum ReaderFont {
  Serif = 'serif',
  Sans = 'sans',
}

/** Reader view's colours. */
export enum ReaderTheme {
  /** Orbit's own light or dark, as the window is. */
  Auto = 'auto',
  Light = 'light',
  Sepia = 'sepia',
  Dark = 'dark',
}

/** How reader view shows articles, kept with the browser's preferences. */
export interface ReaderStyle {
  readonly font: ReaderFont;
  /** The text size, from 1 (smallest) to 5. */
  readonly size: number;
  readonly theme: ReaderTheme;
}
