/**
 * What a woken agent passes to the suggest tool.
 */
export interface SuggestionInput {
  readonly subjectKey: string;
  readonly title: string;
  readonly body: string;
  readonly actionName?: string | undefined;
  readonly actionInput?: Readonly<Record<string, unknown>> | undefined;
}
