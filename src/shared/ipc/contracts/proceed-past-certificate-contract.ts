import { browserStateSchema } from '../../browser/browser-state-schema';
import type { BrowserState } from '../../browser/browser-state';
import { tabRequestSchema } from '../../browser/tab-request-schema';
import type { TabRequest } from '../../browser/tab-request';
import type { InvokeContract } from '../invoke-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Carries on to a site whose certificate failed, as the user chose on the tab's error page. The
 * main process checks again that the error may be passed; only the tab's own error counts.
 */
export const proceedPastCertificateContract: InvokeContract<TabRequest, BrowserState> = {
  channel: IpcChannel.BrowserProceedPastCertificate,
  request: tabRequestSchema,
  response: browserStateSchema,
};
