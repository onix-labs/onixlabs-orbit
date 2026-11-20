/**
 * A checklist item in Markdown (`- [ ] Buy milk`, `1. [x] Done`), possibly inside a quote. The
 * second group is the box's mark.
 */
export const taskPattern: RegExp = /^(\s*(?:>\s*)*(?:[-*+]|\d+[.)])\s+\[)([ xX])(\])(?=\s|$)/;
