import { MediaAction } from '@shared/browser/media-action';

import type { MediaMenuState } from '../media-menu-state';
import { PageMenuCommand } from './page-menu-command';

/**
 * What a page menu choice does to the video or sound right-clicked: the state it reaches, from the
 * state the menu showed (Loop on a looping video turns looping off).
 * @param choice The item chosen.
 * @param media The video's or sound's state when right-clicked, or `undefined` when there was none.
 * @returns Returns the action, or `undefined` when the choice isn't one of the media items.
 */
export function mediaActionFor(choice: string | undefined, media: MediaMenuState | undefined): MediaAction | undefined {
  if (media === undefined) {
    return undefined;
  }
  switch (choice) {
    case PageMenuCommand.PlayMedia:
      return MediaAction.Play;
    case PageMenuCommand.PauseMedia:
      return MediaAction.Pause;
    case PageMenuCommand.MuteMedia:
      return MediaAction.Mute;
    case PageMenuCommand.UnmuteMedia:
      return MediaAction.Unmute;
    case PageMenuCommand.LoopMedia:
      return media.isLooping ? MediaAction.LoopOff : MediaAction.LoopOn;
    case PageMenuCommand.ShowMediaControls:
      return media.isControlsVisible ? MediaAction.HideControls : MediaAction.ShowControls;
    case PageMenuCommand.PictureInPicture:
      return media.isShowingPictureInPicture ? MediaAction.LeavePictureInPicture : MediaAction.EnterPictureInPicture;
    default:
      return undefined;
  }
}
