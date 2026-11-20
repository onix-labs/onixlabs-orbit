import type { OllamaStatus } from '../../ai/ollama-status';
import { ollamaStatusSchema } from '../../ai/ollama-status-schema';
import { emptyRequestSchema } from '../empty-request-schema';
import type { EmptyRequest } from '../empty-request';
import type { InvokeContract } from '../invoke-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Installs and starts Orbit's pinned copy of Ollama.
 */
export const installOllamaContract: InvokeContract<EmptyRequest, OllamaStatus> = {
  channel: IpcChannel.AiInstallOllama,
  request: emptyRequestSchema,
  response: ollamaStatusSchema,
};
