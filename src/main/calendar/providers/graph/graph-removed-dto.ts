import type { GraphRemovedReasonDto } from './graph-removed-reason-dto';

/**
 * An item of a Graph delta answer saying an event is gone.
 */
export interface GraphRemovedDto {
  readonly id: string;
  readonly '@removed': GraphRemovedReasonDto;
}
