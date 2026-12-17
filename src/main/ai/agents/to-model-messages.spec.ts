import type { ChatFile } from '@shared/ai/chat-file';
import { ChatFileKind } from '@shared/ai/chat-file-kind';
import type { ChatMessage } from '@shared/ai/chat-message';
import { ChatRole } from '@shared/ai/chat-role';
import { describe, expect, it } from 'vitest';

import { withoutSentLine } from '../time/without-sent-line';
import { toModelMessages } from './to-model-messages';

function message(role: ChatRole, text: string, at: string): ChatMessage {
  return { role, text, toolCalls: [], toolResults: [], replay: undefined, at };
}

describe('toModelMessages', (): void => {
  it('starts each user message with when it was sent, in the user’s zone', (): void => {
    const messages: ReadonlyArray<ChatMessage> = toModelMessages(
      [
        message(ChatRole.User, 'Hello', '2026-11-20T09:00:00.000Z'),
        message(ChatRole.Assistant, 'Hi', '2026-11-20T09:00:01.000Z'),
        message(ChatRole.User, 'What day is it?', '2026-11-23T20:30:00.000Z'),
      ],
      'Europe/London',
    );

    expect(messages.map((each: ChatMessage): string => each.text)).toEqual([
      '[Sent Friday 20 November 2026 (2026-11-20), 09:00, Europe/London (UTC+00:00)]\nHello',
      'Hi',
      '[Sent Monday 23 November 2026 (2026-11-23), 20:30, Europe/London (UTC+00:00)]\nWhat day is it?',
    ]);
  });

  it('writes the same text on every call, so the cache holds', (): void => {
    const stored: ReadonlyArray<ChatMessage> = [message(ChatRole.User, 'Hello', '2026-11-20T09:00:00.000Z')];

    expect(toModelMessages(stored, 'UTC')).toEqual(toModelMessages(stored, 'UTC'));
  });

  it('leaves a message whose time cannot be read as it is', (): void => {
    const stored: ReadonlyArray<ChatMessage> = [message(ChatRole.User, 'Hello', '')];

    expect(toModelMessages(stored, 'UTC')[0]?.text).toBe('Hello');
  });

  it('adds text files after the question and leaves pictures for the provider', (): void => {
    const picture: ChatFile = { kind: ChatFileKind.Image, name: 'chart.png', mediaType: 'image/png', content: 'AAAA' };
    const stored: ChatMessage = {
      ...message(ChatRole.User, 'What do these say?', ''),
      files: [
        picture,
        { kind: ChatFileKind.Text, name: 'notes.md', mediaType: 'text/markdown', content: '<<fenced>>' },
      ],
    };

    const [sent] = toModelMessages([stored], 'UTC');

    expect(sent?.text).toBe('What do these say?\n\nThe user added the file “notes.md”:\n<<fenced>>');
    expect(sent?.files).toEqual([picture]);
  });

  it('names a picture instead of sending it to a service that cannot look at pictures', (): void => {
    const stored: ChatMessage = {
      ...message(ChatRole.User, 'And this?', ''),
      files: [{ kind: ChatFileKind.Image, name: 'chart.png', mediaType: 'image/png', content: 'AAAA' }],
    };

    const [sent] = toModelMessages([stored], 'UTC', false);

    expect(sent?.text).toBe(
      'And this?\n\n(The user added the picture “chart.png”, but this AI service can’t look at pictures.)',
    );
    expect(sent?.files).toBeUndefined();
  });

  it('can be taken off again for the echo provider', (): void => {
    const [first] = toModelMessages([message(ChatRole.User, 'Hello\nthere', '2026-11-20T09:00:00.000Z')], 'UTC');

    expect(withoutSentLine(first?.text ?? '')).toBe('Hello\nthere');
  });
});
