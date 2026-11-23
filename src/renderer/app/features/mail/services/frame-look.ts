/**
 * How the reading pane's frame shows a message: in dark colours or as sent, and how large.
 */
export interface FrameLook {
  readonly isDark: boolean;
  /** 1 for as sent; 0.5 to 2. */
  readonly zoom: number;
}
