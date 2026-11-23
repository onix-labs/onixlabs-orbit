import type { GraphBatchResponseDto } from './dto/graph-batch-response-dto';
import type { GraphBatchResponseItemDto } from './dto/graph-batch-response-item-dto';
import { graphBatchResponseSchema } from './dto/graph-batch-response-schema';
import type { GraphBatchRequest } from './graph-batch-request';
import type { GraphClient } from './graph-client';

/** Graph takes at most twenty requests in one batch. */
const batchSize: number = 20;

/**
 * Sends many requests to Graph as JSON `$batch` requests of twenty, rather than one by one.
 * @param graph The account's Graph client.
 * @param requests The requests, each by its path below `/v1.0`.
 * @returns Returns each request's answer, in the same order; a missing one counts as refused.
 */
export async function runGraphBatch(
  graph: GraphClient,
  requests: ReadonlyArray<GraphBatchRequest>,
): Promise<ReadonlyArray<GraphBatchResponseItemDto>> {
  const answers: Array<GraphBatchResponseItemDto> = [];
  for (let start: number = 0; start < requests.length; start += batchSize) {
    const chunk: ReadonlyArray<GraphBatchRequest> = requests.slice(start, start + batchSize);
    const response: GraphBatchResponseDto = await graph.post(
      '/$batch',
      {
        requests: chunk.map((request: GraphBatchRequest, index: number): unknown => ({
          id: String(index),
          method: request.method,
          url: request.url,
          ...(request.body === undefined
            ? {}
            : { body: request.body, headers: { 'Content-Type': 'application/json' } }),
        })),
      },
      graphBatchResponseSchema,
    );
    for (let index: number = 0; index < chunk.length; index++) {
      answers.push(
        response.responses.find((answer: GraphBatchResponseItemDto): boolean => answer.id === String(index)) ?? {
          id: String(index),
          status: 0,
        },
      );
    }
  }
  return answers;
}
