import { isDangerousDownload } from '@shared/downloads/is-dangerous-download';

import { AttachmentRisk } from './attachment-risk';

/** What some files really begin with. */
const signatures: ReadonlyMap<string, ReadonlyArray<ReadonlyArray<number>>> = new Map<
  string,
  ReadonlyArray<ReadonlyArray<number>>
>([
  ['pdf', [[0x25, 0x50, 0x44, 0x46]]],
  ['png', [[0x89, 0x50, 0x4e, 0x47]]],
  ['jpg', [[0xff, 0xd8, 0xff]]],
  ['jpeg', [[0xff, 0xd8, 0xff]]],
  ['gif', [[0x47, 0x49, 0x46, 0x38]]],
  ['zip', [[0x50, 0x4b]]],
  ['docx', [[0x50, 0x4b]]],
  ['xlsx', [[0x50, 0x4b]]],
  ['pptx', [[0x50, 0x4b]]],
  ['doc', [[0xd0, 0xcf, 0x11, 0xe0]]],
  ['xls', [[0xd0, 0xcf, 0x11, 0xe0]]],
]);

/** Programs, whatever they are named: Windows, Linux and Mac executables, and scripts. */
const programs: ReadonlyArray<ReadonlyArray<number>> = [
  [0x4d, 0x5a],
  [0x7f, 0x45, 0x4c, 0x46],
  [0xfe, 0xed, 0xfa, 0xce],
  [0xfe, 0xed, 0xfa, 0xcf],
  [0xce, 0xfa, 0xed, 0xfe],
  [0xcf, 0xfa, 0xed, 0xfe],
  [0xca, 0xfe, 0xba, 0xbe],
  [0x23, 0x21],
];

function startsWith(head: Uint8Array, signature: ReadonlyArray<number>): boolean {
  return signature.every((value: number, index: number): boolean => head[index] === value);
}

/**
 * Whether opening an attachment (a message's or a note's) needs the user's word first, as a
 * downloaded file's would: a kind that can run code (by its name or its type, as downloads are
 * judged), content that is a program whatever it is called, or a name that claims a kind the
 * content isn't (`invoice.pdf` that is not a PDF).
 * @param fileName The file's name.
 * @param contentType The type the sender gave, or the one Orbit found.
 * @param head The file's first bytes.
 * @returns Returns the risk, or `undefined` for none.
 */
export function riskOfAttachment(fileName: string, contentType: string, head: Uint8Array): AttachmentRisk | undefined {
  if (
    isDangerousDownload(fileName, contentType, 'attachment:') ||
    programs.some((signature: ReadonlyArray<number>): boolean => startsWith(head, signature))
  ) {
    return AttachmentRisk.Dangerous;
  }
  const dot: number = fileName.lastIndexOf('.');
  const claimed: ReadonlyArray<ReadonlyArray<number>> | undefined =
    dot < 0 ? undefined : signatures.get(fileName.slice(dot + 1).toLowerCase());
  if (
    claimed !== undefined &&
    !claimed.some((signature: ReadonlyArray<number>): boolean => startsWith(head, signature))
  ) {
    return AttachmentRisk.Mismatch;
  }
  return undefined;
}
