import { AiProviderKind } from '@shared/ai/ai-provider-kind';
import type { ChatMessage } from '@shared/ai/chat-message';
import { ChatRole } from '@shared/ai/chat-role';
import type { ChatReplay } from '@shared/ai/chat-replay';
import { describe, expect, it } from 'vitest';
import * as z from 'zod';

import { streamOf } from '../../testing/stream-of';
import type { FetchFunction } from '../fetch-function';
import type { ModelStreamEvent } from '../model-stream-event';
import { ModelStreamEventKind } from '../model-stream-event-kind';
import { OpenAiCompatibleProvider } from './openai-compatible-provider';

const geminiUrl: string = 'https://generativelanguage.googleapis.com/v1beta/openai';

function chunk(data: Readonly<Record<string, unknown>>): string {
  return `data: ${JSON.stringify(data)}\n\n`;
}

describe('OpenAiCompatibleProvider with Gemini', (): void => {
  it('sends Gemini only its schema subset, and replays its thought signature', async (): Promise<void> => {
    const bodies: Array<Readonly<Record<string, unknown>>> = [];
    const fetch: FetchFunction = async (_url: string, init: RequestInit): Promise<Response> => {
      bodies.push(
        z.record(z.string(), z.unknown()).parse(JSON.parse(typeof init.body === 'string' ? init.body : '{}')),
      );
      // As Gemini sends it: the whole call in one chunk, no index, the signature beside it.
      return Promise.resolve(
        new Response(
          streamOf([
            chunk({
              choices: [
                {
                  delta: {
                    role: 'assistant',
                    tool_calls: [
                      {
                        id: 'function-call-1',
                        type: 'function',
                        function: { name: 'todos__create-todo', arguments: '{"title":"Milk"}' },
                        extra_content: { google: { thought_signature: 'sig-1' } },
                      },
                    ],
                  },
                  finish_reason: 'tool_calls',
                  index: 0,
                },
              ],
            }),
            'data: [DONE]\n\n',
          ]),
        ),
      );
    };
    const provider: OpenAiCompatibleProvider = new OpenAiCompatibleProvider(geminiUrl, 'key', fetch);
    const user: ChatMessage = {
      role: ChatRole.User,
      text: 'Add milk',
      toolCalls: [],
      toolResults: [],
      replay: undefined,
      at: '',
    };
    const events: Array<ModelStreamEvent> = [];
    for await (const event of provider.stream(
      {
        model: 'gemini-3.8-flash',
        system: '',
        messages: [user],
        tools: [
          {
            name: 'todos__create-todo',
            description: 'Adds.',
            inputSchema: {
              $schema: 'https://json-schema.org/draft/2020-12/schema',
              type: 'object',
              properties: { title: { type: 'string' } },
              required: ['title'],
              additionalProperties: false,
            },
          },
        ],
      },
      new AbortController().signal,
    )) {
      events.push(event);
    }
    expect(bodies[0]?.['tools']).toEqual([
      {
        type: 'function',
        function: {
          name: 'todos__create-todo',
          description: 'Adds.',
          parameters: { type: 'object', properties: { title: { type: 'string' } }, required: ['title'] },
        },
      },
    ]);
    let replay: ChatReplay | undefined;
    for (const event of events) {
      if (event.kind === ModelStreamEventKind.Replay) {
        replay = event.replay;
      }
    }
    expect(replay?.kind).toBe(AiProviderKind.OpenAiCompatible);

    const answer: ChatMessage = {
      role: ChatRole.Assistant,
      text: '',
      toolCalls: [{ id: 'function-call-1', name: 'todos.create-todo', input: { title: 'Milk' } }],
      toolResults: [],
      replay,
      at: '',
    };
    for await (const _event of provider.stream(
      { model: 'gemini-3.8-flash', system: '', messages: [user, answer], tools: [] },
      new AbortController().signal,
    )) {
      // Draining the stream.
    }
    expect(bodies[1]?.['messages']).toContainEqual({
      role: 'assistant',
      content: null,
      tool_calls: [
        {
          id: 'function-call-1',
          type: 'function',
          function: { name: 'todos__create-todo', arguments: '{"title":"Milk"}' },
          extra_content: { google: { thought_signature: 'sig-1' } },
        },
      ],
    });
  });
});
