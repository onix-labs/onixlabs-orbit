import { AiProviderKind } from '@shared/ai/ai-provider-kind';
import { ChatRole } from '@shared/ai/chat-role';
import { ToolCallStatus } from '@shared/ai/tool-call-status';
import { describe, expect, it } from 'vitest';

import { streamOf } from '../../testing/stream-of';
import type { FetchFunction } from '../fetch-function';
import { ModelFinishReason } from '../model-finish-reason';
import type { ModelStreamEvent } from '../model-stream-event';
import { ModelStreamEventKind } from '../model-stream-event-kind';
import { ProviderError } from '../provider-error';
import { AnthropicProvider } from './anthropic-provider';
import { toAnthropicMessages } from './to-anthropic-messages';

interface Sent {
  url: string;
  init: RequestInit;
}

function sse(type: string, data: Readonly<Record<string, unknown>>): string {
  return `event: ${type}\ndata: ${JSON.stringify({ type, ...data })}\n\n`;
}

const stream: ReadonlyArray<string> = [
  sse('message_start', { message: { usage: { input_tokens: 50, cache_read_input_tokens: 10 } } }),
  sse('content_block_start', { index: 0, content_block: { type: 'thinking', thinking: '' } }),
  sse('content_block_delta', { index: 0, delta: { type: 'thinking_delta', thinking: '' } }),
  sse('content_block_delta', { index: 0, delta: { type: 'signature_delta', signature: 'sig-1' } }),
  sse('content_block_stop', { index: 0 }),
  sse('content_block_start', { index: 1, content_block: { type: 'text', text: '' } }),
  sse('content_block_delta', { index: 1, delta: { type: 'text_delta', text: 'Hello' } }),
  'event: ping\ndata: {"type": "ping"}\n\n',
  sse('content_block_delta', { index: 1, delta: { type: 'text_delta', text: ' there' } }),
  sse('content_block_stop', { index: 1 }),
  sse('content_block_start', {
    index: 2,
    content_block: { type: 'tool_use', id: 'toolu_1', name: 'mail__read-message', input: {} },
  }),
  sse('content_block_delta', { index: 2, delta: { type: 'input_json_delta', partial_json: '{"id":' } }),
  sse('content_block_delta', { index: 2, delta: { type: 'input_json_delta', partial_json: '"m1"}' } }),
  sse('content_block_stop', { index: 2 }),
  sse('message_delta', { delta: { stop_reason: 'tool_use' }, usage: { output_tokens: 30 } }),
  sse('message_stop', {}),
];

async function collect(provider: AnthropicProvider): Promise<ReadonlyArray<ModelStreamEvent>> {
  const events: Array<ModelStreamEvent> = [];
  for await (const event of provider.stream(
    {
      model: 'claude-opus-5-5',
      system: 'You are a test.',
      messages: [{ role: ChatRole.User, text: 'Hi', toolCalls: [], toolResults: [], replay: undefined, at: '' }],
      tools: [{ name: 'mail__read-message', description: 'Reads.', inputSchema: { $schema: 'x', type: 'object' } }],
    },
    new AbortController().signal,
  )) {
    events.push(event);
  }
  return events;
}

describe('AnthropicProvider', (): void => {
  it('streams text, then the tool call, usage and the exact message to replay', async (): Promise<void> => {
    const sent: Array<Sent> = [];
    const fetch: FetchFunction = async (url: string, init: RequestInit): Promise<Response> => {
      sent.push({ url, init });
      return Promise.resolve(new Response(streamOf(stream), { headers: { 'content-type': 'text/event-stream' } }));
    };
    const events: ReadonlyArray<ModelStreamEvent> = await collect(
      new AnthropicProvider('https://api.anthropic.com/', 'sk-ant-test-key-123456789', fetch),
    );
    expect(events).toEqual([
      { kind: ModelStreamEventKind.Text, text: 'Hello' },
      { kind: ModelStreamEventKind.Text, text: ' there' },
      { kind: ModelStreamEventKind.ToolCall, call: { id: 'toolu_1', name: 'mail.read-message', input: { id: 'm1' } } },
      { kind: ModelStreamEventKind.Usage, usage: { inputTokens: 60, outputTokens: 30, cost: undefined } },
      {
        kind: ModelStreamEventKind.Replay,
        replay: {
          kind: AiProviderKind.Anthropic,
          content: JSON.stringify([
            { type: 'thinking', thinking: '', signature: 'sig-1' },
            { type: 'text', text: 'Hello there' },
            { type: 'tool_use', id: 'toolu_1', name: 'mail__read-message', input: { id: 'm1' } },
          ]),
        },
      },
      { kind: ModelStreamEventKind.Finish, reason: ModelFinishReason.ToolUse },
    ]);
    expect(sent[0]?.url).toBe('https://api.anthropic.com/v1/messages');
    expect(sent[0]?.init.headers).toMatchObject({
      'x-api-key': 'sk-ant-test-key-123456789',
      'anthropic-version': '2026-10-21',
      'anthropic-beta': 'server-side-fallback-2026-07-01',
    });
    const body: unknown = JSON.parse(typeof sent[0]?.init.body === 'string' ? sent[0].init.body : '{}');
    expect(body).toMatchObject({
      model: 'claude-opus-5-5',
      system: 'You are a test.',
      stream: true,
      fallbacks: 'default',
      cache_control: { type: 'ephemeral' },
      tools: [{ name: 'mail__read-message', input_schema: { type: 'object' }, eager_input_streaming: true }],
      messages: [{ role: 'user', content: [{ type: 'text', text: 'Hi' }] }],
    });
    expect(JSON.stringify(body)).not.toContain('$schema');
  });

  it('asks a custom address only for the plain Messages API', async (): Promise<void> => {
    let body: string = '';
    const fetch: FetchFunction = async (_url: string, init: RequestInit): Promise<Response> => {
      body = typeof init.body === 'string' ? init.body : '';
      return Promise.resolve(new Response(streamOf(stream)));
    };
    await collect(new AnthropicProvider('https://gateway.example.com', 'key', fetch));
    expect(body).not.toContain('fallbacks');
    expect(body).not.toContain('eager_input_streaming');
    expect(body).not.toContain('cache_control');
  });

  it('reports a refused key in words, without the key', async (): Promise<void> => {
    const fetch: FetchFunction = async (): Promise<Response> =>
      Promise.resolve(
        Response.json(
          { type: 'error', error: { type: 'authentication_error', message: 'invalid x-api-key' } },
          { status: 401 },
        ),
      );
    const failure: Promise<ReadonlyArray<ModelStreamEvent>> = collect(
      new AnthropicProvider('https://api.anthropic.com', 'sk-ant-secret-value-abcdefgh', fetch),
    );
    await expect(failure).rejects.toBeInstanceOf(ProviderError);
    await expect(failure).rejects.toThrow('The service answered 401: invalid x-api-key');
    await expect(failure).rejects.not.toThrow('sk-ant-secret');
  });

  it('fails a stream that ends before the message does', async (): Promise<void> => {
    const fetch: FetchFunction = async (): Promise<Response> =>
      Promise.resolve(new Response(streamOf(stream.slice(0, 6))));
    await expect(collect(new AnthropicProvider('https://api.anthropic.com', 'key', fetch))).rejects.toThrow(
      'stopped before it was finished',
    );
  });

  it('takes each model’s limits from the model list', async (): Promise<void> => {
    const fetch: FetchFunction = async (): Promise<Response> =>
      Promise.resolve(
        Response.json({
          data: [{ id: 'claude-opus-5-5', max_input_tokens: 1_000_000, max_tokens: 128_000 }, { id: 'claude-x' }],
          has_more: false,
        }),
      );
    await expect(
      new AnthropicProvider('https://api.anthropic.com', 'key', fetch).listModelInfo(new AbortController().signal),
    ).resolves.toEqual([
      { id: 'claude-opus-5-5', contextWindow: 1_000_000, maxOutputTokens: 128_000 },
      { id: 'claude-x', contextWindow: undefined, maxOutputTokens: undefined },
    ]);
  });

  it('lists models', async (): Promise<void> => {
    const fetch: FetchFunction = async (): Promise<Response> =>
      Promise.resolve(
        Response.json({ data: [{ id: 'claude-opus-5-5' }, { id: 'claude-haiku-5-5' }], has_more: false }),
      );
    await expect(
      new AnthropicProvider('https://api.anthropic.com', 'key', fetch).listModels(new AbortController().signal),
    ).resolves.toEqual(['claude-opus-5-5', 'claude-haiku-5-5']);
  });
});

describe('toAnthropicMessages', (): void => {
  it('replays an answer unchanged and merges tool results with the next user message', (): void => {
    const replayed: string = JSON.stringify([
      { type: 'thinking', thinking: '', signature: 'sig' },
      { type: 'tool_use', id: 't1', name: 'mail__read-message', input: { id: 'm1' } },
    ]);
    const replayedBlocks: unknown = JSON.parse(replayed);
    expect(
      toAnthropicMessages([
        { role: ChatRole.User, text: 'Read it', toolCalls: [], toolResults: [], replay: undefined, at: '' },
        {
          role: ChatRole.Assistant,
          text: '',
          toolCalls: [{ id: 't1', name: 'mail.read-message', input: { id: 'm1' } }],
          toolResults: [],
          replay: { kind: AiProviderKind.Anthropic, content: replayed },
          at: '',
        },
        {
          role: ChatRole.Tool,
          text: '',
          toolCalls: [],
          toolResults: [
            {
              callId: 't1',
              name: 'mail.read-message',
              status: ToolCallStatus.Succeeded,
              content: 'data',
              output: 'data',
              untrusted: true,
            },
          ],
          replay: undefined,
          at: '',
        },
        { role: ChatRole.User, text: 'Thanks', toolCalls: [], toolResults: [], replay: undefined, at: '' },
      ]),
    ).toEqual([
      { role: 'user', content: [{ type: 'text', text: 'Read it' }] },
      { role: 'assistant', content: replayedBlocks },
      {
        role: 'user',
        content: [
          { type: 'tool_result', tool_use_id: 't1', content: 'data', is_error: false },
          { type: 'text', text: 'Thanks' },
        ],
      },
    ]);
  });
});
