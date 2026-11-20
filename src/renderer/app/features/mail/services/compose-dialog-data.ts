import type { ConnectedAccount } from '@shared/accounts/connected-account';

import type { ComposeDraft } from './compose-draft';

/**
 * What the compose dialog is opened with.
 */
export interface ComposeDialogData {
  readonly draft: ComposeDraft;
  /** The accounts the user may write from. */
  readonly accounts: ReadonlyArray<ConnectedAccount>;
}
