import type { ConnectionRequest } from '../../ai/connection-request';
import { connectionRequestSchema } from '../../ai/connection-request-schema';
import type { ConnectionTestResult } from '../../ai/connection-test-result';
import { connectionTestResultSchema } from '../../ai/connection-test-result-schema';
import type { InvokeContract } from '../invoke-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Tests a connection and discovers its models.
 */
export const testAiConnectionContract: InvokeContract<ConnectionRequest, ConnectionTestResult> = {
  channel: IpcChannel.AiTestConnection,
  request: connectionRequestSchema,
  response: connectionTestResultSchema,
};
