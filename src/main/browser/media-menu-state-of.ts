import type { MediaMenuState } from './media-menu-state';

/**
 * Reads the page menu's media state from what Chromium reports for a right-click.
 * @param flags Chromium's flags for the media element.
 * @returns Returns the state.
 */
export function mediaMenuStateOf(flags: Electron.MediaFlags): MediaMenuState {
  return {
    isPaused: flags.isPaused,
    isMuted: flags.isMuted,
    hasAudio: flags.hasAudio,
    isLooping: flags.isLooping,
    canLoop: flags.canLoop,
    isControlsVisible: flags.isControlsVisible,
    canToggleControls: flags.canToggleControls,
    canShowPictureInPicture: flags.canShowPictureInPicture,
    isShowingPictureInPicture: flags.isShowingPictureInPicture,
    isInError: flags.inError,
  };
}
