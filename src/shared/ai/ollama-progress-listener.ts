import type { OllamaProgress } from './ollama-progress';

/**
 * Receives Ollama progress.
 */
export type OllamaProgressListener = (progress: OllamaProgress) => void;
