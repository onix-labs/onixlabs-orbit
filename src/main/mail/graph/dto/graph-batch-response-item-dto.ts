/**
 * One answer inside Graph's JSON `$batch` answer.
 */
export interface GraphBatchResponseItemDto {
  readonly id: string;
  readonly status: number;
  readonly body?: unknown;
}
