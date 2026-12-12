/**
 * What the page menu does to the video or sound right-clicked. Each is a state to reach, not a
 * toggle, so a message that arrives twice does no harm.
 */
export enum MediaAction {
  Play = 'play',
  Pause = 'pause',
  Mute = 'mute',
  Unmute = 'unmute',
  LoopOn = 'loop-on',
  LoopOff = 'loop-off',
  ShowControls = 'show-controls',
  HideControls = 'hide-controls',
  EnterPictureInPicture = 'enter-picture-in-picture',
  LeavePictureInPicture = 'leave-picture-in-picture',
}
