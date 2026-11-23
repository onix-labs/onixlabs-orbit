import {
  type SignInFieldBox,
  signInFieldBoxSchema,
  type SignInFill,
  signInFillSchema,
  type SignInSubmission,
  signInSubmissionSchema,
} from '../../browser/sign-in-form-messages';
import { emptyRequestSchema } from '../empty-request-schema';
import type { EmptyRequest } from '../empty-request';
import type { PageMessageContract } from '../page-message-contract';
import { PageChannel } from '../page-channel';

/**
 * Page to main process: the user sent a sign-in form (a real press, the page's top frame), with
 * what it held. Orbit may offer to save it once the page moves on.
 */
export const pageSignInSubmittedContract: PageMessageContract<SignInSubmission> = {
  channel: PageChannel.SignInSubmitted,
  payload: signInSubmissionSchema,
};

/** Page to main process: the sign-in form sent went away without the page loading another. */
export const pageSignInSettledContract: PageMessageContract<EmptyRequest> = {
  channel: PageChannel.SignInSettled,
  payload: emptyRequestSchema,
};

/** Page to main process: the user moved into a sign-in field, which sits here. */
export const pageSignInFocusedContract: PageMessageContract<SignInFieldBox> = {
  channel: PageChannel.SignInFocused,
  payload: signInFieldBoxSchema,
};

/** Main process to page: fill the field the user is in with the saved sign-in they chose. */
export const pageFillSignInContract: PageMessageContract<SignInFill> = {
  channel: PageChannel.FillSignIn,
  payload: signInFillSchema,
};
