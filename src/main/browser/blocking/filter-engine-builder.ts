/**
 * Builds the blocking engine from filter lists, answering with it serialised.
 */
export abstract class FilterEngineBuilder {
  public abstract build(lists: ReadonlyArray<string>): Promise<Uint8Array>;
}
