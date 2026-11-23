import { MailCategory } from '@shared/mail/mail-category';

/**
 * The inbox tabs' names, as the services call them.
 */
export const mailCategoryNames: ReadonlyMap<MailCategory, string> = new Map<MailCategory, string>([
  [MailCategory.Focused, 'Focused'],
  [MailCategory.Other, 'Other'],
  [MailCategory.Primary, 'Primary'],
  [MailCategory.Social, 'Social'],
  [MailCategory.Promotions, 'Promotions'],
  [MailCategory.Updates, 'Updates'],
  [MailCategory.Forums, 'Forums'],
]);
