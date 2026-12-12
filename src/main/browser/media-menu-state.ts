/**
 * The state of the video or sound right-clicked, as Chromium reports it, for the page menu's
 * play, mute, loop, controls and picture-in-picture items.
 */
export interface MediaMenuState {
  readonly isPaused: boolean;
  readonly isMuted: boolean;
  readonly hasAudio: boolean;
  readonly isLooping: boolean;
  readonly canLoop: boolean;
  readonly isControlsVisible: boolean;
  readonly canToggleControls: boolean;
  readonly canShowPictureInPicture: boolean;
  readonly isShowingPictureInPicture: boolean;
  /** The element failed to load or play; nothing can be done to it. */
  readonly isInError: boolean;
}
