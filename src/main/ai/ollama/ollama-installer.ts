import type { OllamaInstallation } from '@shared/ai/ollama-installation';

import type { OllamaInstallProgress } from './ollama-install-progress';

/**
 * Finds, installs and starts the Ollama program. Behind an abstraction because it downloads and
 * runs a program; the logic that uses it is tested with a fake.
 */
export abstract class OllamaInstaller {
  public abstract detect(): Promise<OllamaInstallation>;

  /** Whether Orbit has a pinned, checksummed release for this computer. */
  public abstract canInstall(): boolean;

  /** Downloads, verifies and unpacks the pinned release. Throws when any step fails. */
  public abstract install(onProgress: OllamaInstallProgress): Promise<void>;

  /** Starts `ollama serve` from the program it found. Answers whether one was started. */
  public abstract start(): Promise<boolean>;

  /** Stops a server this installer started. */
  public abstract stop(): Promise<void>;
}
