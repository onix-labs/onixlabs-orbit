/**
 * A command for one tab.
 */
export enum TabCommand {
  Back = 'back',
  Forward = 'forward',
  Reload = 'reload',
  ReloadIgnoringCache = 'reload-ignoring-cache',
  Stop = 'stop',
  ZoomIn = 'zoom-in',
  ZoomOut = 'zoom-out',
  ZoomReset = 'zoom-reset',
  Duplicate = 'duplicate',
  Pin = 'pin',
  Unpin = 'unpin',
  Mute = 'mute',
  Unmute = 'unmute',
  CloseOthers = 'close-others',
  Print = 'print',
  Inspect = 'inspect',
}
