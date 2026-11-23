import { z, type ZodType } from 'zod';

import { ArticleBlockKind, type PageArticle } from './page-article';

/** The most blocks, and the longest block, an article may have. */
export const mostArticleBlocks: number = 5000;
export const longestArticleBlock: number = 20_000;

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
      }),
    )
    .max(mostArticleBlocks),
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

/** Main process to page: "what is your article?". */
export interface PageArticleQuestion {
  readonly token: string;
}

export const pageArticleQuestionSchema: ZodType<PageArticleQuestion> = z.strictObject({ token: z.uuid() });

/** Page to main process: whether the page looks like an article, for the address bar's button. */
export interface PageReaderable {
  readonly isReaderable: boolean;
}

export const pageReaderableSchema: ZodType<PageReaderable> = z.strictObject({ isReaderable: z.boolean() });
