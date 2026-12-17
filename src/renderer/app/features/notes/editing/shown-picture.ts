import type { PictureStatus } from './picture-status';

/** A picture the editor draws in place of (or below) its `![alt](source)`. */
export interface ShownPicture {
  /** The address as written in the Markdown. */
  readonly source: string;
  readonly alt: string;
  readonly status: PictureStatus;
  /** What to draw, once {@link status} is `Ready`. */
  readonly url: string | undefined;
}
