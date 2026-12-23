import { SetupStep } from './setup-step';

/**
 * The order the setup wizard goes through its steps.
 */
export const setupSteps: ReadonlyArray<SetupStep> = [
  SetupStep.Welcome,
  SetupStep.Browser,
  SetupStep.Accounts,
  SetupStep.Ready,
];
