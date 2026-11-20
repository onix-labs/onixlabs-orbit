import type { OllamaReleaseAsset } from './ollama-release-asset';

/**
 * A pinned Ollama release: its version, where its assets are, and each platform's archive.
 */
export interface OllamaReleaseInfo {
  readonly version: string;
  readonly baseUrl: string;
  /** Keyed by `platform-arch`, such as `darwin-arm64`. */
  readonly assets: ReadonlyMap<string, OllamaReleaseAsset>;
}
