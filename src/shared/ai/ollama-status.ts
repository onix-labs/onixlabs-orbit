import type { OllamaInstallation } from './ollama-installation';
import type { OllamaModel } from './ollama-model';

/**
 * Ollama on this computer: whether it is installed and running, and its models.
 */
export interface OllamaStatus {
  readonly running: boolean;
  readonly version: string | undefined;
  readonly baseUrl: string;
  readonly installation: OllamaInstallation;
  /** Whether Orbit can install its own pinned copy on this computer. */
  readonly canInstall: boolean;
  readonly models: ReadonlyArray<OllamaModel>;
}
