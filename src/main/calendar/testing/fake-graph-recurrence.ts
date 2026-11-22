import type { FakeGraphPattern } from './fake-graph-pattern';
import type { FakeGraphRange } from './fake-graph-range';

/**
 * The part of a Graph `patternedRecurrence` {@link FakeGraphServer} follows.
 */
export interface FakeGraphRecurrence {
  readonly pattern: FakeGraphPattern;
  readonly range: FakeGraphRange;
}
