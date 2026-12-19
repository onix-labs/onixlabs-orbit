/** What the media player's buttons ask of the sound playing. */
export enum NowPlayingCommand {
  /** Play when paused, pause when playing. */
  Toggle = 'toggle',
  Next = 'next',
  Previous = 'previous',
  /** Mute when sounding, unmute when muted. */
  ToggleMute = 'toggle-mute',
  /** Go to the tab or docked app playing. */
  Show = 'show',
}
