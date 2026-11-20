import type { OllamaStatus } from '../../ai/ollama-status';
import { ollamaStatusSchema } from '../../ai/ollama-status-schema';
import { emptyRequestSchema } from '../empty-request-schema';
import type { EmptyRequest } from '../empty-request';
import type { InvokeContract } from '../invoke-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Reads whether Ollama is installed and running on this computer.
 */
export const getOllamaStatusContract: InvokeContract<EmptyRequest, OllamaStatus> = {
  channel: IpcChannel.AiGetOllamaStatus,
  request: emptyRequestSchema,
  response: ollamaStatusSchema,
};
