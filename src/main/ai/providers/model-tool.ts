/**
 * A tool as a provider sees it: its wire name (`mail__read-message`), what it does, and the JSON
 * Schema of its input.
 */
export interface ModelTool {
  readonly name: string;
  readonly description: string;
  readonly inputSchema: Readonly<Record<string, unknown>>;
}
