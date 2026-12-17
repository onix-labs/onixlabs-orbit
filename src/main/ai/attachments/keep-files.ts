import type { AiPreset } from '@shared/ai/ai-preset';
import type { ChatFile } from '@shared/ai/chat-file';
import { ChatFileKind } from '@shared/ai/chat-file-kind';
import { findAiPreset } from '@shared/ai/find-ai-preset';
import { readsImages } from '@shared/ai/reads-images';

import { AiSetupError } from '../ai-setup-error';
import { wrapUntrusted } from '../untrusted/wrap-untrusted';

/**
 * Readies the files the user added to a question to keep with it. A file from disk may have been
 * written by anyone (a download, a forwarded document), so a text file is fenced as untrusted, as an
 * attached page is. Pictures are refused, with what to do instead, when the agent's service can't
 * look at them.
 * @param files The files, as the window sent them.
 * @param preset The agent's service.
 * @param nonce Makes a fresh random fence marker.
 * @returns Returns the files to keep.
 */
export function keepFiles(
  files: ReadonlyArray<ChatFile>,
  preset: AiPreset,
  nonce: () => string,
): ReadonlyArray<ChatFile> {
  if (files.some((file: ChatFile): boolean => file.kind === ChatFileKind.Image) && !readsImages(preset)) {
    throw new AiSetupError(
      `${findAiPreset(preset).label} can’t look at pictures in Orbit. Remove the picture, or choose Claude, ChatGPT, Gemini or Grok for this agent in Assistant settings.`,
    );
  }
  return files.map((file: ChatFile): ChatFile =>
    file.kind === ChatFileKind.Text ? { ...file, content: wrapUntrusted('file', file.content, nonce()) } : file,
  );
}
