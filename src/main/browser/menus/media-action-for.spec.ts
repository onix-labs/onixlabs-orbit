import { MediaAction } from '@shared/browser/media-action';
import { describe, expect, it } from 'vitest';

import type { MediaMenuState } from '../media-menu-state';
import { mediaActionFor } from './media-action-for';
import { PageMenuCommand } from './page-menu-command';

const video: MediaMenuState = {
  isPaused: false,
  isMuted: false,
  hasAudio: true,
  isLooping: false,
  canLoop: true,
  isControlsVisible: true,
  canToggleControls: true,
  canShowPictureInPicture: true,
  isShowingPictureInPicture: false,
  isInError: false,
};

describe('mediaActionFor', (): void => {
  it('turns looping, the controls and picture-in-picture to the other state from the one shown', (): void => {
    expect(mediaActionFor(PageMenuCommand.LoopMedia, video)).toBe(MediaAction.LoopOn);
    expect(mediaActionFor(PageMenuCommand.LoopMedia, { ...video, isLooping: true })).toBe(MediaAction.LoopOff);
    expect(mediaActionFor(PageMenuCommand.ShowMediaControls, video)).toBe(MediaAction.HideControls);
    expect(mediaActionFor(PageMenuCommand.PictureInPicture, video)).toBe(MediaAction.EnterPictureInPicture);
    expect(mediaActionFor(PageMenuCommand.PictureInPicture, { ...video, isShowingPictureInPicture: true })).toBe(
      MediaAction.LeavePictureInPicture,
    );
  });

  it('plays, pauses, mutes and unmutes as chosen', (): void => {
    expect(mediaActionFor(PageMenuCommand.PlayMedia, video)).toBe(MediaAction.Play);
    expect(mediaActionFor(PageMenuCommand.PauseMedia, video)).toBe(MediaAction.Pause);
    expect(mediaActionFor(PageMenuCommand.MuteMedia, video)).toBe(MediaAction.Mute);
    expect(mediaActionFor(PageMenuCommand.UnmuteMedia, video)).toBe(MediaAction.Unmute);
  });

  it('does nothing for other items, or with no video or sound', (): void => {
    expect(mediaActionFor(PageMenuCommand.Copy, video)).toBeUndefined();
    expect(mediaActionFor(PageMenuCommand.PlayMedia, undefined)).toBeUndefined();
  });
});
