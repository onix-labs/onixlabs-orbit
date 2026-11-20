import { ChatRole } from '@shared/ai/chat-role';
import { describe, expect, it } from 'vitest';

import { streamOf } from '../../testing/stream-of';
import type { FetchFunction } from '../fetch-function';
import { ModelFinishReason } from '../model-finish-reason';
import type { ModelStreamEvent } from '../model-stream-event';
import { ModelStreamEventKind } from '../model-stream-event-kind';
import { OpenAiCompatibleProvider } from './openai-compatible-provider';

function chunk(data: Readonly<Record<string, unknown>>): string {
  return `data: ${JSON.stringify(data)}\n\n`;
}

describe('OpenAiCompatibleProvider', (): void => {
  it('puts together a tool call sent in pieces, and reads usage', async (): Promise<void> => {
    let url: string = '';
    let init: RequestInit = {};
    const fetch: FetchFunction = async (sentUrl: string, sentInit: RequestInit): Promise<Response> => {
      url = sentUrl;
      init = sentInit;
      return Promise.resolve(
        new Response(
          streamOf([
            chunk({ choices: [{ delta: { role: 'assistant', content: 'Adding' } }] }),
            chunk({
              choices: [
                {
                  delta: {
                    tool_calls: [
                      {
                        index: 0,
                        id: 'call_1',
                        type: 'function',
                        function: { name: 'todos__create-todo', arguments: '{"ti' },
                      },
                    ],
                  },
                },
              ],
            }),
            chunk({
              choices: [
                {
                  delta: { tool_calls: [{ index: 0, function: { arguments: 'tle":"Milk"}' } }] },
                  finish_reason: 'tool_calls',
                },
              ],
            }),
            chunk({ choices: [], usage: { prompt_tokens: 12, completion_tokens: 5 } }),
            'data: [DONE]\n\n',
          ]),
        ),
      );
    };
    const events: Array<ModelStreamEvent> = [];
    for await (const event of new OpenAiCompatibleProvider('https://api.openai.com/v1/', 'sk-test', fetch).stream(
      {
        model: 'gpt-4.1-mini',
        system: 'Be brief.',
        messages: [
          { role: ChatRole.User, text: 'Add milk', toolCalls: [], toolResults: [], replay: undefined, at: '' },
        ],
        tools: [{ name: 'todos__create-todo', description: 'Adds.', inputSchema: { type: 'object' } }],
      },
      new AbortController().signal,
    )) {
      events.push(event);
    }
    expect(events).toEqual([
      { kind: ModelStreamEventKind.Text, text: 'Adding' },
      {
        kind: ModelStreamEventKind.ToolCall,
        call: { id: 'call_1', name: 'todos.create-todo', input: { title: 'Milk' } },
      },
      { kind: ModelStreamEventKind.Usage, usage: { inputTokens: 12, outputTokens: 5, cost: undefined } },
      { kind: ModelStreamEventKind.Finish, reason: ModelFinishReason.ToolUse },
    ]);
    expect(url).toBe('https://api.openai.com/v1/chat/completions');
    expect(init.headers).toMatchObject({ authorization: 'Bearer sk-test' });
    expect(JSON.parse(typeof init.body === 'string' ? init.body : '{}')).toMatchObject({
      model: 'gpt-4.1-mini',
      stream: true,
      messages: [
        { role: 'system', content: 'Be brief.' },
        { role: 'user', content: 'Add milk' },
      ],
      tools: [{ type: 'function', function: { name: 'todos__create-todo', parameters: { type: 'object' } } }],
    });
  });

  it('refuses a chunk that is not JSON', async (): Promise<void> => {
    const fetch: FetchFunction = async (): Promise<Response> =>
      Promise.resolve(new Response(streamOf(['data: nope\n\n'])));
    const run: Promise<void> = (async (): Promise<void> => {
      for await (const _event of new OpenAiCompatibleProvider('https://x.test/v1', undefined, fetch).stream(
        { model: 'm', system: '', messages: [], tools: [] },
        new AbortController().signal,
      )) {
        // Draining the stream.
      }
    })();
    await expect(run).rejects.toThrow('not JSON');
  });
});
