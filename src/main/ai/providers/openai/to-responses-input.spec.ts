import { ChatFileKind } from '@shared/ai/chat-file-kind';
import type { ChatMessage } from '@shared/ai/chat-message';
import { ChatRole } from '@shared/ai/chat-role';
import { describe, expect, it } from 'vitest';

import { toResponsesInput } from './to-responses-input';

const question: ChatMessage = {
  role: ChatRole.User,
  text: 'What does the chart show?',
  toolCalls: [],
  toolResults: [],
  replay: undefined,
  at: '',
};

describe('toResponsesInput', (): void => {
  it('sends a picture as an input_image beside the words', (): void => {
    const messages: ReadonlyArray<ChatMessage> = [
      { ...question, files: [{ kind: ChatFileKind.Image, name: 'c.webp', mediaType: 'image/webp', content: 'AAAA' }] },
    ];

    expect(toResponsesInput(messages)).toEqual([
      {
        role: 'user',
        content: [
          { type: 'input_text', text: 'What does the chart show?' },
          { type: 'input_image', image_url: 'data:image/webp;base64,AAAA' },
        ],
      },
    ]);
  });

  it('keeps a question without pictures a plain string', (): void => {
    expect(toResponsesInput([question])).toEqual([{ role: 'user', content: 'What does the chart show?' }]);
  });
});
