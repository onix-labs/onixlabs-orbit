import { OllamaArchive } from './ollama-archive';
import type { OllamaReleaseAsset } from './ollama-release-asset';
import type { OllamaReleaseInfo } from './ollama-release-info';

/**
 * The Ollama release Orbit installs when the user has none, borrowed from Studio's pin. The
 * checksums are the ones the release published, written here rather than fetched: a checksum
 * downloaded from the same place as the archive only proves the transfer was intact, not that the
 * release is the one that was checked. Changing the version means replacing every checksum.
 * Windows is left out until Orbit runs there.
 */
export const ollamaRelease: OllamaReleaseInfo = {
  version: '0.32.14',
  baseUrl: 'https://github.com/ollama/ollama/releases/download/v0.32.14',
  assets: new Map<string, OllamaReleaseAsset>([
    [
      'darwin-arm64',
      {
        name: 'ollama-darwin.tgz',
        sha256: 'c7e8b91485943785bc6d295d96551e971ec94c6829d0d6b3500366942dc50cd1',
        archive: OllamaArchive.Tgz,
      },
    ],
    [
      'darwin-x64',
      {
        name: 'ollama-darwin.tgz',
        sha256: 'c7e8b91485943785bc6d295d96551e971ec94c6829d0d6b3500366942dc50cd1',
        archive: OllamaArchive.Tgz,
      },
    ],
    [
      'linux-x64',
      {
        name: 'ollama-linux-amd64.tar.zst',
        sha256: 'c620917a71e146ab3a7f893084f066069c4c65d144ef8379a91c3cbe8b27de8f',
        archive: OllamaArchive.TarZst,
      },
    ],
    [
      'linux-arm64',
      {
        name: 'ollama-linux-arm64.tar.zst',
        sha256: '7802b739fbdc74df556600f1619f86457b69dce913301cf2d91f7f9d7f7a41b8',
        archive: OllamaArchive.TarZst,
      },
    ],
  ]),
};
