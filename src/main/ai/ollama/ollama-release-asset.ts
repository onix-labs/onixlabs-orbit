import type { OllamaArchive } from './ollama-archive';

/**
 * One platform's archive in the pinned release, with its published SHA-256.
 */
export interface OllamaReleaseAsset {
  readonly name: string;
  readonly sha256: string;
  readonly archive: OllamaArchive;
}
