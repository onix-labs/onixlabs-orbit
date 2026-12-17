/**
 * Gmail's `VacationSettings`, the out-of-office reply. Times are milliseconds since the epoch,
 * written as strings.
 */
export interface GmailVacationDto {
  readonly enableAutoReply?: boolean | undefined;
  readonly responseSubject?: string | undefined;
  readonly responseBodyPlainText?: string | undefined;
  readonly responseBodyHtml?: string | undefined;
  readonly restrictToContacts?: boolean | undefined;
  readonly restrictToDomain?: boolean | undefined;
  readonly startTime?: string | undefined;
  readonly endTime?: string | undefined;
}
