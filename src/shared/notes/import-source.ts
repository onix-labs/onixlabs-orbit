/**
 * What the user is importing from.
 */
export enum ImportSource {
  /** A folder of Markdown, text and HTML files; its folders become notebooks. */
  Folder = 'folder',
  /** A Notion "Markdown & CSV" export: the .zip Notion sends, or the folder it unzips to. */
  Notion = 'notion',
  /** One or more Evernote exports (`.enex` files); each becomes a notebook. */
  Evernote = 'evernote',
  /** The Notes app on this Mac, read through its scripting interface; Macs only. */
  AppleNotes = 'apple-notes',
}
