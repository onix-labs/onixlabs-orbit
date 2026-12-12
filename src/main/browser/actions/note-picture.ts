/**
 * A picture as `notes.create-note-with-pictures` takes it: its name and an image `data:` address.
 */
export interface NotePicture {
  readonly fileName: string;
  readonly dataUrl: string;
}
