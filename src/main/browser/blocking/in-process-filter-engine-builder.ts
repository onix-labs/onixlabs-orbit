import { FilterEngineBuilder } from './filter-engine-builder';
import { parseFilterLists } from './parse-filter-lists';

/**
 * {@link FilterEngineBuilder} in the calling thread, for tests.
 */
export class InProcessFilterEngineBuilder extends FilterEngineBuilder {
  public async build(lists: ReadonlyArray<string>): Promise<Uint8Array> {
    return Promise.resolve(parseFilterLists(lists).serialize());
  }
}
