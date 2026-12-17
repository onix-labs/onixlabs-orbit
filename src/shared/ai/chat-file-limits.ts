import type { ChatFileLimitSet } from './chat-file-limit-set';

/**
 * How much a question may carry. Pictures stop at 5 MB, the most Anthropic takes per picture (the
 * others take more). A text file stops at 100,000 characters, about 25,000 tokens, so one file
 * cannot crowd the rest of the conversation out of a model's context; every later call sends it
 * again.
 */
export const chatFileLimits: ChatFileLimitSet = {
  filesPerQuestion: 5,
  imageBytes: 5 * 1024 * 1024,
  textLength: 100_000,
  nameLength: 255,
  imageMediaTypes: ['image/png', 'image/jpeg', 'image/gif', 'image/webp'],
};
