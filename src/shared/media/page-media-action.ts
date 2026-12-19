/**
 * What Orbit asks a page's player to do: the page's own Media Session handler runs, or, when the
 * page set none for play or pause, its `<audio>` and `<video>` elements are played or paused.
 */
export enum PageMediaAction {
  Play = 'play',
  Pause = 'pause',
  NextTrack = 'nexttrack',
  PreviousTrack = 'previoustrack',
}
