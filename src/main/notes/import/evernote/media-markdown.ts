/**
 * The Markdown that stands for an attached file in an imported note, by the file's MD5 hash.
 */
export type MediaMarkdown = (hash: string) => string;
