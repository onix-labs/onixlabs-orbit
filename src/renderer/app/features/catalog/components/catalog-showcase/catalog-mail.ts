/**
 * A sample message for the catalog's lists.
 */
export interface CatalogMail {
  readonly id: string;
  readonly from: string;
  readonly subject: string;
  readonly preview: string;
  readonly received: string;
  readonly unread: boolean;
}
