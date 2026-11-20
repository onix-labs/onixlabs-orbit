/**
 * One line of Ollama's download progress.
 */
export interface OllamaPullProgress {
  readonly status: string;
  readonly completed: number;
  readonly total: number;
}
