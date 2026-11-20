import type { OllamaTask } from './ollama-task';

/**
 * Progress of an install or a model download.
 */
export interface OllamaProgress {
  readonly task: OllamaTask;
  readonly model: string | undefined;
  readonly status: string;
  readonly completed: number;
  readonly total: number;
  readonly done: boolean;
  readonly error: string | undefined;
}
