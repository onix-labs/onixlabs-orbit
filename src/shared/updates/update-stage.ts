/**
 * How far Orbit has got with updating itself.
 */
export enum UpdateStage {
  /** This copy can't update itself: it isn't a release, or it can't be replaced where it is. */
  Unavailable = 'unavailable',
  /** Nothing has been looked for since Orbit opened. */
  Idle = 'idle',
  Checking = 'checking',
  UpToDate = 'up-to-date',
  /** A newer version is out, and downloads once the user asks: macOS will want a password for it. */
  Available = 'available',
  Downloading = 'downloading',
  /** Downloaded and checked: it goes in when Orbit next closes or restarts. */
  Ready = 'ready',
  Failed = 'failed',
}
