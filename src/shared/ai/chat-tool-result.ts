import type { ToolCallStatus } from './tool-call-status';

/**
 * What came of one tool call. `content` is what the model sees, wrapped as untrusted data when it
 * came from outside (an email, a web page); `output` is what the user sees.
 */
export interface ChatToolResult {
  readonly callId: string;
  readonly name: string;
  readonly status: ToolCallStatus;
  readonly content: string;
  readonly output: string;
  readonly untrusted: boolean;
}
