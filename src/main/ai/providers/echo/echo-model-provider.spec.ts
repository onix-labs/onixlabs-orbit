import { ChatFileKind } from '@shared/ai/chat-file-kind';
import { ChatRole } from '@shared/ai/chat-role';
import type { ChatMessage } from '@shared/ai/chat-message';
import { ToolCallStatus } from '@shared/ai/tool-call-status';
import { describe, expect, it } from 'vitest';

import type { ModelRequest } from '../model-request';
import type { ModelStreamEvent } from '../model-stream-event';
import { ModelStreamEventKind } from '../model-stream-event-kind';
import { EchoModelProvider } from './echo-model-provider';

function message(role: ChatRole, text: string): ChatMessage {
  return { role, text, toolCalls: [], toolResults: [], replay: undefined, at: '2026-11-20T10:00:00Z' };
}

function request(messages: ReadonlyArray<ChatMessage>): ModelRequest {
  return {
    model: 'echo',
    system: '',
    messages,
    tools: [{ name: 'mail__send-message', description: 'Sends', inputSchema: {} }],
  };
}

async function collect(stream: AsyncGenerator<ModelStreamEvent>): Promise<ReadonlyArray<ModelStreamEvent>> {
  const events: Array<ModelStreamEvent> = [];
  for await (const event of stream) {
    events.push(event);
  }
  return events;
}

function textOf(events: ReadonlyArray<ModelStreamEvent>): string {
  return events
    .map((event: ModelStreamEvent): string => (event.kind === ModelStreamEventKind.Text ? event.text : ''))
    .join('');
}

describe('EchoModelProvider', (): void => {
  const provider: EchoModelProvider = new EchoModelProvider();

  it('repeats the user', async (): Promise<void> => {
    const events: ReadonlyArray<ModelStreamEvent> = await collect(
      provider.stream(request([message(ChatRole.User, 'Hello there')]), new AbortController().signal),
    );
    expect(textOf(events)).toBe('You said: Hello there');
  });

  it('says how many pictures came with the question', async (): Promise<void> => {
    const question: ChatMessage = {
      ...message(ChatRole.User, 'Look'),
      files: [{ kind: ChatFileKind.Image, name: 'a.png', mediaType: 'image/png', content: 'AAAA' }],
    };
    const events: ReadonlyArray<ModelStreamEvent> = await collect(
      provider.stream(request([question]), new AbortController().signal),
    );
    expect(textOf(events)).toBe('You said: Look (with 1 picture)');
  });

  it('calls an offered action when told to, and then says how the call ended', async (): Promise<void> => {
    const events: ReadonlyArray<ModelStreamEvent> = await collect(
      provider.stream(
        request([message(ChatRole.User, 'call mail.send-message {"subject":"Hi"}')]),
        new AbortController().signal,
      ),
    );
    expect(events[0]).toEqual({
      kind: ModelStreamEventKind.ToolCall,
      call: { id: 'echo-1', name: 'mail.send-message', input: { subject: 'Hi' } },
    });
    const after: ReadonlyArray<ModelStreamEvent> = await collect(
      provider.stream(
        request([
          {
            ...message(ChatRole.Tool, ''),
            toolResults: [
              {
                callId: 'echo-1',
                name: 'mail.send-message',
                status: ToolCallStatus.Denied,
                content: '',
                output: '',
                untrusted: false,
              },
            ],
          },
        ]),
        new AbortController().signal,
      ),
    );
    expect(textOf(after)).toBe('mail.send-message denied.');
  });

  it('only echoes a call to an action it is not offered', async (): Promise<void> => {
    const events: ReadonlyArray<ModelStreamEvent> = await collect(
      provider.stream(request([message(ChatRole.User, 'call notes.delete-note')]), new AbortController().signal),
    );
    expect(textOf(events)).toBe('You said: call notes.delete-note');
  });

  it('repeats a call until it has run the times asked, then says so', async (): Promise<void> => {
    const result: ChatMessage = {
      ...message(ChatRole.Tool, ''),
      toolResults: [
        {
          callId: 'echo-1',
          name: 'mail.send-message',
          status: ToolCallStatus.Succeeded,
          content: '',
          output: '',
          untrusted: false,
        },
      ],
    };
    const asked: ChatMessage = message(ChatRole.User, 'repeat 2 call mail.send-message {}');
    const again: ReadonlyArray<ModelStreamEvent> = await collect(
      provider.stream(request([asked, message(ChatRole.Assistant, ''), result]), new AbortController().signal),
    );
    expect(again[0]?.kind).toBe(ModelStreamEventKind.ToolCall);
    const done: ReadonlyArray<ModelStreamEvent> = await collect(
      provider.stream(
        request([asked, message(ChatRole.Assistant, ''), result, message(ChatRole.Assistant, ''), result]),
        new AbortController().signal,
      ),
    );
    expect(textOf(done)).toBe('Done after 2 calls.');
  });
});
