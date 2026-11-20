/**
 * What a Notion database row says about its page.
 */
export interface ImportMetadata {
  readonly tags: ReadonlyArray<string>;
  readonly createdAt: string | undefined;
  readonly updatedAt: string | undefined;
}
