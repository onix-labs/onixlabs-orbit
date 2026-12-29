import type { ChatMessage } from '@shared/ai/chat-message';
import type { ChatReplay } from '@shared/ai/chat-replay';
import { ChatRole } from '@shared/ai/chat-role';
import { ToolCallStatus } from '@shared/ai/tool-call-status';
import { describe, expect, it } from 'vitest';
import * as z from 'zod';

import { streamOf } from '../../testing/stream-of';
import type { FetchFunction } from '../fetch-function';
import { ModelFinishReason } from '../model-finish-reason';
import type { ModelStreamEvent } from '../model-stream-event';
import { ModelStreamEventKind } from '../model-stream-event-kind';
import { OpenAiResponsesProvider } from './openai-responses-provider';

function event(data: Readonly<Record<string, unknown>>): string {
  return `event: ${String(data['type'])}\ndata: ${JSON.stringify(data)}\n\n`;
}

const reasoning: Readonly<Record<string, unknown>> = {
  type: 'reasoning',
  id: 'rs_1',
  summary: [],
  encrypted_content: 'enc',
};
const call: Readonly<Record<string, unknown>> = {
  type: 'function_call',
  id: 'fc_1',
  call_id: 'call_1',
  name: 'todos__create-todo',
  arguments: '{"title":"Milk"}',
  status: 'completed',
};

describe('OpenAiResponsesProvider', (): void => {
  it('streams text, takes tool calls from function_call items, and replays the output', async (): Promise<void> => {
    const sent: Array<{ readonly url: string; readonly body: Readonly<Record<string, unknown>> }> = [];
    const fetch: FetchFunction = async (url: string, init: RequestInit): Promise<Response> => {
      sent.push({
        url,
        body: z.record(z.string(), z.unknown()).parse(JSON.parse(typeof init.body === 'string' ? init.body : '{}')),
      });
      return Promise.resolve(
        new Response(
          streamOf([
            event({ type: 'response.created', response: {} }),
            event({ type: 'response.output_item.done', output_index: 0, item: reasoning }),
            event({ type: 'response.output_text.delta', item_id: 'msg_1', output_index: 1, delta: 'Adding' }),
            event({
              type: 'response.output_item.added',
              output_index: 2,
              item: { ...call, arguments: '', status: 'in_progress' },
            }),
            event({ type: 'response.function_call_arguments.delta', item_id: 'fc_1', output_index: 2, delta: '{"ti' }),
            event({ type: 'response.output_item.done', output_index: 2, item: call }),
            event({
              type: 'response.completed',
              response: { status: 'completed', usage: { input_tokens: 30, output_tokens: 9, total_tokens: 39 } },
            }),
          ]),
        ),
      );
    };
    const provider: OpenAiResponsesProvider = new OpenAiResponsesProvider(
      'https://api.openai.com/v1',
      'sk-test',
      fetch,
    );
    const user: ChatMessage = {
      role: ChatRole.User,
      text: 'Add milk',
      toolCalls: [],
      toolResults: [],
      replay: undefined,
      at: '',
    };
    const events: Array<ModelStreamEvent> = [];
    for await (const streamed of provider.stream(
      {
        model: 'gpt-6.2-sol',
        system: 'Be brief.',
        messages: [user],
        tools: [{ name: 'todos__create-todo', description: 'Adds.', inputSchema: { type: 'object' } }],
      },
      new AbortController().signal,
    )) {
      events.push(streamed);
    }
    expect(sent[0]?.url).toBe('https://api.openai.com/v1/responses');
    expect(sent[0]?.body).toMatchObject({
      model: 'gpt-6.2-sol',
      instructions: 'Be brief.',
      input: [{ role: 'user', content: 'Add milk' }],
      store: false,
      include: ['reasoning.encrypted_content'],
      tools: [{ type: 'function', name: 'todos__create-todo', parameters: { type: 'object' }, strict: false }],
    });
    // The same instructions always give the same cache key, so one agent's calls share a cache.
    expect(sent[0]?.body['prompt_cache_key']).toMatch(/^[0-9a-f]{32}$/);
    let replay: ChatReplay | undefined;
    for (const streamed of events) {
      if (streamed.kind === ModelStreamEventKind.Replay) {
        replay = streamed.replay;
      }
    }
    expect(
      events.filter((streamed: ModelStreamEvent): boolean => streamed.kind !== ModelStreamEventKind.Replay),
    ).toEqual([
      { kind: ModelStreamEventKind.Text, text: 'Adding' },
      {
        kind: ModelStreamEventKind.ToolCall,
        call: { id: 'call_1', name: 'todos.create-todo', input: { title: 'Milk' } },
      },
      { kind: ModelStreamEventKind.Usage, usage: { inputTokens: 30, outputTokens: 9, cost: undefined } },
      { kind: ModelStreamEventKind.Finish, reason: ModelFinishReason.ToolUse },
    ]);

    const answer: ChatMessage = {
      role: ChatRole.Assistant,
      text: 'Adding',
      toolCalls: [{ id: 'call_1', name: 'todos.create-todo', input: { title: 'Milk' } }],
      toolResults: [],
      replay,
      at: '',
    };
    const result: ChatMessage = {
      role: ChatRole.Tool,
      text: '',
      toolCalls: [],
      toolResults: [
        {
          callId: 'call_1',
          name: 'todos.create-todo',
          content: 'Added.',
          output: 'Added.',
          status: ToolCallStatus.Succeeded,
          untrusted: false,
        },
      ],
      replay: undefined,
      at: '',
    };
    for await (const _streamed of provider.stream(
      { model: 'gpt-6.2-sol', system: 'Be brief.', messages: [user, answer, result], tools: [] },
      new AbortController().signal,
    )) {
      // Draining the stream.
    }
    expect(sent[1]?.body['input']).toEqual([
      { role: 'user', content: 'Add milk' },
      reasoning,
      call,
      { type: 'function_call_output', call_id: 'call_1', output: 'Added.' },
    ]);
  });

  it('reports a response cut short by its output limit', async (): Promise<void> => {
    const fetch: FetchFunction = async (): Promise<Response> =>
      Promise.resolve(
        new Response(
          streamOf([
            event({
              type: 'response.incomplete',
              response: { status: 'incomplete', incomplete_details: { reason: 'max_output_tokens' } },
            }),
          ]),
        ),
      );
    const events: Array<ModelStreamEvent> = [];
    for await (const streamed of new OpenAiResponsesProvider('https://api.openai.com/v1', 'k', fetch).stream(
      { model: 'gpt-6-luna', system: '', messages: [], tools: [] },
      new AbortController().signal,
    )) {
      events.push(streamed);
    }
    expect(events.at(-1)).toEqual({ kind: ModelStreamEventKind.Finish, reason: ModelFinishReason.MaxTokens });
  });
});
