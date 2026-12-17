import { ChatFileKind } from '@shared/ai/chat-file-kind';
import type { ChatMessage } from '@shared/ai/chat-message';
import { ChatRole } from '@shared/ai/chat-role';
import { describe, expect, it } from 'vitest';

import { toOpenAiMessages } from './to-openai-messages';

const question: ChatMessage = {
  role: ChatRole.User,
  text: 'What does the chart show?',
  toolCalls: [],
  toolResults: [],
  replay: undefined,
  at: '',
};

describe('toOpenAiMessages', (): void => {
  it('sends a picture as an image_url data URL beside the words', (): void => {
    const messages: ReadonlyArray<ChatMessage> = [
      { ...question, files: [{ kind: ChatFileKind.Image, name: 'c.jpg', mediaType: 'image/jpeg', content: 'AAAA' }] },
    ];

    expect(toOpenAiMessages('Be brief.', messages)[1]).toEqual({
      role: 'user',
      content: [
        { type: 'text', text: 'What does the chart show?' },
        { type: 'image_url', image_url: { url: 'data:image/jpeg;base64,AAAA' } },
      ],
    });
  });

  it('keeps a question without pictures a plain string', (): void => {
    expect(toOpenAiMessages('Be brief.', [question])[1]).toEqual({
      role: 'user',
      content: 'What does the chart show?',
    });
  });
});
