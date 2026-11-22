import type { GraphItemBodyDto } from './graph-item-body-dto';

/**
 * The draft `createReply`, `createReplyAll` and `createForward` answer with: its id, and the body
 * Microsoft wrote for it (the quoted original, in HTML).
 */
export interface GraphDraftDto {
  readonly id: string;
  readonly body?: GraphItemBodyDto | null | undefined;
}
