import { ChatFileKind } from '@shared/ai/chat-file-kind';
import type { ChatMessage } from '@shared/ai/chat-message';
import { ChatRole } from '@shared/ai/chat-role';
import { describe, expect, it } from 'vitest';

import { toAnthropicMessages } from './to-anthropic-messages';

const question: ChatMessage = {
  role: ChatRole.User,
  text: 'What does the chart show?',
  toolCalls: [],
  toolResults: [],
  replay: undefined,
  at: '',
};

describe('toAnthropicMessages', (): void => {
  it('sends a picture as a base64 image block before the words', (): void => {
    const messages: ReadonlyArray<ChatMessage> = [
      { ...question, files: [{ kind: ChatFileKind.Image, name: 'c.png', mediaType: 'image/png', content: 'AAAA' }] },
    ];

    expect(toAnthropicMessages(messages)).toEqual([
      {
        role: 'user',
        content: [
          { type: 'image', source: { type: 'base64', media_type: 'image/png', data: 'AAAA' } },
          { type: 'text', text: 'What does the chart show?' },
        ],
      },
    ]);
  });

  it('sends a question without pictures as text alone', (): void => {
    expect(toAnthropicMessages([question])).toEqual([
      { role: 'user', content: [{ type: 'text', text: 'What does the chart show?' }] },
    ]);
  });
});
