import type { LocalDraftIdBrand } from './local-draft-id-brand';

/**
 * Names a message being written, kept on this computer as it is typed so a quit or a crash loses
 * nothing: `draft-` and 128 random bits.
 */
export type LocalDraftId = string & LocalDraftIdBrand;
