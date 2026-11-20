/**
 * One step in a {@link Breadcrumb} trail.
 */
export interface BreadcrumbItem {
  /** What the step is, for the `navigate` handler (a folder id, a route). */
  readonly value: string;
  readonly label: string;
  readonly icon?: string | undefined;
}
