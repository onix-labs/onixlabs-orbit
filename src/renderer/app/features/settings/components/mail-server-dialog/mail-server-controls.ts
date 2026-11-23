import type { FormControl } from '@angular/forms';

/**
 * The mail-server dialog's fields. Ports are text, as typed, and checked before sending.
 */
export interface MailServerControls {
  readonly email: FormControl<string>;
  readonly password: FormControl<string>;
  readonly username: FormControl<string>;
  readonly imapHost: FormControl<string>;
  readonly imapPort: FormControl<string>;
  readonly imapSecurity: FormControl<string>;
  readonly smtpHost: FormControl<string>;
  readonly smtpPort: FormControl<string>;
  readonly smtpSecurity: FormControl<string>;
  readonly allowsUnencrypted: FormControl<boolean>;
}
