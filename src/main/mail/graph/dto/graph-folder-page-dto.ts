import type { GraphFolderDto } from './graph-folder-dto';

/**
 * A page of folders.
 */
export interface GraphFolderPageDto {
  readonly value: ReadonlyArray<GraphFolderDto>;
  readonly '@odata.nextLink'?: string | undefined;
}
