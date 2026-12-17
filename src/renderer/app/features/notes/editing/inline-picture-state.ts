import type { DecorationSet } from '@codemirror/view';

import type { FoundPicture } from './found-picture';

/** The pictures in a note, and how the editor draws them now. */
export interface InlinePictureState {
  /** Every picture, in order; found again only when the text changes. */
  readonly found: ReadonlyArray<FoundPicture>;
  readonly decorations: DecorationSet;
}
