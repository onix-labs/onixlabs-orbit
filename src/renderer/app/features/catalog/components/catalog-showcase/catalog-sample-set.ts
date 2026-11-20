import type { BreadcrumbItem } from '@pebble/components/breadcrumb/breadcrumb-item';
import type { RadioOption } from '@pebble/components/radio-group/radio-option';
import type { SelectOption } from '@pebble/components/select/select-option';

import type { CatalogMail } from './catalog-mail';

/**
 * The kinds of sample data the catalog shows.
 */
export interface CatalogSampleSet {
  readonly accounts: ReadonlyArray<SelectOption>;
  readonly readingPanes: ReadonlyArray<RadioOption>;
  readonly path: ReadonlyArray<BreadcrumbItem>;
  readonly mails: ReadonlyArray<CatalogMail>;
}
