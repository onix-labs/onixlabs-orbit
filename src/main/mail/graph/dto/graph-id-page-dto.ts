import type { GraphIdDto } from './graph-id-dto';

/**
 * A page of Graph entities, when only their ids matter.
 */
export interface GraphIdPageDto {
  readonly value: ReadonlyArray<GraphIdDto>;
}
