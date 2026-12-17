import { ChatFileKind } from '@shared/ai/chat-file-kind';
import type { ChatMessage } from '@shared/ai/chat-message';
import { ChatRole } from '@shared/ai/chat-role';
import { describe, expect, it } from 'vitest';

import { estimateMessageTokens } from './estimate-message-tokens';

const question: ChatMessage = {
  role: ChatRole.User,
  text: 'abcdef',
  toolCalls: [],
  toolResults: [],
  replay: undefined,
  at: '',
};

describe('estimateMessageTokens', (): void => {
  it('counts a picture by what services charge for one, not by its base64 length', (): void => {
    const withPicture: ChatMessage = {
      ...question,
      files: [{ kind: ChatFileKind.Image, name: 'a.png', mediaType: 'image/png', content: 'A'.repeat(3_000_000) }],
    };

    expect(estimateMessageTokens(question)).toBe(2);
    expect(estimateMessageTokens(withPicture)).toBe(1802);
  });
});
