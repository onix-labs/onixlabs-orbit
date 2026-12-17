/** How far a picture shown in the editor has got. */
export enum PictureStatus {
  /** Still on its way from the main process. */
  Loading = 'loading',
  /** Ready to draw. */
  Ready = 'ready',
  /** Not there: deleted, never copied over, or not a valid attachment. */
  Missing = 'missing',
}
