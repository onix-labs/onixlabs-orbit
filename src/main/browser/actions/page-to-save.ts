/**
 * A tab's page to keep in notes: its title and address, and its `webContents` id to ask it for its
 * article and fetch its pictures through.
 */
export interface PageToSave {
  readonly title: string;
  readonly url: string;
  readonly contentsId: number | undefined;
}
