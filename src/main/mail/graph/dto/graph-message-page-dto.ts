import type { GraphMessageDto } from './graph-message-dto';

/**
 * A page of messages, from a list or a delta query.
 */
export interface GraphMessagePageDto {
  readonly value: ReadonlyArray<GraphMessageDto>;
  readonly '@odata.nextLink'?: string | undefined;
  readonly '@odata.deltaLink'?: string | undefined;
}
