/**
 * A model downloaded to Ollama.
 */
export interface OllamaModel {
  readonly name: string;
  readonly sizeBytes: number;
  readonly modifiedAt: string;
}
