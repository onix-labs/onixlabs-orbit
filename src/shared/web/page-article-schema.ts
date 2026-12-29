import * as z from 'zod';
import type { ZodType } from 'zod';

import { type ArticleBlock, ArticleBlockKind, type PageArticle } from './page-article';

/** The most blocks, and the longest block, an article may have. */
export const mostArticleBlocks: number = 5000;
export const longestArticleBlock: number = 20_000;
/** The most pictures an article brings, and the longest address one may have. */
export const mostArticlePictures: number = 40;
export const longestPictureAddress: number = 2048;

const pictureAddress: ZodType<string> = z
  .string()
  .max(longestPictureAddress)
  .refine((address: string): boolean => {
    try {
      const url: URL = new URL(address);
      return url.protocol === 'https:' || url.protocol === 'http:';
    } catch {
      return false;
    }
  }, 'Not a web address.');

/** Checks a {@link PageArticle}. */
export const pageArticleSchema: ZodType<PageArticle> = z.strictObject({
  title: z.string().max(1000),
  byline: z.string().max(500).optional(),
  siteName: z.string().max(200).optional(),
  lang: z
    .string()
    .max(35)
    .regex(/^[A-Za-z0-9-]*$/)
    .optional(),
  isRightToLeft: z.boolean(),
  blocks: z
    .array(
      z.strictObject({
        kind: z.enum(ArticleBlockKind),
        level: z.number().int().min(1).max(3).optional(),
        text: z.string().max(longestArticleBlock),
        source: pictureAddress.optional(),
      }),
    )
    .max(mostArticleBlocks)
    .refine(
      (blocks: ReadonlyArray<ArticleBlock>): boolean =>
        blocks.filter((block: ArticleBlock): boolean => block.kind === ArticleBlockKind.Picture).length <=
        mostArticlePictures,
      'Too many pictures.',
    ),
});

/** A page's answer to "what is your article?", quoting the token it was asked with. */
export interface PageArticleAnswer {
  readonly token: string;
  /** `null` when the page has no article. */
  readonly article: PageArticle | null;
}

export const pageArticleAnswerSchema: ZodType<PageArticleAnswer> = z.strictObject({
  token: z.uuid(),
  article: pageArticleSchema.nullable(),
});

/**
 * Main process to page: "what is your article?", with the pictures' addresses only when saving it
 * (reader view shows text alone).
 */
export interface PageArticleQuestion {
  readonly token: string;
  readonly withPictures?: boolean | undefined;
}

export const pageArticleQuestionSchema: ZodType<PageArticleQuestion> = z.strictObject({
  token: z.uuid(),
  withPictures: z.boolean().optional(),
});

/** Page to main process: whether the page looks like an article, for the address bar's button. */
export interface PageReaderable {
  readonly isReaderable: boolean;
}

export const pageReaderableSchema: ZodType<PageReaderable> = z.strictObject({ isReaderable: z.boolean() });
