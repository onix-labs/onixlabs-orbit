import type { OllamaModelRequest } from '../../ai/ollama-model-request';
import { ollamaModelRequestSchema } from '../../ai/ollama-model-request-schema';
import type { OllamaStatus } from '../../ai/ollama-status';
import { ollamaStatusSchema } from '../../ai/ollama-status-schema';
import type { InvokeContract } from '../invoke-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Downloads a model to Ollama, reporting progress as it goes.
 */
export const pullOllamaModelContract: InvokeContract<OllamaModelRequest, OllamaStatus> = {
  channel: IpcChannel.AiPullOllamaModel,
  request: ollamaModelRequestSchema,
  response: ollamaStatusSchema,
};
