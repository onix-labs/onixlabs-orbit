import type { GraphBatchResponseItemDto } from './graph-batch-response-item-dto';

/**
 * The answer of Graph's JSON `$batch`.
 */
export interface GraphBatchResponseDto {
  readonly responses: ReadonlyArray<GraphBatchResponseItemDto>;
}
