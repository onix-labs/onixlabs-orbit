/**
 * Someone the user is inviting.
 */
export interface AttendeeDraft {
  readonly email: string;
  readonly name: string;
  readonly isOptional: boolean;
}
