import type { OllamaModelRequest } from '../../ai/ollama-model-request';
import { ollamaModelRequestSchema } from '../../ai/ollama-model-request-schema';
import type { OllamaStatus } from '../../ai/ollama-status';
import { ollamaStatusSchema } from '../../ai/ollama-status-schema';
import type { InvokeContract } from '../invoke-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Deletes a model from Ollama.
 */
export const deleteOllamaModelContract: InvokeContract<OllamaModelRequest, OllamaStatus> = {
  channel: IpcChannel.AiDeleteOllamaModel,
  request: ollamaModelRequestSchema,
  response: ollamaStatusSchema,
};
