/**
 * A way from Settings into the assistant's own settings pages.
 */
export interface AssistantLink {
  /** Under `/assistant`. */
  readonly path: string;
  readonly label: string;
  readonly icon: string;
}
